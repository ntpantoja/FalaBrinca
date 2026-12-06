# Aplicar a migração de sincronização de progresso (PR-8)

> **Esta migração NÃO é aplicada pelo PR-8.** O PR só entrega o arquivo
> `supabase/20261206190000_progress_sync.sql` e o código que o usa.
> Sem a migração, `/api/progress` devolve 503 e o aplicativo continua
> funcionando só com o progresso local, sem erro visível.

## 1. Aplicar

1. Abrir o painel do Supabase do projeto **FalaBrinca**
   (ref `tmkujxsvchfgmhvvhvul`) e ir em **SQL Editor → New query**.
2. Colar o conteúdo inteiro de
   `supabase/20261206190000_progress_sync.sql`.
3. Clicar em **Run**. A migração é idempotente (pode rodar de novo sem
   duplicar nada): cria a tabela `public.user_progress`, ativa o RLS,
   cria as políticas de propriedade e revoga o acesso direto,
   deixando o acesso só para a `service_role` (padrão já usado por
   `/api/profile`).

## 2. Verificar

No mesmo SQL Editor, rodar:

```sql
select user_id, stars, rule_version, updated_at
from public.user_progress;
-- Antes de qualquer sincronização: 0 linhas (normal).
```

Depois, jogar uma atividade no site logado e rodar de novo: deve
aparecer 1 linha por conta, com as estrelas do aparelho. Para
confirmar o RLS, rodar como usuário autenticado (não service role):

```sql
select count(*) from public.user_progress;
-- Deve devolver só a linha da própria conta (ou 0, sem erro de acesso).
```

## 3. Reverter (rollback)

Se for preciso desfazer, no SQL Editor:

```sql
drop table if exists public.user_progress;
```

As políticas somem junto com a tabela. O aplicativo volta a
funcionar só com o progresso local; nenhum outro dado é afetado.

## Limites conhecidos

- Só sincronizam estrelas, palavras praticadas, tentativas, sessões e
  uso diário. Atividades concluídas da trilha, favoritas, metas
  (títulos e objetivos), configurações de som e o nome da criança
  continuam só locais (o nome já é sincronizado por `/api/profile`).
- Se dois aparelhos jogarem ao mesmo tempo, a união (merge) preserva
  palavras, tentativas e sessões dos dois; as estrelas ficam com o
  maior total dos dois lados, não com a soma.
