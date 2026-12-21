"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import type { User } from "better-auth"
import { orpc } from "@/lib/orpc"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null)
  const [isPending, setIsPending] = useState(true)

  useEffect(() => {
    let active = true
    void orpc.user
      .current()
      .then((currentUser) => {
        if (active) setUser(currentUser)
      })
      .catch(() => {
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setIsPending(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">Home</h1>
        <p className="text-muted-foreground">Your account and workspace entry point.</p>
      </header>
      <Card>
        <CardHeader>
          <CardTitle>
            {isPending
              ? "Loading your account…"
              : `Welcome${user?.name ? `, ${user.name}` : ""}`}
          </CardTitle>
          <CardDescription>
            Account details are loaded from your authenticated profile.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {user ? (
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Name</dt>
                <dd className="font-medium">{user.name}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Email</dt>
                <dd className="font-medium">{user.email}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Email verification</dt>
                <dd className="font-medium">
                  {user.emailVerified ? "Verified" : "Pending"}
                </dd>
              </div>
            </dl>
          ) : !isPending ? (
            <p className="text-sm text-muted-foreground">
              Your session could not be loaded. Sign in again to continue.
            </p>
          ) : null}
          <div>
            <Button asChild variant="outline">
              <Link href="/settings/profile">Manage profile</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
