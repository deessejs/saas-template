import { clientSchema, type ClientEnv } from "./schema.js"

/**
 * Client-safe env. Only NEXT_PUBLIC_* values are referenced, so the bundler
 * inlines them at build time. No runtime guard needed (browser is the only
 * runtime that imports this).
 *
 * Development may fall back to schema defaults. Invalid production client
 * URLs fail the build so a bundle cannot silently point to localhost.
 */
const parsed = clientSchema.safeParse({
  NODE_ENV: process.env.NODE_ENV,
  NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
  NEXT_PUBLIC_APP_DESCRIPTION: process.env.NEXT_PUBLIC_APP_DESCRIPTION,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
})

if (!parsed.success && process.env.NODE_ENV === "production") {
  throw new Error(
    `[env] Invalid production client environment: ${parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ")}`,
  )
}

if (
  !parsed.success &&
  typeof (globalThis as { window?: unknown }).window === "undefined"
) {
  // eslint-disable-next-line no-console
  console.warn(
    "[env] Client env validation warnings (using defaults):",
    parsed.error.issues,
  )
}

export const clientEnv: Readonly<ClientEnv> = Object.freeze(
  parsed.success
    ? parsed.data
    : {
        NEXT_PUBLIC_APP_NAME:
          process.env.NEXT_PUBLIC_APP_NAME ?? "SaaS Template",
        NEXT_PUBLIC_APP_DESCRIPTION:
          process.env.NEXT_PUBLIC_APP_DESCRIPTION ??
          "SaaS application built with Next.js and shared UI components",
        NEXT_PUBLIC_APP_URL:
          process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
      },
)
