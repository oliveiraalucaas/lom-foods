# LOM Foods

App de delivery de comida: navegue por restaurantes e categorias, monte sua sacola, finalize pedidos, acompanhe o histórico e salve restaurantes favoritos.

> Projeto em evolução. O plano de melhorias (segurança, testes, CI, deploy) está sendo executado em fases, cada uma em um pull request.

## Stack

- **Next.js 14** (App Router, Server Components e Server Actions) + **TypeScript**
- **PostgreSQL** + **Prisma** (migrations e seed)
- **NextAuth** com login pelo Google, sessões no banco
- **Tailwind CSS** + **shadcn/ui** (Radix)
- **Docker Compose** para o banco local
- ESLint, Prettier, Husky, lint-staged e commitlint (Conventional Commits)

## Rodando localmente

### Pré-requisitos

- Node.js 20+
- Docker (com Docker Compose)

### Passo a passo

```bash
# 1. Instale as dependências (também gera o Prisma Client e ativa os git hooks)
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

1. Em [Google Cloud Console → Credenciais](https://console.cloud.google.com/apis/credentials), crie um **ID do cliente OAuth** do tipo *Aplicativo da Web*.
2. Adicione o URI de redirecionamento `http://localhost:3000/api/auth/callback/google`.
3. Copie o Client ID e o Client Secret para o `.env`.

## Scripts

| Script | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` / `npm start` | Build e servidor de produção |
| `npm run lint` | ESLint |
| `npm run typecheck` | Checagem de tipos (tsc) |
| `npm run setup` | Sobe o banco, aplica migrations e roda o seed |
| `npm run db:up` / `db:down` | Sobe e para o Postgres (Docker) |
| `npm run db:migrate` | Cria e aplica uma nova migration (desenvolvimento) |
| `npm run db:deploy` | Aplica migrations pendentes |
| `npm run db:seed` | Popula o catálogo (não duplica se já houver dados) |
| `npm run db:reset` | **Apaga o banco local** e recria do zero com seed |

## Estrutura

```
app/
  _actions/      Server Actions (pedidos, favoritos)
  _components/   Componentes compartilhados (ui/ = shadcn)
  _context/      Estado da sacola
  _helpers/      Funções de preço e formatação
  _lib/          Prisma Client e configuração do NextAuth
  api/auth/      Rotas do NextAuth
  ...            Páginas (restaurantes, produtos, categorias, pedidos, favoritos)
prisma/
  schema.prisma  Modelo de dados
  migrations/    Histórico de migrations
  seed.ts        Dados de exemplo
```

## Créditos

Baseado no projeto da **Full Stack Week**, de Felipe Rocha. A partir dele, este repositório recebe correções de segurança, testes, CI, deploy e novas funcionalidades. Os restaurantes e marcas do seed são fictícios.
