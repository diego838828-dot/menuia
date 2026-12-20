"""Testes de banco: aplica as migrations em um PostgreSQL real e valida RLS, triggers e limites.
Uso: python3 tests/db_rls_test.py   (requer: pip install pgserver psycopg2-binary)"""
import pathlib, sys, tempfile, uuid
import pgserver, psycopg2

ROOT = pathlib.Path(__file__).resolve().parent.parent
srv = pgserver.get_server(tempfile.mkdtemp())
host = srv.get_uri().split("host=")[1]
dsn = f"host={host} dbname=postgres user=postgres"

STUBS = """
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb default '{}'::jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
create schema storage;
create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid() primary key, bucket_id text, name text, owner uuid);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name,'/') $$;
"""
GRANTS = """
grant usage on schema public, auth, storage to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all tables in schema storage to anon, authenticated, service_role;
"""
U1, U2, ADM = (str(uuid.uuid4()) for _ in range(3))
R1, R2, M1, M2, C1, C2, P2 = (str(uuid.uuid4()) for _ in range(7))

c = psycopg2.connect(dsn); c.autocommit = True; cur = c.cursor()
cur.execute(STUBS)
for f in ["0001_init.sql", "0002_admin.sql", "0003_hardening.sql"]:
    cur.execute((ROOT / "database/migrations" / f).read_text())
cur.execute(GRANTS)
for uid, mail in [(U1, "u1@x.com"), (U2, "u2@x.com"), (ADM, "adm@x.com")]:
    cur.execute("insert into auth.users(id,email) values (%s,%s)", (uid, mail))
cur.execute("update profiles set role='super_admin' where id=%s", (ADM,))
cur.execute("insert into restaurants(id,owner_id,name,slug) values (%s,%s,'Cantina','cantina'),(%s,%s,'Sushi','sushi')", (R1, U1, R2, U2))
cur.execute("insert into menus(id,restaurant_id,name,is_published) values (%s,%s,'Principal',false),(%s,%s,'Sushi menu',true)", (M1, R1, M2, R2))
cur.execute("insert into categories(id,menu_id,name) values (%s,%s,'Pratos'),(%s,%s,'Rolls')", (C1, M1, C2, M2))
cur.execute("insert into products(id,category_id,menu_id,name,price_cents) values (%s,%s,%s,'Uramaki',3200)", (P2, C2, M2))
c.close()

results = []
def q(role, uid, sql, params=(), pre=None):
    """Executa como 'role' (anon/authenticated/postgres) dentro de transação revertida."""
    conn = psycopg2.connect(dsn); cu = conn.cursor()
    try:
        if pre: cu.execute(pre, params if "%s" in pre and not pre.startswith("--") else ())
        if role != "postgres":
            cu.execute(f"set local role {role}")
            if uid: cu.execute("select set_config('request.jwt.claim.sub', %s, true)", (uid,))
        cu.execute(sql, params)
        rows = cu.fetchall() if cu.description else cu.rowcount
        return ("ok", rows)
    except Exception as e:
        return ("err", str(e).strip().splitlines()[0])
    finally:
        conn.rollback(); conn.close()

def check(name, cond, detail=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"   -> {detail}"))

def n(r): return r[1][0][0] if r[0] == "ok" and isinstance(r[1], list) else None

# --- Criação de conta
check("cadastro cria profile e assinatura gratuita", n(q("postgres", None, "select count(*) from subscriptions where user_id=%s and tier='free' and status='active'", (U1,))) == 1)

