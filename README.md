# LOM Foods

App de delivery de comida: navegue por restaurantes e categorias, monte sua sacola, finalize pedidos, acompanhe o status e avalie o que pediu. Donos de restaurante têm um painel para fazer o pedido andar: confirmado → em preparo → em transporte → entregue.

[![CI](https://github.com/oliveiraalucaas/lom-foods/actions/workflows/ci.yml/badge.svg)](https://github.com/oliveiraalucaas/lom-foods/actions/workflows/ci.yml)

**No ar: https://lom-foods.vercel.app**

### Teste em 1 minuto

1. Abra https://lom-foods.vercel.app/login.
2. Clique em **Entrar como cliente demo**, escolha um restaurante, monte a sacola e finalize o pedido.
3. Em outra janela anônima, entre como **restaurante demo**. O painel abre com o seu pedido: avance o status até "entregue".
4. Volte ao cliente, em **Meus Pedidos**, e avalie o pedido. A nota aparece na página do restaurante.

As contas demo são compartilhadas entre visitantes: o que você fizer, outras pessoas podem ver.

|                                                Início                                                 |                                              Restaurante                                              |                                               Sacola                                                |
| :---------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------: |
|               <img src="docs/screenshots/home.png" width="240" alt="Página inicial" />                |    <img src="docs/screenshots/restaurante.png" width="240" alt="Página do restaurante com nota" />    |                 <img src="docs/screenshots/sacola.png" width="240" alt="Sacola" />                  |
|                                           **Meus pedidos**                                            |                                       **Painel do restaurante**                                       |                                           **Avaliações**                                            |
| <img src="docs/screenshots/meus-pedidos.png" width="240" alt="Meus pedidos com cancelar e avaliar" /> | <img src="docs/screenshots/painel.png" width="240" alt="Painel do restaurante com fluxo de status" /> | <img src="docs/screenshots/avaliacoes.png" width="240" alt="Avaliações na página do restaurante" /> |

### Destaques

- **Regras de negócio no servidor:**
  - preços e totais são calculados no servidor, em centavos, a partir do banco;
  - o fluxo de status do pedido tem transições validadas e concorrência otimista;
  - só dá para avaliar pedido próprio e entregue, uma vez por pedido.
- **Defesa em profundidade:**
  - Zod com `.strict()` em toda Server Action;
  - restrições `CHECK` e índices únicos no Postgres;
  - limite de requisições atômico no próprio banco;
  - `callbackUrl` restrito ao próprio site;
  - dados pessoais mínimos nas telas públicas.
- **Testes de verdade:**
  - 176 testes de unidade e integração contra Postgres real;
  - testes E2E com Playwright contra o build de produção;
  - cada regra importante foi conferida com testes de mutação: a regra foi removida e o teste falhou.
- **CI e deploy:**
  - o GitHub Actions roda auditoria, lint, tipos, sincronia schema↔migrations, testes, build e E2E;
  - deploy na Vercel com Neon, com um banco isolado para cada preview e uma trava no build que impede preview de usar o banco de produção.

## Stack

- **Next.js 16** (App Router, Server Components e Server Actions) + **React 19** + **TypeScript**
- **PostgreSQL** + **Prisma 7** (adapter `pg`, migrations e seed)
- **NextAuth** com login pelo Google e contas demo, sessões no banco
- **Tailwind CSS 4** + **shadcn/ui** (Radix)
- **Zod** para validar toda entrada das Server Actions
- **Vitest** com testes de integração contra PostgreSQL real e **Playwright** para E2E
- **Docker Compose** para o banco local; **Vercel** + **Neon** em produção
- **GitHub Actions** para CI
- ESLint, Prettier, Husky, lint-staged e commitlint (Conventional Commits)

## Rodando localmente

### Pré-requisitos

- Node.js 24 LTS. Com nvm: `nvm install && nvm use`, que lê o `.nvmrc`
- npm 11 (vem com o Node 24)
- Docker (com Docker Compose)

### Passo a passo

```bash
# 1. Instale as dependências (também gera o Prisma Client e ativa os git hooks).
#    O npm 11 só roda scripts de instalação dos pacotes listados em "allowScripts"
#    no package.json (hoje: Prisma e esbuild).
npm install

# 2. Crie o arquivo de ambiente e preencha os valores
cp .env.example .env
#    - troque POSTGRES_PASSWORD e use a mesma senha no DATABASE_URL
#    - gere o NEXTAUTH_SECRET: openssl rand -base64 32
#    - (opcional) GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET para habilitar o login
#    - (opcional) DEMO_LOGIN_ENABLED=true para as contas de demonstração

# 3. Suba o banco, aplique as migrations e popule com dados de exemplo
npm run setup

# 4. Rode o app
npm run dev
```

Acesse http://localhost:3000.

Sem as credenciais do Google, as páginas públicas (início, restaurantes, produtos, busca) funcionam normalmente. Para testar o resto sem Google, use as contas de demonstração.

### Contas de demonstração

Com `DEMO_LOGIN_ENABLED=true`, a página `/login` mostra dois botões:

- **Cliente demo:** faz pedidos, cancela enquanto o pedido está confirmado e avalia pedidos entregues.
- **Restaurante demo:** dono do Brasa Burger e do Sakura Sushi; abre o painel em `/dashboard` e muda o status dos pedidos.

As contas e alguns pedidos de exemplo são criados pelo `npm run setup` (seed idempotente). São contas **compartilhadas**: qualquer visitante usa as mesmas. A sessão demo dura 1 dia.

### Login com Google

1. Em [Google Cloud Console → Credenciais](https://console.cloud.google.com/apis/credentials), crie um **ID do cliente OAuth** do tipo _Aplicativo da Web_.
2. Adicione o URI de redirecionamento `http://localhost:3000/api/auth/callback/google`.
3. Copie o Client ID e o Client Secret para o `.env`.

## Scripts

| Script                            | O que faz                                                 |
| --------------------------------- | --------------------------------------------------------- |
| `npm run dev`                     | Servidor de desenvolvimento                               |
| `npm run build` / `npm start`     | Build e servidor de produção                              |
| `npm run lint`                    | ESLint                                                    |
| `npm run format` / `format:check` | Formata / confere a formatação (Prettier)                 |
| `npm run typecheck`               | Checagem de tipos (tsc)                                   |
| `npm test`                        | Testes unitários e de integração (Vitest + Postgres)      |
| `npm run test:e2e`                | Testes E2E (Playwright) contra o build de produção        |
| `npm run test:e2e:prod`           | Testes E2E públicos contra a produção (sem criar pedidos) |
| `npm run setup`                   | Sobe o banco, aplica migrations e roda o seed             |
| `npm run db:up` / `db:down`       | Sobe e para o Postgres (Docker)                           |
| `npm run db:migrate`              | Cria e aplica uma nova migration (desenvolvimento)        |
| `npm run db:deploy`               | Aplica migrations pendentes                               |
| `npm run db:seed`                 | Popula o catálogo (não duplica se já houver dados)        |
| `npm run db:reset`                | **Apaga o banco local** e recria do zero com seed         |

## Testes

```bash
npm run db:up   # o Postgres precisa estar rodando
npm test
```

Os testes rodam contra um **PostgreSQL real**, num banco separado: `<seu banco>_test`, derivado da `DATABASE_URL`, ou o valor de `TEST_DATABASE_URL`. Esse banco é recriado a partir das migrations a cada execução. Por segurança, os testes se recusam a rodar se o nome do banco não terminar em `_test`.

### Testes E2E (Playwright)

```bash
npx playwright install chromium   # uma vez
npm run build
npm run test:e2e
```

Os testes E2E usam o **build de produção** e um banco próprio, `<seu banco>_e2e`, ou o valor de `E2E_DATABASE_URL`. Esse banco é recriado com migrations e seed a cada execução, e os testes se recusam a rodar se o nome não terminar em `_e2e`. O login usa as contas demo, então não é preciso ter credenciais do Google. Os testes cobrem:

- navegação pública, busca, 404 e sacola;
- o fluxo completo de pedido: cliente pede → dono avança até entregue → cliente avalia → a nota aparece na página do restaurante;
- cancelamento de pedido;
- a página falha o teste se houver qualquer erro de console.

## CI

O GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) roda em todo PR e em push na `main`, em dois jobs com Postgres 17 descartável:

1. **Qualidade:** `npm audit` (falha em vulnerabilidade alta ou crítica), Prettier, ESLint, TypeScript, checagem de que `schema.prisma` e as migrations estão em sincronia, testes unitários e de integração e build.
2. **E2E:** build de produção e Playwright. Se falhar, o relatório fica como artefato.

Além do CI:

- **CodeQL** ([.github/workflows/codeql.yml](.github/workflows/codeql.yml)) faz análise estática de segurança (consultas `security-extended`) em todo PR, em push na `main` e toda semana.
- **Dependabot** ([.github/dependabot.yml](.github/dependabot.yml)) abre PRs semanais de atualização de dependências npm e de GitHub Actions.
  - As atualizações menores vêm agrupadas num PR só.
  - As majors com migração grande (TypeScript 7 e ESLint 10) ficam de fora até o `eslint-config-next` suportar.
  - PRs do Dependabot não geram preview na Vercel (`git.deploymentEnabled`), para não gastar branches do Neon. O CI testa esses PRs do mesmo jeito.
- **Secret scanning** com push protection, ativo no repositório: o GitHub bloqueia push que contenha um segredo conhecido.

## Deploy

Produção: **https://lom-foods.vercel.app**. Hospedagem na Vercel (Hobby) e banco Postgres no Neon (Free), via integração do Marketplace da Vercel. As funções e o banco ficam na mesma região, São Paulo (`gru1` / `sa-east-1`), para cada consulta não cruzar o continente.

- Cada push na `main` faz deploy de produção. Cada PR ganha um deploy de preview.
- **Previews nunca usam o banco de produção.** A integração do Neon cria um branch de banco para cada preview, a partir do de produção. Além disso, o build de preview compara o endpoint do banco com o de produção (`PRODUCTION_DATABASE_HOST`, definido só em Preview) e falha se forem o mesmo ([scripts/database-guard.mjs](scripts/database-guard.mjs)).
- O build da Vercel ([scripts/vercel-build.mjs](scripts/vercel-build.mjs)) roda `prisma migrate deploy` e o seed, que não duplica nada, pela conexão direta do Neon (`DATABASE_URL_UNPOOLED`). Depois gera o build do Next. Em execução, o app usa a conexão com pool (`DATABASE_URL`).
- Depois de cada deploy de produção, `npm run test:e2e:prod` roda os testes públicos contra https://lom-foods.vercel.app. O fluxo de pedidos fica de fora, para não criar dados de teste no site público.
- Variáveis na Vercel:
  - `DATABASE_URL*`: criadas pela integração do Neon.
  - `NEXTAUTH_SECRET`: diferente em produção e em preview.
  - `NEXTAUTH_URL`: só em produção. Nas previews, o NextAuth usa a URL do deploy.
  - `DEMO_LOGIN_ENABLED=true`
  - `CRON_SECRET`: só em produção, protege a rota de limpeza.
  - `DATABASE_APP_PASSWORD`: senha aleatória do papel de permissões mínimas, diferente em produção e em preview.
  - `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` (opcionais).

## Segurança e regras de negócio

- **Cabeçalhos de segurança:** Content-Security-Policy com **nonce por requisição** e `'strict-dynamic'`. Só os scripts do próprio Next rodam: script injetado ou handler inline (`onerror=...`) é bloqueado pelo navegador, e um teste E2E confere isso. Também `frame-ancestors 'none'`, `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS e sem `X-Powered-By`. O CSP fica em [proxy.ts](proxy.ts) e os demais cabeçalhos em [next.config.ts](next.config.ts).
- **Server Actions nunca confiam no cliente:** o usuário vem sempre da sessão no servidor, e toda entrada é validada com Zod (campos extras são recusados).
- **Pedido:** o cliente envia só restaurante, produtos e quantidades. Preços, descontos, taxa de entrega, totais e status são calculados no servidor a partir do banco, em centavos inteiros. Todos os produtos precisam ser do mesmo restaurante, e a quantidade vai de 1 a 99.
- **Histórico:** cada item do pedido guarda o preço e o desconto do momento da compra.
- **Integridade no banco:** restrições `CHECK` garantem preços não negativos, desconto entre 0 e 100, quantidade maior que zero e total igual a subtotal - descontos + entrega. Excluir um usuário remove os pedidos e favoritos dele.
- **Favoritos:** só o próprio usuário altera e lê os seus. Visitantes anônimos não recebem dados de ninguém.
- **Limite de requisições** (guardado no próprio Postgres, com UPSERT atômico em janela fixa): 10 pedidos, 30 favoritos, 60 mudanças de status e 10 avaliações por minuto por usuário; 30 buscas e 10 logins demo por minuto por IP.
- **Limpeza diária:** um cron da Vercel ([vercel.json](vercel.json)) chama `/api/cron/cleanup` às 6h UTC. A rota apaga sessões vencidas (inclusive as das contas demo), tokens de verificação vencidos e contadores de rate limit cuja janela já passou. Só roda com `Authorization: Bearer <CRON_SECRET>`, comparado em tempo constante. Sem `CRON_SECRET` configurado, a rota recusa tudo.
- **Permissões mínimas no banco:** na Vercel, o app conecta com o papel `lom_app`.
  - Ele só faz SELECT, INSERT, UPDATE e DELETE, sem DDL, sem `TRUNCATE` e sem acesso à tabela de migrations.
  - Migrations e seed rodam no build, com o dono do banco.
  - O próprio build cria ou atualiza o papel ([scripts/provision-app-role.mjs](scripts/provision-app-role.mjs)) com a senha de `DATABASE_APP_PASSWORD`. Se o papel não conectar, o build falha e o deploy anterior continua no ar. Nenhuma connection string sai da Vercel.
  - O app monta a URL trocando só o usuário e a senha da `DATABASE_URL`.
  - Um teste contra o Postgres real confere o que o papel pode e o que não pode fazer. O E2E também roda com um papel assim: permissão que faltar quebra o CI.
- **LGPD:**
  - [Política de privacidade](https://lom-foods.vercel.app/privacy) pública, com link no menu e no login.
  - Em **Minha conta**, o usuário **baixa todos os seus dados** em JSON: conta, pedidos, favoritos e avaliações. Tokens OAuth e de sessão ficam de fora.
  - Também em **Minha conta**, o usuário pode **excluir a conta**, digitando `EXCLUIR` para confirmar. Isso apaga em cascata pedidos, avaliações, favoritos, sessões e logins. Restaurantes que ele administrava ficam sem dono. As contas demo são compartilhadas e não podem ser excluídas.
  - O rate limit guarda só um HMAC do IP ou do id do usuário, nunca o IP em texto puro.
- **Sacola:** um restaurante por vez, de 1 a 99 unidades por item, salva no navegador (`localStorage`) e validada ao carregar. Dado inválido ou adulterado vira sacola vazia, e o servidor recalcula tudo ao finalizar.
- **Status do pedido:** só o dono do restaurante muda o status, e só pelas transições válidas (confirmado → em preparo → em transporte → entregue; cancelar até sair para entrega). Para quem não é dono, o pedido "não existe". A gravação só acontece se o status ainda for o que foi lido (concorrência otimista), então dois cliques ou duas abas não geram saltos.
- **Cancelamento pelo cliente:** só do próprio pedido e só enquanto ele está confirmado.
- **Avaliações:** só do próprio pedido, só depois de entregue e uma vez por pedido (índice único). Nota de 1 a 5 e comentário de até 280 caracteres, garantidos também por `CHECK` no banco. Na página pública aparece só o primeiro nome de quem avaliou.
- **Painel do restaurante:** quem não é dono recebe 404. Do cliente, o painel mostra só o primeiro nome.
- **Login demo:** desligado por padrão (`DEMO_LOGIN_ENABLED`). Aceita só as duas contas conhecidas, tem limite por IP (10 por minuto) e cria a sessão no banco com token aleatório em cookie `httpOnly`. O destino depois do login (`callbackUrl`) só pode ser uma página do próprio site.
- **Refazer pedido:** substitui a sacola pelos itens do pedido, sem misturar restaurantes. Os preços são recalculados no servidor ao finalizar.

## Estrutura

```
app/
  _actions/      Server Actions (pedidos, status, avaliações, favoritos, login demo)
  _data/         Consultas no servidor (favoritos, busca, notas, painel do dono)
  _components/   Componentes compartilhados (ui/ = shadcn)
  _context/      Estado da sacola
  _helpers/      Regras puras: preço em centavos, sacola, fluxo de status, URLs
  _hooks/        Hooks de cliente (favoritar)
  _types/        Tipos compartilhados derivados do Prisma
  _lib/          Prisma, NextAuth, sessão, schemas Zod, rate limit, catálogo
  api/auth/      Rotas do NextAuth
  dashboard/     Painel do dono do restaurante
  login/         Login (Google e contas demo)
  ...            Páginas (restaurantes, produtos, categorias, pedidos, favoritos)
prisma/
  schema.prisma  Modelo de dados (config em prisma.config.ts; cliente gerado em prisma/generated)
  migrations/    Histórico de migrations
  seed.ts        Dados de exemplo
e2e/             Testes E2E (Playwright) contra o build de produção
tests/
  unit/          Funções puras (preço, sacola, status, URLs, formatação)
  integration/   Server Actions e restrições do banco contra Postgres real
```

## Créditos

Baseado no projeto da **Full Stack Week**, de Felipe Rocha. A partir dele, este repositório recebe correções de segurança, testes, CI, deploy e novas funcionalidades. Os restaurantes e marcas do seed são fictícios.
