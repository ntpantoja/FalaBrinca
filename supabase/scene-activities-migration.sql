-- Novo tipo de atividade: "scene" (cena com várias perguntas).
-- Aplique no Supabase e depois use "Importar biblioteca" no painel master
-- (/admin/conteudo) para as 6 cenas entrarem na biblioteca dos assinantes.
-- Sem esta migração, o app continua funcionando: o botão "Cenas" só
-- aparece quando há atividades do tipo scene publicadas.
alter table public.learning_activities
  drop constraint if exists learning_activities_kind_check;
alter table public.learning_activities
  add constraint learning_activities_kind_check
  check (kind in ('figures', 'association', 'sentence', 'puzzle', 'memory', 'scene'));