# --- Isolamento entre restaurantes
check("usuário vê só o próprio perfil", n(q("authenticated", U1, "select count(*) from profiles")) == 1)
check("super admin vê todos os perfis", n(q("authenticated", ADM, "select count(*) from profiles")) == 3)
r = q("authenticated", U1, "select count(*) from restaurants where owner_id=%s", (U1,))
check("u1 lista o próprio restaurante (sem recursão de RLS)", n(r) == 1, r)
hide = f"insert into restaurants(owner_id,name,slug) values ('{U2}','Oculto','oculto'); update menus set is_published=false where id='{M2}'"
r = q("authenticated", U1, "select count(*) from restaurants where owner_id=%s", (U2,), pre=hide)
check("u1 não vê restaurantes de u2 sem cardápio publicado", n(r) == 0, r)
r = q("authenticated", U2, "select count(*) from restaurants where slug='cantina'")
check("u2 não vê restaurante de u1 (cardápio não publicado)", n(r) == 0, r)
r = q("authenticated", U2, "update restaurants set name='hack' where id=%s", (R1,))
check("u2 não consegue editar restaurante de u1", r[0] == "ok" and r[1] == 0, r)
r = q("authenticated", U1, "insert into restaurants(owner_id,name,slug) values (%s,'Fake','fake-x')", (U2,))
check("u1 não consegue criar restaurante em nome de u2", r[0] == "err", r)
r = q("authenticated", U1, "insert into restaurants(owner_id,name,slug) values (%s,'Outro','outro-x')", (U1,))
check("u1 cria restaurante próprio", r[0] == "ok", r)
r = q("authenticated", U2, "insert into products(category_id,menu_id,name) values (%s,%s,'Invasão')", (C1, M1))
check("u2 não insere produto no cardápio de u1", r[0] == "err", r)
r = q("authenticated", U1, "select count(*) from menus where restaurant_id=%s", (R1,))
check("u1 lista seus cardápios (sem recursão de RLS)", n(r) == 1, r)
r = q("authenticated", U1, "select count(*) from menus where restaurant_id=%s", (R2,), pre=f"update menus set is_published=false where id='{M2}'")
check("u1 não vê cardápio em rascunho de u2", n(r) == 0, r)

# --- Leitura pública
check("anon vê restaurante com cardápio publicado", n(q("anon", None, "select count(*) from restaurants where slug='sushi'")) == 1)
check("anon NÃO vê restaurante sem cardápio publicado", n(q("anon", None, "select count(*) from restaurants where slug='cantina'")) == 0)
check("anon vê cardápio publicado e seus produtos", n(q("anon", None, "select count(*) from products where menu_id=%s", (M2,))) == 1)
check("anon NÃO vê cardápio em rascunho", n(q("anon", None, "select count(*) from menus where id=%s", (M1,))) == 0)
r = q("anon", None, "select count(*) from restaurants where slug='sushi'", pre="update profiles set is_blocked=true where id=%s" , params=(U2,))
check("dono bloqueado tira o cardápio do ar", n(r) == 0, r)
check("anon não escreve", q("anon", None, "insert into restaurants(owner_id,name,slug) values (%s,'x','xxx')", (U1,))[0] == "err")

# --- Escalada de privilégio e bloqueio
r = q("authenticated", U1, "update profiles set role='super_admin' where id=%s", (U1,))
check("usuário não se promove a super admin", r[0] == "err", r)
r = q("authenticated", U2, "update profiles set is_blocked=false where id=%s", (U2,), pre="update profiles set is_blocked=true where id=%s")
check("usuário bloqueado não se desbloqueia", r[0] == "err" or r[1] == 0, r)
r = q("authenticated", U2, "insert into restaurants(owner_id,name,slug) values (%s,'Novo','novo-x')", (U2,), pre="update profiles set is_blocked=true where id=%s")
check("usuário bloqueado não cria dados", r[0] == "err", r)
r = q("authenticated", ADM, "update profiles set is_blocked=true where id=%s", (U1,))
check("super admin consegue bloquear", r[0] == "ok" and r[1] == 1, r)

# --- Limites do plano aplicados no banco
r = q("authenticated", U1, "insert into menus(restaurant_id,name) values (%s,'Segundo')", (R1,))
check("plano gratuito: 2º cardápio é barrado", r[0] == "err" and "Limite de cardápios" in r[1], r)
fill = "insert into products(category_id,menu_id,name) select %s,%s,'p'||g from generate_series(1,10) g"
r = q("authenticated", U1, "insert into products(category_id,menu_id,name) values (%s,%s,'p11')", (C1, M1), pre=fill.replace("%s", f"'{C1}'", 1).replace("%s", f"'{M1}'", 1))
check("plano gratuito: 11º produto é barrado", r[0] == "err" and "Limite de produtos" in r[1], r)
r = q("authenticated", U1, "insert into products(category_id,menu_id,name) values (%s,%s,'p10')", (C1, M1), pre=fill.replace("%s", f"'{C1}'", 1).replace("%s", f"'{M1}'", 1).replace("generate_series(1,10)", "generate_series(1,9)"))
check("plano gratuito: 10º produto é aceito", r[0] == "ok", r)
upg = f"update subscriptions set status='cancelled' where user_id='{U1}'; insert into subscriptions(user_id,tier,status) values ('{U1}','pro','active')"
r = q("authenticated", U1, "insert into menus(restaurant_id,name) values (%s,'Segundo')", (R1,), pre=upg)
check("plano Pro libera mais cardápios", r[0] == "ok", r)
exp = f"update subscriptions set status='cancelled' where user_id='{U1}'; insert into subscriptions(user_id,tier,status,current_period_end) values ('{U1}','pro','active', now() - interval '1 day')"
r = q("postgres", None, "select public.user_tier(%s)::text", (U1,), pre=exp)
check("plano pago vencido volta a valer como gratuito", n(r) == "free", r)
r = q("postgres", None, "insert into subscriptions(user_id,tier,status) values (%s,'pro','active')", (U1,))
check("índice impede duas assinaturas vivas por usuário", r[0] == "err" and "unique" in r[1].lower(), r)

