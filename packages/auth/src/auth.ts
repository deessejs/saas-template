import { betterAuth } from "better-auth"
import { drizzleAdapter } from "@better-auth/drizzle-adapter"
import { nextCookies } from "better-auth/next-js"
import { db } from "@workspace/database"
import * as schema from "@workspace/database"
import { serverEnv } from "@workspace/env/server"
import { sendAuthEmail, templates } from "@workspace/email"
import { runAuthBackgroundTask } from "./background-tasks.js"

/**
 * Log a transactional email failure. Hook your observability vendor here
 * (Sentry.captureException, metrics.increment("email_send_failure_total", {flow}),
 * structured log shipping, etc.). Kept as a thin local function so the auth
 * config stays pure and the observability layer is swappable.
 */
function logEmailFailure(flow: string): void {
	console.error(
		`[auth] ${flow} email failed`,
		JSON.stringify({ flow }),
	)
}

export const auth = betterAuth({
  baseURL: serverEnv.BETTER_AUTH_URL,
  secret: serverEnv.BETTER_AUTH_SECRET,
  trustedOrigins: [
    ...(process.env.NODE_ENV === "development"
      ? ["http://localhost:3000", "http://localhost:3001"]
      : []),
    ...serverEnv.ALLOWED_ORIGINS,
  ],

  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    // Better Auth hands this promise to advanced.backgroundTasks.handler,
    // keeping the response non-blocking while the host retains delivery.
    // Do not surface failures — forgot-password keeps its anti-enumeration UX.
    sendResetPassword: ({ user, url }) =>
      sendAuthEmail({
        to: user.email,
        subject: "Reset your password",
        react: templates.ResetPassword({ url, userEmail: user.email }),
        tags: [{ name: "flow", value: "reset-password" }],
      }).then((result) => {
        if (!result.ok) logEmailFailure("reset-password")
      })
  },

  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    // Keep signup responses non-blocking and let the host retain delivery.
    sendVerificationEmail: ({ user, url }) =>
      sendAuthEmail({
        to: user.email,
        subject: "Verify your email",
        react: templates.VerifyEmail({ url, userEmail: user.email }),
        tags: [{ name: "flow", value: "verify-email" }],
      }).then((result) => {
        if (!result.ok) logEmailFailure("verify-email")
      })
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 1 day
  },

  advanced: {
    backgroundTasks: { handler: runAuthBackgroundTask },
    useSecureCookies: process.env.NODE_ENV === "production",
  },

  experimental: {
    joins: true,
  },

  plugins: [nextCookies()],
})

// Type exports for consumers
export type AuthInstance = typeof auth
export type { Session, User } from "better-auth"
export { configureAuthBackgroundTasks } from "./background-tasks.js"
