# Product app

This authenticated Next.js app runs at [http://localhost:3000](http://localhost:3000)
when started from the monorepo with `pnpm dev`.

For project setup, PostgreSQL, email verification, and the public CLI
initialization path, follow the root [README](../../README.md).

The first account workflow uses Better Auth and PostgreSQL. Email/password
accounts must verify their email before opening protected pages. In local
development, the console mail transport prints the verification and password
reset links in the app terminal. Production mail delivery requires a configured
Resend sender and API key.
