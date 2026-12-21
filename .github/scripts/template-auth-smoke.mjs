import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { createORPCClient } from "@orpc/client"
import { RPCLink } from "@orpc/client/fetch"

const baseURL = "http://localhost:3000"
const logPath = process.env.SAAS_APP_LOG
assert.ok(logPath, "SAAS_APP_LOG must point to the app server log")

async function waitFor(predicate, message) {
  const deadline = Date.now() + 60_000
  while (Date.now() < deadline) {
    const result = await predicate()
    if (result) return result
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error(message)
}

async function waitForEmailLink(subject) {
  return waitFor(async () => {
    const log = await readFile(logPath, "utf8").catch(() => "")
    const marker = `[mailer] │ subject:   ${subject}`
    const start = log.lastIndexOf(marker)
    if (start < 0) return null
    const section = log.slice(start)
    const match = section.match(/\[mailer\] │ link:\s+(https?:\/\/[^\s]+)/)
    return match?.[1] ?? null
  }, `Timed out waiting for the local ${subject} email`)
}

async function post(path, body, cookie) {
  const headers = {
    "content-type": "application/json",
    origin: baseURL,
  }
  if (cookie) headers.cookie = cookie
  const response = await fetch(`${baseURL}/api/auth/${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    redirect: "manual",
  })
  assert.ok(response.ok, `${path} returned HTTP ${response.status}`)
  return response
}

async function profileClient(cookie) {
  const link = new RPCLink({
    url: `${baseURL}/api/rpc`,
    headers: cookie ? { cookie } : {},
  })
  return createORPCClient(link)
}

let startupDetail = "The app did not accept a connection"
try {
  await waitFor(async () => {
    const response = await fetch(`${baseURL}/login`).catch((error) => {
      startupDetail = error.message
      return null
    })
    if (!response) return false
    startupDetail = `GET /login returned HTTP ${response.status}`
    return response.ok
  }, "The generated product app did not start")
} catch (error) {
  const log = await readFile(logPath, "utf8").catch(() => "No app log was written")
  throw new Error(`${error.message}: ${startupDetail}\n${log.slice(-12_000)}`)
}

const unique = `${Date.now()}-${process.pid}`
const email = `starter-smoke-${unique}@example.test`
const initialPassword = "Smoke-password-2026!"
const updatedPassword = "Smoke-password-reset-2026!"

const signUp = await post("sign-up/email", {
  name: "Starter Smoke",
  email,
  password: initialPassword,
  callbackURL: `${baseURL}/home`,
})
assert.ok(signUp.status < 300, "Sign-up should create the test account")

const verificationLink = await waitForEmailLink("Verify your email")
const verification = await fetch(verificationLink, { redirect: "manual" })
assert.ok(
  verification.status >= 200 && verification.status < 400,
  `Email verification returned HTTP ${verification.status}`,
)

const login = await post("sign-in/email", {
  email,
  password: initialPassword,
})
const cookie = login.headers
  .getSetCookie()
  .map((value) => value.split(";", 1)[0])
  .filter(Boolean)
  .join("; ")
assert.ok(cookie, "Login should set an authenticated session cookie")

const authenticatedClient = await profileClient(cookie)
const originalProfile = await authenticatedClient.user.current()
assert.equal(originalProfile.email, email)
assert.equal(originalProfile.name, "Starter Smoke")

await post("update-user", { name: "Starter Smoke Persisted" }, cookie)
const updatedProfile = await authenticatedClient.user.current()
assert.equal(updatedProfile.id, originalProfile.id)
assert.equal(updatedProfile.name, "Starter Smoke Persisted")

const anonymousClient = await profileClient("")
await assert.rejects(anonymousClient.user.current(), (error) => {
  return error && typeof error === "object" && "code" in error && error.code === "UNAUTHORIZED"
})

await post("request-password-reset", {
  email,
  redirectTo: `${baseURL}/reset-password`,
})
const resetLink = await waitForEmailLink("Reset your password")
const resetURL = new URL(resetLink)
const resetToken =
  resetURL.searchParams.get("token") ??
  new URLSearchParams(resetURL.hash.slice(1)).get("token") ??
  resetURL.pathname.match(/\/reset-password\/([^/]+)$/)?.[1]
assert.ok(
  resetToken,
  `Password-reset email URL has no token (path: ${resetURL.pathname}; query keys: ${[...resetURL.searchParams.keys()].join(",")})`,
)
await post("reset-password", {
  newPassword: updatedPassword,
  token: resetToken,
})

const resetLogin = await post("sign-in/email", {
  email,
  password: updatedPassword,
})
assert.ok(
  resetLogin.headers.getSetCookie().length > 0,
  "Login should succeed with the reset password",
)

console.log(
  "Generated app smoke passed: start, sign-up, local email verification, login, profile persistence, anonymous rejection, and password reset.",
)
