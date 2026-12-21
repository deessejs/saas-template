import { z } from "zod"

/**
 * Server-side env contract.
 *
 * Required in every runtime that imports `@workspace/env/server`:
 *   - DATABASE_URL          Postgres connection string
 *
 * Optional (defaults shown):
 *   - NODE_ENV              "development" | "test" | "production"
 *   - TEST_DATABASE_URL     Falls back to DATABASE_URL when unset
 *   - BETTER_AUTH_SECRET    >=32 chars in prod; optional in dev/test
 *                           (better-auth auto-generates a dev-only default)
 *                           Generate: openssl rand -base64 32
 *   - AUTH_SECRET           Alias for BETTER_AUTH_SECRET (resolved at the
 *                           package boundary, so call sites only see the
 *                           resolved value)
 *   - BETTER_AUTH_URL       Defaults locally; production requires HTTPS and
 *                           the same origin as NEXT_PUBLIC_APP_URL.
 *   - NEXT_PUBLIC_APP_URL   Defaults locally; production requires a public
 *                           HTTPS URL and inclusion in ALLOWED_ORIGINS.
 *   - ALLOWED_ORIGINS       CSV. Defaults to localhost dev origins.
 *
 * BETTER_AUTH_SECRET note: better-auth validates the secret internally.
 * In production (NODE_ENV=production), it throws if unset. In dev/test,
 * it uses a built-in default. Making it optional here lets the test
 * suite run without env vars while still enforcing it at prod startup.
 */

const csv = z
  .string()
  .transform((s) => s.split(",").map((p) => p.trim()).filter(Boolean))

function isLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "")
  return (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host === "::1" ||
    /^f[cd][0-9a-f]{2}:/i.test(host) ||
    /^fe[89ab][0-9a-f]:/i.test(host) ||
    host === "0.0.0.0" ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    /^169\.254\./.test(host)
  )
}

function isPublicHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return (
      url.protocol === "https:" &&
      !isLocalHostname(url.hostname) &&
      !url.username &&
      !url.password &&
      url.pathname === "/" &&
      !url.search &&
      !url.hash
    )
  } catch {
    return false
  }
}

function originOf(value: string): string | undefined {
  try {
    return new URL(value).origin
  } catch {
    return undefined
  }
}

/**
 * Vercel exposes these system values at both build and runtime. Only derive a
 * preview origin when the platform marker and Preview environment agree, and
 * the deployment host is a plain Vercel-owned HTTPS hostname.
 */
