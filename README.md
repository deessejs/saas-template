<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/banner-ds.jpg">
    <source media="(prefers-color-scheme: light)" srcset="public/banner-ds.jpg">
    <img src="public/banner-ds.jpg" alt="SaaS Template banner" width="900">
  </picture>
</p>

<h1 align="center">SaaS Template</h1>

<p align="center">
<strong>Single-tenant SaaS starter foundation.</strong>
  Next.js 16 · Better Auth · Drizzle · Tailwind v4 · Deploy in minutes.
</p>

<p align="center">
  <a href="https://github.com/deessejs/saas-template/blob/main/LICENSE">
    <img src="https://img.shields.io/github/license/deessejs/saas-template" alt="License">
  </a>
  <a href="https://github.com/deessejs/saas-template/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/deessejs/saas-template/ci.yml?label=CI" alt="CI">
  </a>
  <a href="https://github.com/deessejs/saas-template/stargazers">
    <img src="https://img.shields.io/github/stars/deessejs/saas-template?style=social" alt="Stars">
  </a>
</p>

<p align="center">
  <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fdeessejs%2Fsaas-template">
    <img src="https://vercel.com/button" alt="Deploy with Vercel">
  </a>
  <a href="https://github.com/deessejs/saas-template/codespaces/new">
    <img src="https://github.com/codespaces/badge.svg" alt="Open in GitHub Codespaces">
  </a>
</p>

