# FalaBrinca

Aplicativo educativo visual para crianças de 3 a 5 anos, acompanhado por um adulto. **Não substitui avaliação ou terapia fonoaudiológica.**

## Fluxo atual

- `/`: cadastro/login direto com Google ou e-mail, perfil e escolha entre **R$ 19,90/mês**, **R$ 179,90/ano com renovação automática** (equivale a R$ 14,99/mês, cerca de 25% de desconto), cobrado de uma vez e sem parcelamento na mesma área. O anual é a opção recomendada e vem pré-selecionado. Após confirmação do acesso, assinantes abrem o painel de prática e a conta master abre o dashboard administrativo.
- `/conta`: cadastro, Google, confirmação por e-mail, perfil familiar e assinatura.
- `/atividades`: biblioteca protegida. Todos os usuários comuns precisam de assinatura ativa ou passe válido e dispositivo cadastrado.
- `/admin`: dashboard exclusivo do master, com indicadores e atalhos para conteúdo, área do usuário, conta e dispositivos.
- `/admin/conteudo`: gestão de atividades, ilustrações e gravação de áudio por figura.
- `/admin/clientes`: endereço antigo mantido como alias do dashboard.
- `/dispositivos`: lista e desconexão dos até três dispositivos por conta.

As categorias são **Animais, Alimentos, Cores, Objetos, Emoções, Transportes, Ações e Natureza**. O material de importação inclui 168 atividades e 492 rodadas, com 21 atividades de formação de frases (incluindo 5 de pedidos funcionais do dia a dia — "Eu quero água", "Mamãe, eu quero colo" — em nível iniciante). O editor usa três níveis de dificuldade:

1. **Inicial**: a figura de referência permanece visível acima de três opções na mesma tela. O áudio diz a palavra e convida à repetição; a criança toca no desenho igual. Um erro permite tentar novamente, e o acerto libera a próxima palavra. Não é preciso apertar outro botão para mostrar as opções.
2. **Intermediário**: associações de imagens com instruções faladas.
3. **Avançado**: organização de histórias em imagens.

O editor master separa **Palavras e frases**, **Quebra-cabeças**, **Jogos de memória**, **Cenas**, **Sequências** e **Ligar as figuras**, com filtros de categoria, dificuldade e publicação. Na área infantil, a tela inicial separa os tipos de jogo em cartões ilustrados (**Palavras e frases**, **Quebra-cabeças**, **Jogos de memória**, **Cenas**, **Sequências** e **Ligar as figuras**); cada tipo abre suas categorias e sua própria trilha, sem misturar quebra-cabeça ou memória com as palavras. Dentro de **Palavras e frases**, a trilha intercala as rodadas de figuras, associações e frases da categoria. As rodadas são distribuídas em até três níveis de tamanho parecido. O botão **Próxima** abre a rodada seguinte do mesmo nível direto. A comemoração aparece ao concluir um nível, quando a criança libera o próximo. Ao terminar a categoria, pode escolher outra ou voltar ao menu. O progresso é guardado no navegador. Sair de uma atividade (inclusive durante o carregamento) volta às categorias do tipo escolhido.

No **Painel dos Pais → Combinado de hoje**, configure metas opcionais de minutos e/ou atividades completas por dia. As barras mostram o realizado e sugerem uma pausa quando a meta é atingida, sem bloquear jogos. O tempo inclui somente atividades abertas, visíveis e sem pausa; rodadas e peças não contam como atividades completas. O dia segue Brasília. Metas e registros ficam neste navegador, sem sincronização ou soma entre os três dispositivos. Não é necessário executar SQL para essa organização e essas metas.

