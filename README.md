# MenuIA

> Inteligência que transforma cardápios em vendas.

SaaS para restaurantes criarem cardápios digitais com IA, publicarem com endereço próprio e QR Code, e receberem pedidos pelo WhatsApp.

**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS · Supabase (PostgreSQL, Auth, Storage) · OpenAI · Mercado Pago (assinaturas) · Zod · React Hook Form · `qrcode`

## Funcionalidades

- **Landing page** com demonstração, benefícios, planos (lidos do banco), FAQ e rodapé.
- **Autenticação:** cadastro com confirmação de e-mail, login, logout, recuperação de senha, rotas protegidas.
- **Dashboard:** visão geral com uso do plano, restaurantes, cardápios, categorias, produtos (foto, preço, disponibilidade, ordem), publicar/despublicar, QR Codes, assinatura e configurações.
- **Gerador de IA:** gera nomes, descrições, categorias e preços sugeridos em JSON validado no servidor, com tela de revisão antes de salvar.
- **Cardápio público** em `/menu/<slug>`, otimizado para celular, com botão de WhatsApp configurável.
- **Assinaturas** (Gratuito, Pro, Premium) via Mercado Pago, liberadas somente após confirmação por webhook assinado.
- **Super admin** em `/admin`: métricas, usuários (bloqueio), restaurantes, assinaturas (concessão manual), pagamentos, edição de planos, log de auditoria.

## Pré-requisitos

