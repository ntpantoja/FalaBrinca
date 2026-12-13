-- Novo tipo de atividade: "sequence" (historinha em ordem: primeiro,
-- depois, por último). Aplique no Supabase e depois use "Importar
-- biblioteca" no painel master (/admin/conteudo) para as novas cenas e
-- sequências entrarem na biblioteca dos assinantes.
-- Sem esta migração, o app continua funcionando: o cartão "Sequências"
-- só aparece quando há atividades do tipo sequence publicadas.
alter table public.learning_activities
  drop constraint if exists learning_activities_kind_check;
alter table public.learning_activities
  add constraint learning_activities_kind_check
  check (kind in ('figures', 'association', 'sentence', 'puzzle', 'memory', 'scene', 'sequence'));