Há também **24 atividades de quebra-cabeça de quatro peças**, **8 jogos da memória**, **12 atividades de cena** (uma imagem com várias perguntas: quem, o quê e onde) e **6 sequências** (historinhas ilustradas em 4 etapas: a criança toca nas cartas na ordem — primeiro, depois, por último — ouve a frase de cada etapa e, no fim, a história inteira narrada) e **6 atividades de ligar as figuras** (associação semântica: tocar na figura, ouvir o nome, tocar no destino — abelha → mel, peixe → rio — e ouvir a frase de relação, com linha colorida ligando o par), com áudio, pausa e recompensas. O atalho de prática guiada foi retirado. Após implantar esta versão, use **Gestão de conteúdo → Importar biblioteca (168)** com a conta master para incluir os novos cards. Uma biblioteca que já usa quebra-cabeças e memória pode importar as frases usando o banco atual. A importação preserva os cards existentes e recria os cards iniciais excluídos. Para as sequências entrarem, execute antes `supabase/sequence-activities-migration.sql` no Supabase; para ligar as figuras, `supabase/matching-activities-migration.sql`. Veja [o guia de ativação](ATIVAR-131-ATIVIDADES.md) se ainda precisar habilitar os formatos no banco.

As figuras usam ilustrações infantis geradas em estilo consistente (324 palavras, 8 categorias, 6 tipos de jogo, as 12 cenas completas e as 24 etapas das sequências), hospedadas como WebP no bucket público `activity-media` do Supabase Storage (prefixo `generated/`, mesmo padrão dos áudios) e mapeadas em `lib/image-manifest.json`; `scripts/build-images.mjs` recorta as grades geradas, reescreve o manifesto e indica o upload pendente; `scripts/build-new-images.mjs` recorta o lote das novas cenas e sequências. Ao servir a atividade, a ilustração do manifesto substitui o emoji/SVG antigo, mas imagem manual enviada pelo admin (HTTPS) continua vencendo, e o emoji é o fallback se a imagem falhar.

Não há leitura obrigatória nos jogos. Não gravamos a voz das crianças e não verificamos a pronúncia ou a repetição. O master pode gravar a pronúncia das figuras no editor. Favoritos e progresso ficam no dispositivo, separados da conta.

## Configurar os serviços

- **[Ativar planos, dispositivos e painel comercial](ATIVAR-PLANOS-E-PAINEL-COMERCIAL.md)** — preços, migração SQL e eventos de pagamento desta versão.
- **[Atualizar para o painel das referências](ATUALIZAR-PAINEL-VISUAL.md)** — categorias novas, progresso, metas, gráfico e acesso direto.
- [Cadastro e pagamentos](ATIVAR-CADASTRO-E-PAGAMENTOS.md).
- [Google e perfil familiar](ATUALIZAR-GOOGLE-E-PERFIL.md).
- **[Ativar a conta master e importar a biblioteca](ATIVAR-ACESSO-MASTER.md)** — necessário nesta atualização.

Para uma instalação nova, execute `supabase/schema.sql` e depois `supabase/commercial-devices-migration.sql`. Para a atualização de uma instalação já existente, execute as migrações necessárias de conteúdo e `supabase/commercial-devices-migration.sql`, configure `MASTER_USER_ID` e importe as atividades no painel. A biblioteca fica no banco, não é recriada nem sobrescrita ao reiniciar. Sem configuração ou sem assinatura, o sistema não libera jogos por fallback.

## Executar

Requer Node.js 24 LTS.

```bash
npm ci
npm run dev
```

Abra `http://localhost:3000`. Copie `.env.example` para `.env.local` para configurar serviços de teste. Nunca envie chaves secretas ao GitHub ou ao chat.

```bash
npm run build
npm start
```

## Testes

```bash
npm test
npm run build
npm run typecheck
npx playwright install chromium
npm run test:e2e
npm run test:auth-ui
```

`test:e2e` verifica entrada direta no cadastro, plano e ausência de demonstração, autenticação obrigatória, proteção do painel, webhook e exclusão das páginas privadas do cache. Precisa de build sem configuração Supabase pública.

`test:auth-ui` faz um build com serviço Supabase local **simulado**, testa confirmação, Google, as 168 atividades e permissões/CRUD do master. Não usa um banco Supabase real nem cobra cartões. O provedor em `tests/mock-supabase.mjs` é uma fixture de teste e nunca deve ser usado como backend real. Depois dessa suíte, execute `npm run build` com as configurações corretas para remover o build fictício. Em ambientes com Chromium já instalado, defina `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`.