- Node.js 18.18+ (testado com 22) e npm
- Conta no [Supabase](https://supabase.com), na [OpenAI](https://platform.openai.com) e no [Mercado Pago Developers](https://www.mercadopago.com.br/developers)

## Instalação

```bash
npm install
cp .env.example .env.local   # preencha as variáveis (veja abaixo)
npm run dev                  # http://localhost:3000
```

## 1. Supabase

1. Crie um projeto em supabase.com.
2. Em **SQL Editor**, execute **em ordem** os arquivos:
   1. `database/migrations/0001_init.sql` (tabelas, RLS, triggers de limite de plano, bucket de imagens)
   2. `database/migrations/0002_admin.sql` (auditoria e métricas do admin)
   3. `database/migrations/0003_hardening.sql` (restrições de execução apontadas pelo advisor de segurança)
3. Em **Project Settings → API**, copie `Project URL`, `anon public` e `service_role` para o `.env.local`.
4. Em **Authentication → URL Configuration**:
   - *Site URL*: o valor de `NEXT_PUBLIC_APP_URL`
   - *Redirect URLs*: `<NEXT_PUBLIC_APP_URL>/auth/callback`
5. Em **Authentication → Providers → Email**: mantenha "Confirm email" ligado. Em produção, configure um SMTP próprio (o envio padrão do Supabase tem limite baixo).
6. O bucket `menu-images` (público, 5 MB, JPG/PNG/WebP) é criado pela migration.

### Criar o primeiro super admin

Cadastre-se normalmente pelo site e depois execute no SQL Editor:

```sql
update public.profiles set role = 'super_admin' where email = 'seu@email.com';
```

Por segurança, não existe tela para promover administradores.

## 2. OpenAI

Preencha `OPENAI_API_KEY`. O modelo padrão é `gpt-4o-mini` (altere em `OPENAI_MODEL`). O modelo precisa aceitar `response_format: json_object`.

Limites: 3 gerações por minuto por usuário e a cota mensal de cada plano (configurável no painel admin).

## 3. Mercado Pago

1. No painel de desenvolvedores, crie uma aplicação e copie o **Access Token** para `MERCADOPAGO_ACCESS_TOKEN` (use o de teste durante o desenvolvimento).
2. Em **Webhooks**, configure a URL de produção `https://SEU-DOMINIO/api/webhooks/mercadopago` e ative os eventos **Planos e assinaturas** e **Pagamentos**.
3. Copie a **assinatura secreta** do webhook para `MERCADOPAGO_WEBHOOK_SECRET`.
4. Para testar localmente, exponha a porta 3000 com um túnel (ex.: ngrok) e use a URL do túnel no webhook.
5. Teste com usuários de teste do Mercado Pago (comprador e vendedor) antes de ir para produção.

Como funciona a liberação: o checkout cria uma assinatura (`preapproval`) com `external_reference = userId:plano`. O plano só muda quando o webhook, **com assinatura HMAC válida e dentro de 10 minutos**, é recebido e o estado real é consultado na API do Mercado Pago, conferindo o valor contra o preço do plano. O retorno do navegador após o checkout não libera nada.

## Variáveis de ambiente

| Variável | Onde é usada | Secreta? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | navegador e servidor | não |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | navegador e servidor | não (protegida por RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | somente servidor | **sim** |
| `NEXT_PUBLIC_APP_URL` | links, QR Codes, retornos de auth e pagamento | não |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | somente servidor | **sim** |
| `MERCADOPAGO_ACCESS_TOKEN` | somente servidor | **sim** |
| `MERCADOPAGO_WEBHOOK_SECRET` | somente servidor | **sim** |

Chaves secretas são lidas por `serverEnv()` (`src/lib/env.ts`), que falha se chamado no navegador. Nunca use o prefixo `NEXT_PUBLIC_` nelas.

## Testes

```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint
npm test            # testes unitários (Vitest): webhook, IA, validações, utilitários
npm run test:db     # verificações em PostgreSQL real: RLS, triggers, limites de plano
```

`test:db` requer `pip install pgserver psycopg2-binary`. Ele sobe um PostgreSQL temporário com stubs de `auth` e `storage` do Supabase, aplica as migrations e testa o isolamento entre usuários.

## Deploy (ex.: Vercel)

1. Importe o repositório e defina todas as variáveis de ambiente.
2. Defina `NEXT_PUBLIC_APP_URL` com o domínio final (ele vai dentro dos QR Codes).
3. Atualize no Supabase a *Site URL* e as *Redirect URLs*, e no Mercado Pago a URL do webhook.
4. Faça um pagamento de teste ponta a ponta antes de divulgar.

## Estrutura

```
database/migrations/   SQL: schema, RLS, triggers, funções
src/app/               rotas (páginas, API routes, server actions)
  api/                 ai/generate, billing/checkout, webhooks/mercadopago
  dashboard/ admin/ menu/[slug]/ (auth)/ auth/
src/components/        ui/, landing/, dashboard/, admin/, auth/
src/lib/               env, supabase (client/server/public), validação (Zod), sanitização, utilitários
src/services/          ai.ts (OpenAI), mercadopago.ts
src/hooks/  src/types/ hooks e tipos compartilhados
src/middleware.ts      proteção de rotas e renovação de sessão
tests/                 Vitest + teste de banco em Python
```

## Segurança (resumo)

- RLS em todas as tabelas; dados de cada restaurante isolados; funções `security definer` evitam recursão entre políticas.
- Limites de cardápios e produtos por plano aplicados por trigger no banco.
- Pagamentos e assinaturas só são escritos pelo servidor (service role); usuários não podem se conceder plano nem se promover.
- Validação com Zod em todas as entradas; saída da IA validada e sanitizada; HTML removido de textos.
- Upload de imagens restrito à pasta do próprio usuário (política de Storage e checagem no servidor).
- Permissão de super admin verificada no servidor a cada ação; ações administrativas registradas em `admin_audit_log`.
- Rate limiting da IA persistido no banco (funciona em ambiente serverless).

## Limitações conhecidas e pendências

- **Termos de Uso e Política de Privacidade** não foram escritos (exigem revisão jurídica e LGPD). Publique antes de operar com clientes reais.
- Não há testes de ponta a ponta no navegador, e as telas não foram revisadas visualmente em dispositivos reais.
- O Mercado Pago deve ser validado no sandbox: especialmente se o evento `payment` traz o `external_reference` das cobranças recorrentes (afeta o histórico de pagamentos, não a liberação do plano).
- Alterar o preço de um plano vale só para novas assinaturas; quem já assina mantém o valor contratado.
- Quem cancela e tem mais itens que o plano gratuito permite mantém os dados, mas não cria novos acima do limite.
- Não há tela para consultar o log de auditoria (consulte a tabela `admin_audit_log`).
- Não há processamento de pedidos: o botão de WhatsApp apenas abre a conversa.
