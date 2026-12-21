import { describe, expect, it } from "vitest"
import { createRouterClient } from "@orpc/server"
import type { Session, User } from "better-auth"
import { appRouter } from "../src/router/index.js"

const headers = new Headers()

describe("current user procedure", () => {
  it("rejects requests without an authenticated session", async () => {
    const client = createRouterClient(appRouter, {
      context: { headers, user: null, session: null },
    })

    await expect(client.user.current()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    })
  })

  it("returns only the user attached to the authenticated session", async () => {
    const user = {
      id: "user-current",
      name: "Current User",
      email: "current@example.test",
      emailVerified: true,
      image: null,
      createdAt: new Date("2026-01-01T00:00:00Z"),
      updatedAt: new Date("2026-01-02T00:00:00Z"),
    } satisfies User
    const session = {
      id: "session-current",
      userId: user.id,
      token: "opaque-test-token",
      expiresAt: new Date("2026-01-03T00:00:00Z"),
      createdAt: new Date("2026-01-01T00:00:00Z"),
      updatedAt: new Date("2026-01-01T00:00:00Z"),
      ipAddress: null,
      userAgent: null,
    } satisfies Session
    const client = createRouterClient(appRouter, {
      context: { headers, user, session },
    })

    await expect(client.user.current()).resolves.toEqual(user)
  })
})
