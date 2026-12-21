import { afterEach, describe, expect, it, vi } from "vitest"
import {
  configureAuthBackgroundTasks,
  runAuthBackgroundTask,
} from "../src/background-tasks.js"

describe("auth background task adapter", () => {
  let restore: (() => void) | undefined

  afterEach(() => {
    restore?.()
    restore = undefined
    vi.restoreAllMocks()
  })

  it("hands pending work to the runtime so it can retain it past the response", async () => {
    const retained: Promise<unknown>[] = []
    restore = configureAuthBackgroundTasks((task) => retained.push(task))

    let finishTask!: () => void
    const task = new Promise<void>((resolve) => {
      finishTask = resolve
    })
    let finished = false
    void task.then(() => {
      finished = true
    })

    runAuthBackgroundTask(task)
    await Promise.resolve()

    expect(retained).toEqual([task])
    expect(finished).toBe(false)

    finishTask()
    await retained[0]
    expect(finished).toBe(true)
  })

  it("isolates task failures and still registers later work", async () => {
    const retained: Promise<unknown>[] = []
    restore = configureAuthBackgroundTasks((task) => retained.push(task))

    let failTask!: (error: Error) => void
    const failing = new Promise<void>((_resolve, reject) => {
      failTask = reject
    })
    const succeeding = Promise.resolve("sent")

    expect(() => runAuthBackgroundTask(failing)).not.toThrow()
    expect(() => runAuthBackgroundTask(succeeding)).not.toThrow()
    expect(retained).toEqual([failing, succeeding])

    failTask(new Error("private provider detail"))
    const results = await Promise.allSettled(retained)
    expect(results.map((result) => result.status)).toEqual([
      "rejected",
      "fulfilled",
    ])
  })

  it("contains adapter failures without logging provider details", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
    restore = configureAuthBackgroundTasks(() => {
      throw new Error("private provider detail")
    })

    expect(() => runAuthBackgroundTask(Promise.resolve())).not.toThrow()
    await Promise.resolve()

    expect(errorSpy).toHaveBeenCalledWith(
      "[auth] failed to register a background email task",
    )
    expect(JSON.stringify(errorSpy.mock.calls)).not.toContain(
      "private provider detail",
    )
  })
})
