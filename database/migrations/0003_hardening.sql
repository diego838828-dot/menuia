-- MenuIA: endurecimento apontado pelo advisor de segurança do Supabase

-- search_path fixo (a função só usa now() e NEW, que não dependem do search_path)
alter function public.set_updated_at() set search_path = '';

-- Funções de gatilho não devem ser chamáveis via /rest/v1/rpc.
-- O Postgres checa EXECUTE apenas na criação do trigger, não ao dispará-lo.
revoke execute on function
  public.enforce_menu_limit(),
  public.enforce_product_limit(),
  public.handle_new_profile_subscription(),
  public.handle_new_user(),
  public.protect_profile_privileged()
from public, anon, authenticated;

-- user_tier é usada pelo app autenticado; visitantes anônimos não precisam dela
revoke execute on function public.user_tier(uuid) from public, anon;

-- As funções auxiliares de RLS (is_super_admin, is_blocked_user, owns_restaurant, owns_menu,
-- menu_is_public, restaurant_is_public) permanecem executáveis por anon/authenticated de propósito:
-- as políticas as avaliam com o papel de quem consulta. Elas só informam sobre o próprio chamador
-- ou sobre dados já públicos. admin_metrics() valida is_super_admin() internamente.
