-- MenuIA: schema inicial, restrições, índices e RLS

-- ===== Tipos =====
create type public.user_role as enum ('user', 'super_admin');
create type public.plan_tier as enum ('free', 'pro', 'premium');
create type public.subscription_status as enum ('pending', 'active', 'past_due', 'cancelled', 'expired');
create type public.payment_status as enum ('pending', 'approved', 'rejected', 'refunded', 'cancelled');

-- ===== Funções utilitárias =====
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ===== profiles =====
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text not null,
  role public.user_role not null default 'user',
  is_blocked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'super_admin' and not is_blocked);
$$;

create or replace function public.is_blocked_user() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_blocked from public.profiles where id = auth.uid()), false);
$$;

-- cria profile automaticamente no cadastro
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- impede que usuário comum altere role/is_blocked
create or replace function public.protect_profile_privileged() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.role is distinct from old.role or new.is_blocked is distinct from old.is_blocked)
     and not public.is_super_admin() and auth.uid() is not null then
    raise exception 'Alteração de permissão não autorizada';
  end if;
  return new;
end $$;
create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile_privileged();

-- ===== plans (limites configuráveis pelo super admin) =====
create table public.plans (
  tier public.plan_tier primary key,
  name text not null,
  price_cents integer not null check (price_cents >= 0),
  max_menus integer not null check (max_menus > 0),
  max_products integer not null check (max_products > 0),
  ai_generations_per_month integer not null check (ai_generations_per_month >= 0),
  features jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.plans (tier, name, price_cents, max_menus, max_products, ai_generations_per_month, features) values
  ('free',    'Gratuito', 0,    1,   10,  3,   '["1 cardápio","Até 10 produtos","QR Code","Recursos básicos"]'),
  ('pro',     'Pro',      4900, 5,   200, 50,  '["Até 5 cardápios","Até 200 produtos","Gerador de IA","Personalização avançada"]'),
  ('premium', 'Premium',  9900, 20,  2000, 300, '["Até 20 cardápios","Até 2000 produtos","IA avançada","Relatórios","Suporte prioritário"]');

-- ===== restaurants =====
create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 60),
  establishment_type text,
  cuisine_type text,
  description text,
  logo_url text,
  cover_url text,
  whatsapp text check (whatsapp is null or whatsapp ~ '^[0-9]{10,15}$'),
  primary_color text not null default '#84cc16' check (primary_color ~ '^#[0-9a-fA-F]{6}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index restaurants_owner_idx on public.restaurants(owner_id);
create trigger restaurants_updated before update on public.restaurants
  for each row execute function public.set_updated_at();

-- ===== menus =====
create table public.menus (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text,
  is_published boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index menus_restaurant_idx on public.menus(restaurant_id);
create trigger menus_updated before update on public.menus
  for each row execute function public.set_updated_at();

-- ===== categories =====
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  menu_id uuid not null references public.menus(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index categories_menu_idx on public.categories(menu_id, position);

-- ===== products =====
create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  menu_id uuid not null references public.menus(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  description text,
  ingredients text[] not null default '{}',
  price_cents integer check (price_cents is null or price_cents >= 0),
  price_is_suggestion boolean not null default false,
  image_url text,
  is_available boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products(category_id, position);
create index products_menu_idx on public.products(menu_id);
create trigger products_updated before update on public.products
  for each row execute function public.set_updated_at();

-- ===== subscriptions =====
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  tier public.plan_tier not null default 'free',
  status public.subscription_status not null default 'active',
  mp_preapproval_id text unique,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index subscriptions_one_live_per_user on public.subscriptions(user_id)
  where status in ('active', 'pending', 'past_due');
create trigger subscriptions_updated before update on public.subscriptions
  for each row execute function public.set_updated_at();

-- assinatura gratuita automática
create or replace function public.handle_new_profile_subscription() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.subscriptions (user_id, tier, status) values (new.id, 'free', 'active');
  return new;
end $$;
create trigger on_profile_created after insert on public.profiles
  for each row execute function public.handle_new_profile_subscription();

-- ===== payments (escritas apenas pelo servidor via service role) =====
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  mp_payment_id text not null unique,
  tier public.plan_tier not null,
  amount_cents integer not null check (amount_cents >= 0),
  status public.payment_status not null,
  raw jsonb,
  created_at timestamptz not null default now()
);
create index payments_user_idx on public.payments(user_id);

-- ===== ai_generations =====
create table public.ai_generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  restaurant_id uuid references public.restaurants(id) on delete set null,
  input jsonb not null,
  output jsonb,
  status text not null default 'success' check (status in ('success', 'error')),
  error_message text,
  created_at timestamptz not null default now()
);
create index ai_generations_user_time_idx on public.ai_generations(user_id, created_at desc);

-- ===== Limites por plano (aplicados no banco, não só no frontend) =====
create or replace function public.user_tier(uid uuid) returns public.plan_tier
language sql stable security definer set search_path = public as $$
  select coalesce((select tier from public.subscriptions
    where user_id = uid and status = 'active' and (current_period_end is null or current_period_end > now())
    order by created_at desc limit 1), 'free'::public.plan_tier);
$$;

create or replace function public.enforce_menu_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner uuid; lim int; cnt int;
begin
  select owner_id into owner from public.restaurants where id = new.restaurant_id;
  select max_menus into lim from public.plans where tier = public.user_tier(owner);
  select count(*) into cnt from public.menus m join public.restaurants r on r.id = m.restaurant_id where r.owner_id = owner;
  if cnt >= lim then raise exception 'Limite de cardápios do plano atingido'; end if;
  return new;
end $$;
create trigger menus_limit before insert on public.menus
  for each row execute function public.enforce_menu_limit();

create or replace function public.enforce_product_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner uuid; lim int; cnt int;
begin
  select r.owner_id into owner from public.menus m join public.restaurants r on r.id = m.restaurant_id where m.id = new.menu_id;
  select max_products into lim from public.plans where tier = public.user_tier(owner);
  select count(*) into cnt from public.products p join public.menus m on m.id = p.menu_id
    join public.restaurants r on r.id = m.restaurant_id where r.owner_id = owner;
  if cnt >= lim then raise exception 'Limite de produtos do plano atingido'; end if;
  return new;
end $$;
create trigger products_limit before insert on public.products
  for each row execute function public.enforce_product_limit();

-- ===== RLS =====
alter table public.profiles enable row level security;
alter table public.plans enable row level security;
alter table public.restaurants enable row level security;
alter table public.menus enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;
alter table public.ai_generations enable row level security;

-- profiles
create policy profiles_select on public.profiles for select using (id = auth.uid() or public.is_super_admin());
create policy profiles_update on public.profiles for update using (id = auth.uid() or public.is_super_admin())
  with check (id = auth.uid() or public.is_super_admin());

-- plans: leitura pública, escrita só super admin
create policy plans_select on public.plans for select using (true);
create policy plans_admin_write on public.plans for all using (public.is_super_admin()) with check (public.is_super_admin());

-- Funções auxiliares (security definer): consultam as tabelas sem reaplicar RLS.
-- Necessárias para evitar recursão infinita entre as políticas de restaurants e menus.
create or replace function public.owns_restaurant(rid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.restaurants where id = rid and owner_id = auth.uid());
$$;

create or replace function public.owns_menu(mid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.menus m join public.restaurants r on r.id = m.restaurant_id
                 where m.id = mid and r.owner_id = auth.uid());
$$;

-- cardápio publicado cujo dono não está bloqueado
create or replace function public.menu_is_public(mid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.menus m
                 join public.restaurants r on r.id = m.restaurant_id
                 join public.profiles p on p.id = r.owner_id
                 where m.id = mid and m.is_published and not p.is_blocked);
$$;

-- restaurante com ao menos um cardápio público
create or replace function public.restaurant_is_public(rid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.menus m
                 join public.restaurants r on r.id = m.restaurant_id
                 join public.profiles p on p.id = r.owner_id
                 where r.id = rid and m.is_published and not p.is_blocked);
$$;

-- restaurants
create policy restaurants_owner_all on public.restaurants for all
  using ((owner_id = auth.uid() and not public.is_blocked_user()) or public.is_super_admin())
  with check ((owner_id = auth.uid() and not public.is_blocked_user()) or public.is_super_admin());
create policy restaurants_public_read on public.restaurants for select
  using (public.restaurant_is_public(id));

-- menus
create policy menus_owner_all on public.menus for all
  using ((public.owns_restaurant(restaurant_id) and not public.is_blocked_user()) or public.is_super_admin())
  with check ((public.owns_restaurant(restaurant_id) and not public.is_blocked_user()) or public.is_super_admin());
create policy menus_public_read on public.menus for select
  using (public.menu_is_public(id));

-- categories
create policy categories_owner_all on public.categories for all
  using ((public.owns_menu(menu_id) and not public.is_blocked_user()) or public.is_super_admin())
  with check ((public.owns_menu(menu_id) and not public.is_blocked_user()) or public.is_super_admin());
create policy categories_public_read on public.categories for select
  using (public.menu_is_public(menu_id));

-- products
create policy products_owner_all on public.products for all
  using ((public.owns_menu(menu_id) and not public.is_blocked_user()) or public.is_super_admin())
  with check ((public.owns_menu(menu_id) and not public.is_blocked_user()) or public.is_super_admin());
create policy products_public_read on public.products for select
  using (public.menu_is_public(menu_id));

-- subscriptions / payments: usuário só lê; escrita exclusiva do servidor (service role ignora RLS)
create policy subscriptions_select on public.subscriptions for select using (user_id = auth.uid() or public.is_super_admin());
create policy payments_select on public.payments for select using (user_id = auth.uid() or public.is_super_admin());

-- ai_generations
create policy ai_select on public.ai_generations for select using (user_id = auth.uid() or public.is_super_admin());
create policy ai_insert on public.ai_generations for insert with check (user_id = auth.uid());

-- ===== Storage =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-images', 'menu-images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "menu_images_public_read" on storage.objects for select using (bucket_id = 'menu-images');
create policy "menu_images_owner_write" on storage.objects for insert to authenticated
  with check (bucket_id = 'menu-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "menu_images_owner_update" on storage.objects for update to authenticated
  using (bucket_id = 'menu-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "menu_images_owner_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'menu-images' and (storage.foldername(name))[1] = auth.uid()::text);
