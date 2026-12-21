import { base } from "./context.js"
import { authMiddleware } from "./middlewares/auth.js"

// User operations are scoped to the authenticated session. Profile writes go
// through Better Auth so its validation and persistence stay authoritative.
const protectedBase = base.use(authMiddleware)

export const current = protectedBase.handler(async ({ context }) => context.user)

export const userRouter = { current }
