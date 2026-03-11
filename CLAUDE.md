# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
yarn dev              # Start dev server (Next.js with Turbopack)
yarn build            # Validate i18n + generate Prisma client + next build
yarn lint             # Validate i18n + eslint
yarn i18n:validate    # Validate translation key parity between en.json and es.json

yarn prisma:generate  # Generate Prisma client
yarn prisma:migrate:dev  # Run dev migrations
yarn prisma:studio    # Open Prisma visual editor
```

There is no test suite configured.

## Architecture Overview

This is a **Next.js App Router** word game platform with three game types: **Crossword**, **Mini Crossword**, and **Trivia**. Each supports a **daily** and **themed** mode.

**Tech Stack:**
- **Framework:** Next.js 16 with React 19, React Compiler enabled
- **Backend:** ORPC (typed RPC layer) over Next.js API routes
- **Database:** PostgreSQL via Prisma ORM
- **Auth:** Clerk (`@clerk/nextjs`)
- **State:** Jotai atoms (`src/store/atoms/`) + TanStack React Query for server data
- **i18n:** next-intl with `en` and `es` locales (`src/messages/`)
- **Styling:** SCSS modules per component
- **Caching:** Upstash Redis

## Key Structural Patterns

### Routing
All pages are under `src/app/[locale]/` for locale-based routing. The locale is either `en` or `es`.

### Data Flow
1. **Frontend** calls ORPC via hooks in `src/hooks/GameQueries/` (one file per game type)
2. **ORPC router** (`src/server/orpc/`) validates auth, applies rate limiting, delegates to logic
3. **Logic layer** (`src/server/logic/`) handles game rules, generation, scoring
4. **Persistence** (`src/server/persistence/`) wraps `src/server/dataRepository/` which uses Prisma
5. **Events** are buffered locally and flushed to the server on game completion

### Game State (Jotai)
Each game variant has a scoped atom (e.g., `triviaAtom.ts`, `crosswordAtom.ts`). Mode providers (`CrosswordModeProvider`, `TriviaModeProvider`) scope atoms per game mode so daily and themed games don't share state.

### Component Structure
```
Game Page
└── Game Component (Crossword / Trivia)
    ├── GameHeader
    ├── Main game UI
    ├── PowerUpButton
    └── EndGameModal
```
Page-level components live in `src/components/pages/`. Game-specific components are in their own subdirectory (e.g., `src/components/Crossword/`). Base UI primitives are in `src/components/base/`.

### i18n
All user-facing strings must exist in both `src/messages/en.json` and `src/messages/es.json` with identical key structure. The `i18n:validate` script enforces this and runs on every `build` and `lint`. Adding a key to one locale without the other will break CI.

### Error Handling
Server logic wraps errors with `withDomainErrorMapping`. ORPC handlers check `isUnauthorized`, `isConflict`, `isRateLimit` helpers. Client-side errors surface as toasts via `@base-ui/react`.

## Database Models (Prisma)

Key models: `User`, `DailyGame`, `GameSession`, `GameEvent`, `UserStats`

Game types: `TRIVIA`, `CROSSWORD`, `MINI_CROSSWORD`
Game modes: `DAILY`, `THEMED`
Session statuses: `ACTIVE`, `FINISHED`, `GAVE_UP`

## Path Alias

`@/*` maps to `src/*`.

## Crossword Generation

Daily crossword generation entry points:
- `src/server/logic/crossword/generator/generateDailyClassicCrossword.ts` — wrapper for classic variant
- `src/server/logic/crossword/generator/generateDailyMiniCrossword.ts` — wrapper for mini variant

Both are thin wrappers over `generateDailyCrosswordInternal` that pass `variant: "classic"` or `variant: "mini"`. All core logic lives in `generateDailyCrosswordInternal.ts`.
