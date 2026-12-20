-- MenuIA: suporte ao painel super admin (auditoria e métricas)

create table public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles(id) on delete set null,
  action text not null check (char_length(action) between 1 and 60),
  target_user_id uuid references public.profiles(id) on delete set null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index admin_audit_log_created_idx on public.admin_audit_log(created_at desc);
alter table public.admin_audit_log enable row level security;
-- somente leitura para super admin; escrita apenas pelo servidor (service role)
create policy audit_select on public.admin_audit_log for select using (public.is_super_admin());

-- Métricas agregadas e exatas, executadas no banco e protegidas por permissão
create or replace function public.admin_metrics() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_super_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'users', (select count(*) from profiles),
    'new_users_30d', (select count(*) from profiles where created_at > now() - interval '30 days'),
    'blocked_users', (select count(*) from profiles where is_blocked),
    'restaurants', (select count(*) from restaurants),
    'menus', (select count(*) from menus),
    'published_menus', (select count(*) from menus where is_published),
    'products', (select count(*) from products),
    'active_pro', (select count(*) from subscriptions where status = 'active' and tier = 'pro' and (current_period_end is null or current_period_end > now())),
    'active_premium', (select count(*) from subscriptions where status = 'active' and tier = 'premium' and (current_period_end is null or current_period_end > now())),
    -- receita recorrente: só assinaturas pagas via Mercado Pago (concessões manuais não entram)
    'mrr_cents', (select coalesce(sum(p.price_cents), 0) from subscriptions s join plans p on p.tier = s.tier
                  where s.status = 'active' and s.tier <> 'free' and s.mp_preapproval_id is not null
                    and (s.current_period_end is null or s.current_period_end > now())),
    'revenue_30d_cents', (select coalesce(sum(amount_cents), 0) from payments where status = 'approved' and created_at > now() - interval '30 days'),
    'ai_generations_30d', (select count(*) from ai_generations where created_at > now() - interval '30 days')
  );
end $$;
revoke all on function public.admin_metrics() from public, anon;
grant execute on function public.admin_metrics() to authenticated;