export function vercelPreviewAppUrl(
  env: Record<string, string | undefined>,
): string | undefined {
  if (env.VERCEL !== "1" || env.VERCEL_ENV !== "preview") return undefined

  if (env.NEXT_PUBLIC_APP_URL !== undefined) {
    return isPublicHttpsUrl(env.NEXT_PUBLIC_APP_URL)
      ? originOf(env.NEXT_PUBLIC_APP_URL)
      : undefined
  }

  const host = env.VERCEL_URL
  if (!host || host.trim() !== host || /[\s/@?#]/.test(host)) return undefined

  try {
    const url = new URL(`https://${host}`)
    if (
      !url.hostname.endsWith(".vercel.app") ||
      url.hostname === "vercel.app" ||
      url.port ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      url.username ||
      url.password ||
      !isPublicHttpsUrl(url.origin)
    ) {
      return undefined
    }
    return url.origin
  } catch {
    return undefined
  }
}

function withVercelPreviewDefaults(input: unknown): unknown {
  if (!input || typeof input !== "object" || Array.isArray(input)) return input
  const env = input as Record<string, unknown>
  const origin = vercelPreviewAppUrl({
    VERCEL: typeof env.VERCEL === "string" ? env.VERCEL : undefined,
    VERCEL_ENV:
      typeof env.VERCEL_ENV === "string" ? env.VERCEL_ENV : undefined,
    VERCEL_URL: typeof env.VERCEL_URL === "string" ? env.VERCEL_URL : undefined,
    NEXT_PUBLIC_APP_URL:
      typeof env.NEXT_PUBLIC_APP_URL === "string"
        ? env.NEXT_PUBLIC_APP_URL
        : undefined,
  })
  if (!origin) return input

  return {
    ...env,
    BETTER_AUTH_URL: env.BETTER_AUTH_URL ?? origin,
    NEXT_PUBLIC_APP_URL: env.NEXT_PUBLIC_APP_URL ?? origin,
    ALLOWED_ORIGINS: env.ALLOWED_ORIGINS ?? origin,
  }
}

export const serverSchema = z.preprocess(withVercelPreviewDefaults, z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: z.string().url().optional(),
  TEST_DATABASE_URL: z.string().url().optional(),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  // Optional. In production, better-auth throws if unset.
  // In dev/test, better-auth uses a built-in default secret.
  // We only validate length when the value is present (prevents crash in test).
  BETTER_AUTH_SECRET: z
    .string()
    .min(32, "Run: openssl rand -base64 32 (>= 32 chars required)")
    .optional(),
  AUTH_SECRET: z.string().min(32).optional(),
  ALLOWED_ORIGINS: csv.default([]),

  // Mailer — Resend (prod)
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM_EMAIL: z
    .string()
    .email()
    .default("onboarding@resend.dev"),
  RESEND_FROM_NAME: z.string().min(1).default("SaaS Template"),

  // Mailer — transport selector
  //   "console" (default) → logs to stdout, zero infrastructure
  //   "resend"            → production, uses RESEND_API_KEY
  MAIL_TRANSPORT: z
    .enum(["console", "resend"])
    .default("console"),
})
  // Production-only invariants. Skipped in dev/test so contributors don't
  // need a full .env to start the app. Enforced in prod because each of these
  // silently degrades to a stub (e.g. dummy `{}` DB, default localhost URL,
  // empty Resend key) that looks fine in dev and breaks in prod.
  .superRefine((data, ctx) => {
    if (data.NODE_ENV !== "production") return

    if (!isPublicHttpsUrl(data.BETTER_AUTH_URL)) {
      ctx.addIssue({
        code: "custom",
        message: "BETTER_AUTH_URL must be a non-local HTTPS URL in production",
        path: ["BETTER_AUTH_URL"],
      })
    }

    if (!isPublicHttpsUrl(data.NEXT_PUBLIC_APP_URL)) {
      ctx.addIssue({
        code: "custom",
        message:
          "NEXT_PUBLIC_APP_URL must be a non-local HTTPS URL in production",
        path: ["NEXT_PUBLIC_APP_URL"],
      })
    }

    const authOrigin = originOf(data.BETTER_AUTH_URL)
    const appOrigin = originOf(data.NEXT_PUBLIC_APP_URL)
    if (authOrigin && appOrigin && authOrigin !== appOrigin) {
      ctx.addIssue({
        code: "custom",
        message:
          "BETTER_AUTH_URL and NEXT_PUBLIC_APP_URL must use the same origin",
        path: ["BETTER_AUTH_URL"],
      })
    }

    const allowedOrigins = data.ALLOWED_ORIGINS.flatMap((origin) => {
      try {
        const url = new URL(origin)
        if (
          url.protocol !== "https:" ||
          isLocalHostname(url.hostname) ||
          url.username ||
          url.password ||
          url.pathname !== "/" ||
          url.search ||
          url.hash
        ) {
          ctx.addIssue({
            code: "custom",
            message:
              "Production ALLOWED_ORIGINS entries must be non-local HTTPS origins",
            path: ["ALLOWED_ORIGINS"],
          })
          return []
        }
        return [url.origin]
      } catch {
        ctx.addIssue({
          code: "custom",
          message: "Production ALLOWED_ORIGINS entries must be valid URLs",
          path: ["ALLOWED_ORIGINS"],
        })
        return []
      }
    })

    if (appOrigin && !allowedOrigins.includes(appOrigin)) {
      ctx.addIssue({
        code: "custom",
        message: "ALLOWED_ORIGINS must include NEXT_PUBLIC_APP_URL",
        path: ["ALLOWED_ORIGINS"],
      })
    }

    if (!data.DATABASE_URL) {
      ctx.addIssue({
        code: "custom",
        message:
          "DATABASE_URL is required in production (was optional in dev to keep onboarding simple)",
        path: ["DATABASE_URL"],
      })
    }

    const secret = data.BETTER_AUTH_SECRET ?? data.AUTH_SECRET
    if (!secret || secret.length < 32) {
      ctx.addIssue({
        code: "custom",
        message:
          "BETTER_AUTH_SECRET (>= 32 chars) is required in production. Run: openssl rand -base64 32",
        path: ["BETTER_AUTH_SECRET"],
      })
    }

    if (data.MAIL_TRANSPORT === "resend" && !data.RESEND_API_KEY) {
      ctx.addIssue({
        code: "custom",
        message:
          "RESEND_API_KEY is required when MAIL_TRANSPORT=resend (or use MAIL_TRANSPORT=console for dev)",
        path: ["RESEND_API_KEY"],
      })
    }

    if (data.MAIL_TRANSPORT !== "resend") {
      ctx.addIssue({
        code: "custom",
        message:
          "MAIL_TRANSPORT=resend is required in production so verification and password-reset emails are delivered",
        path: ["MAIL_TRANSPORT"],
      })
    }

    if (data.RESEND_FROM_EMAIL === "onboarding@resend.dev") {
      ctx.addIssue({
        code: "custom",
        message:
          "Set RESEND_FROM_EMAIL to a sender address verified for your production email account",
        path: ["RESEND_FROM_EMAIL"],
      })
    }
  }))

/**
 * Client-side env contract. Only NEXT_PUBLIC_* values, safe to bundle to the
 * browser. Values are inlined at build time by the bundler.
 */
export const clientSchema = z.preprocess(withVercelPreviewDefaults, z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default("SaaS Template"),
  NEXT_PUBLIC_APP_DESCRIPTION: z
    .string()
    .min(1)
    .default("SaaS application built with Next.js and shared UI components"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
}).superRefine((data, ctx) => {
  if (
    data.NODE_ENV === "production" &&
    !isPublicHttpsUrl(data.NEXT_PUBLIC_APP_URL)
  ) {
    ctx.addIssue({
      code: "custom",
      message: "NEXT_PUBLIC_APP_URL must be a non-local HTTPS URL in production",
      path: ["NEXT_PUBLIC_APP_URL"],
    })
  }
}).transform((data) => ({
  NEXT_PUBLIC_APP_NAME: data.NEXT_PUBLIC_APP_NAME,
  NEXT_PUBLIC_APP_DESCRIPTION: data.NEXT_PUBLIC_APP_DESCRIPTION,
  NEXT_PUBLIC_APP_URL: data.NEXT_PUBLIC_APP_URL,
})))

export type ServerEnv = z.infer<typeof serverSchema>
export type ClientEnv = z.infer<typeof clientSchema>