> 👉 **Need workspaces / multi-tenant?** See [`deessejs/saas-template-multi-tenant`](https://github.com/deessejs/saas-template-multi-tenant) — same monorepo with the Better Auth Organization plugin wired in, for users who need per-tenant data isolation and invite-based memberships.

---

## What's included

| Layer | What you get | Why it matters |
|---|---|---|
| **Apps** | `apps/web` (marketing), `apps/app` (authenticated product), `apps/docs` (Fumadocs) | Three deployable surfaces, each with its own purpose. |
| **Auth** | `packages/auth` (Better Auth + Drizzle adapter, email verification, password reset) | Persistent email/password accounts, protected by `apps/app/proxy.ts`. |
| **API** | `packages/api` (Hono + oRPC, authenticated current-profile route) | Typed API boundary with the current account scoped to its session. |
| **Database** | `packages/database` (Drizzle ORM + PostgreSQL) | Shared schema and database access for the apps and packages. |
| **UI** | `packages/ui` (shadcn/ui + Tailwind v4) | Shared components and design tokens. |
| **Tooling** | pnpm 11 workspaces, Turbo v2, strict catalogs, shared ESLint + TS configs | Shared tooling and commands for the monorepo. |
| **Single-tenant** | No organization plugin, no org schema, no org client | Accounts are standalone; organization membership and tenant isolation are not included. |

## Why this template

- **Modern, but boring where it matters.** Next.js 16, Tailwind v4, React 19, TypeScript 6. Chosen because they're the default for new SaaS projects in 2026.
- **Lockfile-clean pnpm catalogs.** All shared versions live in `pnpm-workspace.yaml` with `catalogMode: strict`. No drift between apps.
- **Real account flow.** Email verification is enforced on protected pages. Local email links are printed by the console transport.
- **Real database.** Postgres locally (Docker) or in the cloud. Schema is generated, not hand-written.
- **Three apps, one repo.** Marketing, product, docs. Each deployable independently to Vercel.

## Quick start

> [!TIP]
> Don't want to install anything locally? [Open in GitHub Codespaces](https://github.com/deessejs/saas-template/codespaces/new). PostgreSQL is pre-configured in the dev container.

### Prerequisites

- Node.js **22.14.0+** (also required by the official CLI)
- pnpm **11+** (`corepack enable` if not installed)
- Docker Compose (for local Postgres). You can use an existing Postgres database instead.

### Initialize from the public CLI

```bash
# Create from the public catalog. This does not install template dependencies.
npx --yes @deessejs/cli@3.6.1 template init saas-template --dir ./my-saas --no-install
cd my-saas

# Start local PostgreSQL and install workspace dependencies
docker compose up -d db
pnpm install

# Configure local environment
cp .env.example .env.local

# Create the Better Auth tables in the local database (development only)
pnpm db:push

# Start product, marketing, and docs apps
pnpm dev
```

Open the product at `http://localhost:3000`, marketing at `http://localhost:3001`, and docs at `http://localhost:3002`. Sign up with an email address, then copy the verification URL printed in the terminal running the product app. Password reset links are printed there too. Local credentials in `compose.yaml` are for development only.

For a direct source checkout instead of the public CLI, clone this repository and run the same commands from its root.

## Available commands

| Command | What it does |
|---|---|
| `pnpm dev` | Start every app in dev mode |
| `pnpm build` | Build every workspace |
| `pnpm lint` | Lint every workspace |
| `pnpm typecheck` | Type-check every workspace |
| `pnpm test` | Run package tests (some auth and API tests use Postgres) |
| `pnpm db:generate` | Diff schema → write SQL migration |
| `pnpm db:migrate` | Apply pending migrations |
| `pnpm db:push` | Sync schema directly (dev only. Never in prod) |
| `pnpm db:studio` | Open Drizzle Studio in the browser |
| `pnpm auth:generate` | Regenerate Better Auth schema after changing auth configuration |
| `pnpm env:check` | Validate that all required env vars are present |
| `pnpm dedupe:check` | Detect duplicated dependencies |

## Environment variables

| Variable | Required | Where | Purpose |
|---|---|---|---|
| `BETTER_AUTH_URL` | Production | server | Public HTTPS app origin; must match `NEXT_PUBLIC_APP_URL` |
| `BETTER_AUTH_SECRET` | Production | server | At least 32 characters. Generate: `openssl rand -base64 32` |
| `DATABASE_URL` | Runtime | server | Postgres connection string; set for local app use and required in production |
| `ALLOWED_ORIGINS` | Production | server | HTTPS origin list for CSRF; must include the app origin |
| `MAIL_TRANSPORT` | Production | server | `console` locally; production requires `resend` |
| `RESEND_API_KEY` | Production | server | Required for Resend delivery |
| `RESEND_FROM_EMAIL` | Production | server | Sender address verified with Resend |
| `NEXT_PUBLIC_APP_NAME` | No | client | Marketing site brand |
| `NEXT_PUBLIC_APP_URL` | Production | client | Public HTTPS URL of `apps/app`; set before the production build |

The checked-in defaults target the local Compose database and console email transport. Generate a local auth secret with `openssl rand -base64 32` and set `BETTER_AUTH_SECRET` in `.env.local`. Localhost HTTP defaults remain valid in development and non-deployment builds. Production validation requires `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` to be matching, non-local HTTPS origins, with the app origin in `ALLOWED_ORIGINS`; set these values before building `apps/app` because Next.js inlines the public URL into the client bundle. On Vercel Preview only, when `VERCEL=1` and `VERCEL_ENV=preview`, the template may derive that origin from Vercel's validated `VERCEL_URL` (`*.vercel.app`). An explicit valid `NEXT_PUBLIC_APP_URL` takes precedence. Production deployments never derive a public origin from `VERCEL_URL` and must set the app and auth URLs explicitly.

## Production readiness checklist

- **App configuration:** set `DATABASE_URL`, a unique 32+ character `BETTER_AUTH_SECRET`, matching public HTTPS `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL`, and `ALLOWED_ORIGINS` containing the app origin. Vercel Preview can derive the app origin from its platform-provided deployment URL when no explicit `NEXT_PUBLIC_APP_URL` is set; an explicit app URL must be used consistently for auth and allowed origins.
- **Transactional email:** set `MAIL_TRANSPORT=resend`, `RESEND_API_KEY`, and `RESEND_FROM_EMAIL` to a sender address verified by your Resend account. `onboarding@resend.dev` is only a development default. Auth email work is registered with the host's request-lifecycle adapter; the Next.js route uses `after()` so sending can finish after the response. This starter has not been exercised with a hosted Resend account or real inbox, so sender verification, provider acceptance, spam placement, and delivery latency remain unproven until you test them with a controlled mailbox.
- **Schema changes:** generate and review Drizzle migrations, take or confirm a recoverable database backup, then apply the committed migrations with `pnpm db:migrate` as an explicit release step. `pnpm db:push` is for development only; the app does not run schema DDL at startup.
- **Recovery:** configure backups or point-in-time recovery with your chosen Postgres host, document who can restore them, and perform a restore rehearsal against a staging database before handling real user data. The template supplies no backup service, restore automation, or migration rollback command; recovery depends on your database provider and runbook.
- **Billing:** no billing integration, plans, price, currency, tax treatment, or account-versus-organization billing policy is included or selected. Decide those product rules before adding a billing integration.

## Project structure

```
.
├── apps/
│   ├── web/        # Next.js 16 (marketing site) (public, no auth)
│   ├── app/        # Next.js 16 (authenticated product) (proxy.ts guard)
│   └── docs/       # Next.js 16 (Fumadocs site)
├── packages/
│   ├── auth/       # Better Auth setup (single source of truth)
│   ├── database/   # Drizzle ORM + schema (CLI-generated for auth tables)
│   ├── api/        # Hono + oRPC router
│   ├── email/      # React Email templates (Console dev / Resend prod)
│   ├── ui/         # shadcn/ui + Tailwind v4 design system
│   ├── env/        # Zod-validated env (server + client)
│   ├── cookies/    # Cookie consent UI
│   ├── utils/      # General utilities
│   ├── eslint-config/
│   └── typescript-config/
├── pnpm-workspace.yaml  # catalogs (strict)
├── turbo.json           # pipelines
└── .env.example
```

## Deployment

### One-click

The Vercel button creates a project from this repository; it does not provision Postgres, email, production secrets, or all three app projects. Configure each app's root directory and production environment separately before deploying.

### Per-app mapping

| App | Production URL |
|---|---|
| `apps/web` | `https://yourdomain.com` |
| `apps/app` | `https://app.yourdomain.com` |
| `apps/docs` | `https://docs.yourdomain.com` |

## Customization

This template is **single-tenant by design**. The Better Auth guides under `docs/guides/better-auth/` explain the lock-ins:

- No `organization(...)` plugin in `packages/auth/src/auth.ts`.
- No `databaseHooks.session.create.before` for org auto-create.
- No `organizationClient()` on the client.
- Email verification is enforced in `apps/app/proxy.ts` (unverified users redirect to `/verify-email`).

If you need organization membership, invitations, or tenant isolation, use the separate [`saas-template-multi-tenant`](https://github.com/deessejs/saas-template-multi-tenant) project. Do not add organization tables without defining and testing data isolation.

Billing is not included. The DeesseJS blocks catalogue currently offers Redis and an admin dashboard; it does not provide a supported Stripe billing block. The DeesseJS monorepo's Stripe setup is organization and per-seat based, so it does not fit this single-tenant starter without a tenant-ownership decision. Choose the billing provider, pricing model, and tenant ownership model as a separate product decision before adding billing.

This repository is a technical starter foundation. Before launch, customize product data and policies, configure production email and deployment environments, and validate the application against your own security, privacy, and operational requirements.

## Architecture notes

- **Proxy, not middleware.** Next.js 16 renamed `middleware.ts` to `proxy.ts`. The auth guard lives at `apps/app/proxy.ts`.
- **Catalogs, not manual pins.** All shared versions are centralized in `pnpm-workspace.yaml` with `catalogMode: strict`.
- **Schema ownership.** `packages/database/src/schema/auth.ts` is owned by the Better Auth CLI. Never hand-edit.
- **Single source of truth for auth config.** Everything lives in `packages/auth/src/auth.ts`; routes and components import from `@workspace/auth`.

## Contributing

Open an issue to discuss larger changes. For typos, broken links, and small fixes, PRs are welcome.

## License

[MIT](./LICENSE). See the LICENSE file for details.

## Support

- Issues: [github.com/deessejs/saas-template/issues](https://github.com/deessejs/saas-template/issues)
- Discussions: [github.com/deessejs/saas-template/discussions](https://github.com/deessejs/saas-template/discussions)
- Email: [support@deessejs.com](mailto:support@deessejs.com)
