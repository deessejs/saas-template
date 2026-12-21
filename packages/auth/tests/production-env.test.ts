import { describe, expect, it } from "vitest"
import { clientSchema, serverSchema } from "@workspace/env/schema"

const productionEnv = {
  NODE_ENV: "production",
  DATABASE_URL: "postgresql://saas:saas@db.example.test:5432/saas",
  BETTER_AUTH_SECRET: "a-production-secret-with-at-least-32-characters",
  BETTER_AUTH_URL: "https://app.example.test",
  NEXT_PUBLIC_APP_URL: "https://app.example.test",
  ALLOWED_ORIGINS: "https://app.example.test,https://www.example.test",
  MAIL_TRANSPORT: "resend",
  RESEND_API_KEY: "re_test_only",
  RESEND_FROM_EMAIL: "auth@example.test",
}

describe("production public URL configuration", () => {
  it("accepts matching HTTPS app and auth origins in production", () => {
    expect(serverSchema.safeParse(productionEnv).success).toBe(true)
    expect(clientSchema.safeParse(productionEnv).success).toBe(true)
  })

  it("rejects local or non-HTTPS production app and auth URLs", () => {
    expect(
      serverSchema.safeParse({
        ...productionEnv,
        BETTER_AUTH_URL: "http://localhost:3000",
      }).success,
    ).toBe(false)
    expect(
      clientSchema.safeParse({
        ...productionEnv,
        NEXT_PUBLIC_APP_URL: "https://127.0.0.1:3000",
      }).success,
    ).toBe(false)
    expect(
      serverSchema.safeParse({
        ...productionEnv,
        BETTER_AUTH_URL: "https://user:password@app.example.test",
      }).success,
    ).toBe(false)
    expect(
      clientSchema.safeParse({
        ...productionEnv,
        NEXT_PUBLIC_APP_URL: "https://app.example.test/dashboard",
      }).success,
    ).toBe(false)
  })

  it("rejects mismatched origins and an allowlist that omits the app", () => {
    expect(
      serverSchema.safeParse({
        ...productionEnv,
        BETTER_AUTH_URL: "https://auth.example.test",
      }).success,
    ).toBe(false)
    expect(
      serverSchema.safeParse({
        ...productionEnv,
        ALLOWED_ORIGINS: "https://www.example.test",
      }).success,
    ).toBe(false)
  })

  it("keeps localhost defaults available for development and smoke runs", () => {
    expect(
      serverSchema.safeParse({ NODE_ENV: "development" }).success,
    ).toBe(true)
    expect(clientSchema.safeParse({ NODE_ENV: "development" }).success).toBe(
      true,
    )
  })
})
