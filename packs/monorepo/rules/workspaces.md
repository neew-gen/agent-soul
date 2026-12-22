---
description: "Monorepo layout: packages, build, checks, Docker, deploy"
paths:
  - "package.json"
  - "packages/*/package.json"
  - "**/tsconfig*.json"
  - "**/Dockerfile*"
  - ".github/workflows/**"
---

# Monorepo

- One direction: apps depend on the shared package, it never depends on them. No imports between apps.
- Import only by the package name and through its `index`, no `../../common/src` in code.
- The package that uses a dependency declares it. It happened to be in the root `node_modules` → declare it anyway.
  Cannot install now → name the package in the report.
- One lock file, in the root. Install from the root: `npm install <name> -w <package>`.
- Versions of common tools (TypeScript, linter) are the same in all packages.

## Build

- Order: the shared package → the rest. The same in CI and Docker.
- Development: the frontend reads the shared package's sources through an alias in the bundler **and** in `tsconfig`, otherwise the editor and
  the build see different things. The backend reads the built `dist`, so the shared package builds in watch mode next to it.
- "I changed it and nothing happened" → first check that the change reached `dist` and the watch is alive, then look for a bug in the code.
- Docker: first all needed `package.json` files and the lock file, install, then the sources. This keeps the dependency layer cached.
  The build context is the root.

## Checks

- Changed the shared package → types and tests of everyone who depends on it. Changed one app → only that app.
- One feature across packages is one commit or PR: contract, backend and frontend do not drift apart.
- Two branches in parallel → two worktrees, each with its own ports, database and stack name, taken from that folder's env file.
  Claim nothing about another folder's database and migrations without checking.
