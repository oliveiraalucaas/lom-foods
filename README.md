# LOM Foods

App de delivery de comida: navegue por restaurantes e categorias, monte sua sacola, finalize pedidos, acompanhe o histórico e salve restaurantes favoritos.

> Projeto em evolução. O plano de melhorias (segurança, testes, CI, deploy) está sendo executado em fases, cada uma em um pull request.

## Stack

- **Next.js 16** (App Router, Server Components e Server Actions) + **React 19** + **TypeScript**
- **PostgreSQL** + **Prisma** (migrations e seed)
- **NextAuth** com login pelo Google, sessões no banco
- **Tailwind CSS** + **shadcn/ui** (Radix)
- **Zod** para validar toda entrada das Server Actions
- **Vitest** com testes de integração contra PostgreSQL real
- **Docker Compose** para o banco local
- ESLint, Prettier, Husky, lint-staged e commitlint (Conventional Commits)

## Rodando localmente

### Pré-requisitos

- Node.js 24 LTS (mínimo 22.12). Com nvm: `nvm install && nvm use`, que lê o `.nvmrc`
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

# 3. Suba o banco, aplique as migrations e popule com dados de exemplo
npm run setup

# 4. Rode o app
npm run dev
```

Acesse http://localhost:3000.

Sem as credenciais do Google, as páginas públicas (início, restaurantes, produtos, busca) funcionam normalmente. Login, pedidos e favoritos exigem as credenciais.

### Login com Google

1. Em [Google Cloud Console → Credenciais](https://console.cloud.google.com/apis/credentials), crie um **ID do cliente OAuth** do tipo _Aplicativo da Web_.
2. Adicione o URI de redirecionamento `http://localhost:3000/api/auth/callback/google`.
3. Copie o Client ID e o Client Secret para o `.env`.

## Scripts

| Script                            | O que faz                                            |
| --------------------------------- | ---------------------------------------------------- |
| `npm run dev`                     | Servidor de desenvolvimento                          |
| `npm run build` / `npm start`     | Build e servidor de produção                         |
| `npm run lint`                    | ESLint                                               |
| `npm run format` / `format:check` | Formata / confere a formatação (Prettier)            |
| `npm run typecheck`               | Checagem de tipos (tsc)                              |
| `npm test`                        | Testes unitários e de integração (Vitest + Postgres) |
| `npm run setup`                   | Sobe o banco, aplica migrations e roda o seed        |
| `npm run db:up` / `db:down`       | Sobe e para o Postgres (Docker)                      |
| `npm run db:migrate`              | Cria e aplica uma nova migration (desenvolvimento)   |
| `npm run db:deploy`               | Aplica migrations pendentes                          |
| `npm run db:seed`                 | Popula o catálogo (não duplica se já houver dados)   |
| `npm run db:reset`                | **Apaga o banco local** e recria do zero com seed    |

## Testes

```bash
npm run db:up   # o Postgres precisa estar rodando
npm test
```

Os testes rodam contra um **PostgreSQL real**, num banco separado: `<seu banco>_test`, derivado da `DATABASE_URL`, ou o valor de `TEST_DATABASE_URL`. Esse banco é recriado a partir das migrations a cada execução. Por segurança, os testes se recusam a rodar se o nome do banco não terminar em `_test`.

## Segurança e regras de negócio

- **Server Actions nunca confiam no cliente:** o usuário vem sempre da sessão no servidor, e toda entrada é validada com Zod (campos extras são recusados).
- **Pedido:** o cliente envia só restaurante, produtos e quantidades. Preços, descontos, taxa de entrega, totais e status são calculados no servidor a partir do banco, em centavos inteiros. Todos os produtos precisam ser do mesmo restaurante, e a quantidade vai de 1 a 99.
- **Histórico:** cada item do pedido guarda o preço e o desconto do momento da compra.
- **Integridade no banco:** restrições `CHECK` garantem preços não negativos, desconto entre 0 e 100, quantidade maior que zero e total igual a subtotal - descontos + entrega. Excluir um usuário remove os pedidos e favoritos dele.
- **Favoritos:** só o próprio usuário altera e lê os seus. Visitantes anônimos não recebem dados de ninguém.
- **Limite de requisições** (guardado no próprio Postgres, com UPSERT atômico em janela fixa): 10 pedidos por minuto por usuário, 30 favoritos por minuto por usuário e 30 buscas por minuto por IP.
- **Sacola:** um restaurante por vez, de 1 a 99 unidades por item, salva no navegador (`localStorage`) e validada ao carregar. Dado inválido ou adulterado vira sacola vazia, e o servidor recalcula tudo ao finalizar.
- **Refazer pedido:** substitui a sacola pelos itens do pedido, sem misturar restaurantes. Os preços são recalculados no servidor ao finalizar.

## Estrutura

```
app/
  _actions/      Server Actions (pedidos, favoritos) e tipo de resultado
  _data/         Consultas no servidor (favoritos do usuário, busca de restaurantes)
  _components/   Componentes compartilhados (ui/ = shadcn)
  _context/      Estado da sacola
  _helpers/      Regras puras: preço em centavos, sacola (reducer), formatação
  _hooks/        Hooks de cliente (favoritar)
  _types/        Tipos compartilhados derivados do Prisma
  _lib/          Prisma, NextAuth, sessão, schemas Zod, rate limit, catálogo
  api/auth/      Rotas do NextAuth
  ...            Páginas (restaurantes, produtos, categorias, pedidos, favoritos)
prisma/
  schema.prisma  Modelo de dados
  migrations/    Histórico de migrations
  seed.ts        Dados de exemplo
tests/
  unit/          Funções puras (preço, sacola, formatação, trava do banco de testes)
  integration/   Server Actions e restrições do banco contra Postgres real
```

## Créditos

Baseado no projeto da **Full Stack Week**, de Felipe Rocha. A partir dele, este repositório recebe correções de segurança, testes, CI, deploy e novas funcionalidades. Os restaurantes e marcas do seed são fictícios.
