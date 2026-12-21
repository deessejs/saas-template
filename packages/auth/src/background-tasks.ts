export type AuthBackgroundTaskHandler = (task: Promise<unknown>) => void

let handler: AuthBackgroundTaskHandler | undefined

/** Install the hosting runtime's request-lifecycle adapter. */
export function configureAuthBackgroundTasks(
  nextHandler: AuthBackgroundTaskHandler,
): () => void {
  handler = nextHandler
  return () => {
    if (handler === nextHandler) handler = undefined
  }
}

/**
 * Hand Better Auth's non-blocking task to the active runtime when available.
 * The fallback preserves non-Next consumers and tests; production adapters
 * should install a handler such as Next.js `after()` before serving requests.
 */
export function runAuthBackgroundTask(task: Promise<unknown>): void {
  try {
    if (handler) {
      handler(task)
    } else {
      void task.catch(() => {})
    }
  } catch {
    // A broken lifecycle adapter must not change auth responses or expose
    // provider errors, email addresses, or credentials in logs.
    void task.catch(() => {})
    console.error("[auth] failed to register a background email task")
  }
}
