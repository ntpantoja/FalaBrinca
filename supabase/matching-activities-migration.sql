-- Novo tipo de atividade: "matching" (ligar as figuras: abelha → mel,
-- peixe → rio). Aplique no Supabase e depois use "Importar biblioteca"
-- no painel master (/admin/conteudo) para as atividades entrarem na
-- biblioteca dos assinantes.
-- Sem esta migração, o app continua funcionando: o cartão "Ligar as
-- figuras" só aparece quando há atividades do tipo matching publicadas.
alter table public.learning_activities
  drop constraint if exists learning_activities_kind_check;
alter table public.learning_activities
  add constraint learning_activities_kind_check
  check (kind in ('figures', 'association', 'sentence', 'puzzle', 'memory', 'scene', 'sequence', 'matching'));