# --- Dinheiro e planos só pelo servidor
r = q("authenticated", U1, "insert into subscriptions(user_id,tier,status) values (%s,'premium','active')", (U1,), pre=f"update subscriptions set status='cancelled' where user_id='{U1}'")
check("usuário não concede plano a si mesmo", r[0] == "err", r)
r = q("authenticated", U1, "update subscriptions set tier='premium' where user_id=%s", (U1,))
check("usuário não altera a própria assinatura", r[0] == "err" or r[1] == 0, r)
check("usuário não registra pagamento", q("authenticated", U1, "insert into payments(user_id,mp_payment_id,tier,amount_cents,status) values (%s,'1','pro',4900,'approved')", (U1,))[0] == "err")
r = q("authenticated", U1, "update plans set price_cents=0 where tier='pro'")
check("usuário não altera planos", r[0] == "err" or r[1] == 0, r)
check("anon lê os planos (página de preços)", n(q("anon", None, "select count(*) from plans")) == 3)
r = q("authenticated", ADM, "update plans set max_menus=9 where tier='pro'")
check("super admin altera planos", r[0] == "ok" and r[1] == 1, r)

# --- Admin: métricas e auditoria
r = q("authenticated", U1, "select public.admin_metrics()")
check("métricas bloqueadas para usuário comum", r[0] == "err", r)
check("métricas bloqueadas para anon", q("anon", None, "select public.admin_metrics()")[0] == "err")
r = q("authenticated", ADM, "select public.admin_metrics()->>'users'")
check("super admin lê métricas", n(r) == "3", r)
check("log de auditoria invisível a usuário comum", n(q("authenticated", U1, "select count(*) from admin_audit_log", pre="insert into admin_audit_log(action) values ('x')")) == 0)
check("usuário não escreve no log de auditoria", q("authenticated", U1, "insert into admin_audit_log(action) values ('x')")[0] == "err")
check("super admin lê o log de auditoria", n(q("authenticated", ADM, "select count(*) from admin_audit_log", pre="insert into admin_audit_log(action) values ('x')")) == 1)

# --- IA e Storage
check("usuário registra geração de IA própria", q("authenticated", U1, "insert into ai_generations(user_id,input) values (%s,'{}')", (U1,))[0] == "ok")
check("usuário não registra IA em nome de outro", q("authenticated", U1, "insert into ai_generations(user_id,input) values (%s,'{}')", (U2,))[0] == "err")
check("upload na própria pasta é aceito", q("authenticated", U1, "insert into storage.objects(bucket_id,name) values ('menu-images',%s)", (f"{U1}/a.png",))[0] == "ok")
check("upload na pasta de outro usuário é barrado", q("authenticated", U1, "insert into storage.objects(bucket_id,name) values ('menu-images',%s)", (f"{U2}/a.png",))[0] == "err")

# --- Integridade
r = q("postgres", None, "select (select count(*) from menus where restaurant_id=%s)+(select count(*) from products where menu_id=%s)", (R2, M2), pre=f"delete from restaurants where id='{R2}'")
check("excluir restaurante remove cardápios e produtos em cascata", n(r) == 0, r)
check("slug inválido é rejeitado", q("postgres", None, "insert into restaurants(owner_id,name,slug) values (%s,'X','Slug Inválido')", (U1,))[0] == "err")
check("WhatsApp inválido é rejeitado", q("postgres", None, "insert into restaurants(owner_id,name,slug,whatsapp) values (%s,'X','slug-ok','abc')", (U1,))[0] == "err")

failed = [n_ for n_, ok in results if not ok]
print(f"\n{len(results)-len(failed)}/{len(results)} verificações passaram")
sys.exit(1 if failed else 0)