Os testes de permissão verificam que metadados `role: master` no usuário comum não concedem acesso administrativo; o ID configurado e o usuário verificado no servidor são a autoridade. Os testes de edição incluem conflitos de versão e exclusão. Os painéis têm testes de fluxo de pagamento, dados de seleção, metas, persistência, exportação e configurações. Validações de conteúdo cobrem categorias, níveis, respostas e imagens.

**Validação local simulada não comprova a configuração real de Supabase, Google, Storage ou Stripe.** Execute a migração e o roteiro manual do guia na sua conta antes de usar comercialmente.

## Arquitetura

- `lib/access.ts`: verificação de assinatura ou master no servidor. Não confia no papel enviado pelo cliente.
- `app/api/library`, `app/api/activities/[id]`: dados protegidos da biblioteca e das rodadas.
- `app/api/admin/*`: somente master; operações de escrita também conferem origem da requisição.
- `learning_activities`: conteúdo no Supabase com RLS e escrita/leitura exclusivas pelas APIs do servidor.
- `MASTER_USER_ID`: UUID do proprietário configurado apenas no servidor. Não é senha nem e-mail. Não existe administrador padrão.
- `lib/catalog.ts` e `lib/activity-content.ts`: material de importação inicial. Não são fallback público.
- `app/api/admin/seed`: importação explícita; preserva registros existentes.
- `app/api/admin/media`: valida, redimensiona e reencoda ilustrações PNG/JPG/WebP antes de enviar ao Storage.
- `app/api/checkout`, `account`, `portal`, `webhooks/stripe`: cobrança, status verificado e cancelamento pelo Stripe.
- `app/api/profile`: nomes da família, com autorização explícita e verificação do usuário.

Os novos preços aceitos são BRL 1990/mês e BRL 17990/ano. Os preços anteriores (BRL 2000/mês e BRL 20000/ano) continuam reconhecidos como legados. Ao substituir os IDs na Vercel, preserve os anteriores nas variáveis `STRIPE_LEGACY_MONTHLY_PRICE_IDS` e `STRIPE_LEGACY_ANNUAL_PRICE_IDS`, conforme o guia comercial, para manter o acesso de assinantes existentes. As cobranças antigas não mudam automaticamente. Execute `supabase/update-plan-prices.sql` no Supabase para atualizar os valores e a classificação do dashboard master.

## PWA e privacidade

O aplicativo continua instalável em HTTPS. Cadastro, pagamento e prática precisam de internet. **Biblioteca, conta, painel master, APIs e callbacks não entram no cache**; atividades exigem conexão para validar o acesso. Uma rodada já carregada pode continuar em memória, mas cada nova abertura consulta o servidor. Conteúdo exibido pode ser capturado; não há DRM.

O primeiro nome da criança e o nome do responsável ficam no perfil autenticado, não no cache offline. Cartões são processados pelo Stripe. A voz usa recursos do navegador/dispositivo. As ilustrações da biblioteca ficam em um bucket público e não devem conter dados pessoais.

Antes de vender, mantenha identificação comercial e atendimento publicados, termos e privacidade revisados, SMTP, limites de autenticação, proteção contra abuso e monitoramento configurados. Não há reembolso automático, exclusão autônoma de conta ou sincronização do progresso nesta versão.

Para gravar a pronúncia de cada figura no painel master, siga [Gravar áudio das figuras](GRAVAR-AUDIO-DAS-FIGURAS.md). Em instalações existentes, execute `supabase/recorded-audio-migration.sql` uma vez no Supabase.

A versão comercial possui duas modalidades, até três dispositivos por conta e painel master de clientes/vendas. Para ativar em projeto existente ou novo, siga [Planos, dispositivos e painel comercial](ATIVAR-PLANOS-E-PAINEL-COMERCIAL.md), incluindo a migração SQL e os novos preços/eventos no Stripe.

Veja [Sessões e painel master](SESSOES-E-PAINEL-MASTER.md) para os ajustes de permanência do login e [Custos de operação](CUSTOS-DE-OPERACAO.md) para o orçamento de referência.

Para testar uma compra de R$ 5 sem mudar os preços dos clientes, siga [Teste privado de compra](TESTAR-COMPRA-R5.md). A opção aparece somente para a conta autorizada e depende de configurar um preço separado no Stripe.
