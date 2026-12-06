-- Sincronização de progresso no servidor (PR-8, item 4 fase 2).
-- Uma linha por conta: o progresso (estrelas, palavras, tentativas,
-- sessões e uso diário) deixa de viver só no localStorage e passa a
-- poder ser lido noutro aparelho da mesma conta.
--
-- ATENÇÃO: esta migração NÃO é aplicada por este PR.
-- O responsável deve aplicá-la manualmente no editor SQL do Supabase
-- (ver supabase/APLICAR-PROGRESS-SYNC.md). Até lá, /api/progress
-- devolve 503 e o aplicativo continua funcionando só com o progresso
-- local, sem mostrar erro para a criança.
create table if not exists public.user_progress (
 user_id uuid primary key references auth.users(id) on delete cascade,
 stars integer not null default 0 check(stars >= 0),
 words jsonb not null default '{}'::jsonb,
 attempts jsonb not null default '[]'::jsonb,
 sessions jsonb not null default '[]'::jsonb,
 daily_usage jsonb not null default '{}'::jsonb,
 rule_version text not null default 'v3',
 updated_at timestamptz not null default now()
);
alter table public.user_progress enable row level security;
-- As políticas abaixo expressam a regra de propriedade (só a própria
-- conta lê e escreve a própria linha). O acesso hoje passa só pela
-- service_role, no padrão do repo usado por /api/profile, por isso os
-- privilégios diretos continuam revogados logo abaixo; as políticas
-- valem se um dia o acesso direto for liberado.
drop policy if exists "O responsável só lê o próprio progresso" on public.user_progress;
create policy "O responsável só lê o próprio progresso"
 on public.user_progress for select
 to authenticated using (auth.uid() = user_id);
drop policy if exists "O responsável só cria o próprio progresso" on public.user_progress;
create policy "O responsável só cria o próprio progresso"
 on public.user_progress for insert
 to authenticated with check (auth.uid() = user_id);
drop policy if exists "O responsável só atualiza o próprio progresso" on public.user_progress;
create policy "O responsável só atualiza o próprio progresso"
 on public.user_progress for update
 to authenticated using (auth.uid() = user_id)
 with check (auth.uid() = user_id);
revoke all on public.user_progress from anon, authenticated;
grant all on public.user_progress to service_role;
comment on table public.user_progress is
 'Progresso por conta (PR-8). Migração aplicada manualmente pelo responsável no editor SQL do Supabase; não aplicada por este PR.';
