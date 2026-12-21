#!/usr/bin/env tsx
/**
 * Real env validation — runs the server + client Zod schemas and reports
 * any issues. Replaces the previous `pnpm env:check` (which was just
 * `tsc --noEmit` and validated zero env vars).
 *
 * Usage:
 *   pnpm env:check           # validates whatever's in process.env
 *   NODE_ENV=production pnpm env:check
 *
 * Production invariants (database, auth secret, public HTTPS URLs, trusted
 * origins and Resend configuration) live in `packages/env/src/schema.ts` and
 * are shared by this check and the runtime env packages.
 */

import { serverSchema, clientSchema } from "../packages/env/src/schema.ts"

const NODE_ENV = process.env.NODE_ENV ?? "development"
const errors: string[] = []

// Server env — superRefines handle production-only checks automatically.
const serverParsed = serverSchema.safeParse(process.env)
if (!serverParsed.success) {
  for (const issue of serverParsed.error.issues) {
    const path = issue.path.join(".") || "(root)"
    errors.push(`server.${path}: ${issue.message}`)
  }
}

// Client env.
const clientParsed = clientSchema.safeParse(process.env)
if (!clientParsed.success) {
  for (const issue of clientParsed.error.issues) {
    const path = issue.path.join(".") || "(root)"
    errors.push(`client.${path}: ${issue.message}`)
  }
}

if (errors.length > 0) {
  // eslint-disable-next-line no-console
  console.error(`\n[env-check] ✗ Invalid environment for NODE_ENV=${NODE_ENV}:\n`)
  for (const e of errors) {
    // eslint-disable-next-line no-console
    console.error(`  - ${e}`)
  }
  // eslint-disable-next-line no-console
  console.error(
    "\nCopy .env.example to .env at the repo root and fill in the values.\n",
  )
  process.exit(1)
}

// eslint-disable-next-line no-console
console.log(`[env-check] ✓ ${NODE_ENV} environment valid`)
process.exit(0)
