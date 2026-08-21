# No Safe Harbor Battle Lab

A lightweight, local-first workbench for rapidly authoring and paper-prototyping deterministic deckbuilder encounters. It is deliberately one encounter at a time: no campaign, map, rewards, accounts, or production-game machinery.

## Quick start

Requires Node.js 20.19+ (Node 22 LTS recommended).

```bash
npm install
npm run db:setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). With no Turso environment variables, the SQLite database lives at `data/battle-lab.db`. Normal startup and `db:seed` never overwrite existing records; seed uses insert-if-missing behavior.

For a production-mode local run:

```bash
npm run build
npm start
```

## Product surfaces

- **Setup:** choose a ship, edit current/maximum HP, compose a deck with quantity steppers, select crew/relics/consumables/enemies, override energy and hand size, and control the seed.
- **Battle:** play one full encounter, inspect all piles and intents, use consumables, restart with the same or a new seed, copy serialized state, and read a chronological event log.
- **Content Studio:** create, edit, clone, archive, or delete definitions. Every supported field has a form control, including ordered effects, triggers, conditions, decks, resources, enemy action loops, and phases. The complete JSON definition remains visible as a live read-only reference. Every save is Zod-validated with field-level issue paths.
- **Experiments:** save immutable snapshots, run or load an old snapshot, duplicate it against latest definitions, export/import JSON, and browse playtest outcomes and notes.

## Architecture

The project deliberately separates three concerns.

### Pure battle engine

`lib/engine.ts` contains serializable, deterministic TypeScript state transitions. It has no React, database, DOM, timers, or animation dependencies. `initializeBattle`, `playCard`, `endTurn`, `useConsumable`, and the developer state transitions return new state rather than mutating the caller. Seeded xorshift32 shuffle makes the same snapshot and seed reproduce the same opening order and enemy loops.

### Content and persistence

The same libSQL connection layer supports a local SQLite file during development and a durable Turso database in Railway. Drizzle tables are in `db/schema.ts`, the checked-in migration is in `drizzle/`, and definitions store flexible validated JSON. Zod schemas in `lib/validation.ts` protect all API/import/database boundaries. Multi-definition seed/reset operations use transactions in both modes.

Saved configurations embed complete copies of the player, every deck card, crew, relic, consumable, enemy, rules, and seed. Stable source IDs are retained separately. Editing live content can therefore never rewrite an old experiment. “Duplicate latest” uses those source IDs to build a new editable setup against current definitions.

### User interface

The Next.js App Router renders the shell and local data; `components/lab-app.tsx` handles transient browser battle state. Route handlers under `app/api/` persist definitions, immutable configurations, and playtests. CSS is intentionally plain and centralized for fast visual iteration.

## Battle rules

- Player block expires at the beginning of the next player turn. Enemy block expires immediately before that enemy acts.
- Strength persists for the battle. Positive Strength adds flat damage to each player damage effect.
- Weak reduces outgoing attack damage to 75%, rounded down. Vulnerable increases incoming damage to 150%, rounded down.
- Weak and Vulnerable each lose one stack at that character's turn end.
- Card effects resolve strictly in array order.
- Played cards go to discard unless `exhaust` is true. Unplayable cards remain in hand until end-turn discard.
- When draw is empty, discard is deterministically reshuffled before the next draw.
- Enemy phase changes use the first matching ascending HP threshold and replace the normal action loop.

## Supported data registry

Card/effect definitions support:

| Effect | Important fields |
| --- | --- |
| `damage` | `amount`, optional `target`, `resourceMultiplier`, `consumeResource` |
| `block` | `amount`, optional `target` |
| `draw` | `amount` |
| `energy` | `amount` |
| `heal` / `loseHp` | `amount`, optional `target` |
| `applyStatus` | `status`, `amount`, `target` |
| `addStatusCard` | `cardId`, `amount`, optional `destination` |
| `resource` | `resource`, `amount`, optional `mode` (`add` or `set`) |
| `conditional` | typed `condition`, ordered `then`, optional `else` |

Conditions currently include `resourceAtLeast`, `targetHpBelow`, and `cardHasTag`. Statuses are `strength`, `weak`, and `vulnerable`.

Crew, relics, and optional ship passives use the triggers `battleStart`, `turnStart`, `cardPlayed`, `enemyDefeated`, `endTurn`, and `battleWon`. Crew may additionally declare tag-based damage/block modifiers. Enemies support `attack`, `block`, `attackBlock`, `applyStatus`, and `addStatusCard`, plus HP-threshold phases.

## Adding a new effect type

1. Add its discriminated TypeScript shape to `Effect` in `lib/types.ts`.
2. Add the matching Zod branch to `effectSchema` in `lib/validation.ts`. This protects content saves and imports.
3. Add the transition behavior to `applyEffects` in `lib/engine.ts`. Keep it pure and add a descriptive log entry.
4. Add focused happy-path and boundary tests in `tests/engine.test.ts`.
5. Add a seeded or Studio-authored definition demonstrating the effect if designers need a concrete example.

This registry is intentionally constrained; do not add an unrestricted scripting language.

## Database commands

```bash
npm run db:generate   # generate Drizzle SQL after schema changes
npm run db:setup      # migrate and seed the configured database
npm run db:migrate    # apply checked-in migration, preserving data
npm run db:seed       # add any missing seed definitions
```

Destructive reset is guarded and refuses to run without the exact confirmation flag:

```bash
npm run db:reset -- --confirm-destroy-local-data
```

That command permanently deletes all definitions, configurations, and playtests in whichever database is configured, then restores seed content. Back up the local file or Turso database first if needed.

Set `DATABASE_URL` to an alternate local file URL to isolate a database, for example `DATABASE_URL=file:data/scratch.db npm run db:migrate`. `TURSO_DATABASE_URL` takes precedence when present.

## Turso and Railway

Copy `.env.example` to `.env.local`, then add the URL and token from a Turso database:

```bash
TURSO_DATABASE_URL=libsql://your-database-your-org.turso.io
TURSO_AUTH_TOKEN=your-database-token
```

Both values are required together. Do not commit `.env.local`; it is ignored by Git. Once configured, initialize the remote database from this project:

```bash
npm run db:setup
```

The output will identify the target as `Turso`. The command is safe to rerun: migrations use `IF NOT EXISTS` and seed records use conflict-ignore behavior.

Production is packaged as a standalone Next.js Docker image and deployed to Railway by `.github/workflows/deploy.yml`. Pull requests run lint, unit tests, and a production build. A push to `main`, or a manual run of the workflow, repeats those checks and deploys only after they pass. Railway runs the checked-in migration and idempotent seed step before switching traffic to the new release.

### One-time Railway and GitHub setup

1. In Railway, create a project and add an empty service. You do not need to connect the service directly to GitHub because GitHub Actions uploads each release.
2. In the service's **Variables** tab, add `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, and the authentication variables documented below. Keep these runtime credentials in Railway; the GitHub workflow does not need them.
3. In the service's **Networking** settings, generate a public Railway domain.
4. In the Railway project's **Settings → Tokens**, create a project token scoped to the production environment.
5. In GitHub, open **Settings → Environments**, create an environment named `production`, and add:
   - secret `RAILWAY_TOKEN`: the project token from the previous step;
   - variable `RAILWAY_SERVICE`: the exact Railway service name or service ID.
6. Push to `main` or run **Actions → Verify and deploy → Run workflow**. The first release may take a few minutes while Railway builds the image.

If the Railway service is also connected directly to the GitHub repository, disable its Railway autodeploy setting so a push does not create two deployments. Once the Railway URL is working, the old Vercel project can be disconnected or removed; the existing Turso data remains unchanged.

For routine work, another developer only needs GitHub write access: pull requests run verification, and merging to `main` deploys automatically. Give them Railway project access as well if they need to change runtime variables, inspect platform logs, or perform rollbacks. Protect `main` with required pull requests if production deployments should always be reviewed.

### Production authentication

The hosted application uses GitHub OAuth and only authorizes the immutable GitHub account IDs configured in `ALLOWED_GITHUB_IDS`. Browser requests redirect to GitHub sign-in, while unauthenticated API requests return `401`. API handlers verify authorization independently of the routing proxy, and `/api/health` remains public for Railway health checks.

Create a GitHub OAuth App with these settings:

```text
Homepage URL:
https://no-safe-harbor-battle-lab-production.up.railway.app

Authorization callback URL:
https://no-safe-harbor-battle-lab-production.up.railway.app/api/auth/callback/github
```

Add these variables to the Railway service:

```bash
GITHUB_ID=<OAuth app client ID>
GITHUB_SECRET=<OAuth app client secret>
NEXTAUTH_URL=https://no-safe-harbor-battle-lab-production.up.railway.app
NEXTAUTH_SECRET=<output of: openssl rand -base64 32>
ALLOWED_GITHUB_IDS=98423951,57928802
```

Do not put the OAuth client secret or `NEXTAUTH_SECRET` in GitHub Actions. They are runtime-only Railway variables. Removing an ID from `ALLOWED_GITHUB_IDS` revokes that account on its next request, even if it still has an unexpired session cookie.

For local OAuth testing, create a second GitHub OAuth App whose homepage is `http://localhost:3000` and callback is `http://localhost:3000/api/auth/callback/github`, then copy `.env.example` to `.env.local` and fill in its credentials. GitHub OAuth Apps support only one callback URL.

## Tests

```bash
npm test             # 15 focused engine, persistence, and authorization tests
npm run test:e2e     # Playwright happy path on an isolated data/e2e.db
npm run build        # production compile and type check
```

The unit suite covers seeded shuffle, draw/discard reshuffle, energy validation, damage/block, statuses, ordered effects, triggers, enemy intent loops, consumables, victory/defeat, configuration round trips, immutable snapshots after live edits, and import rejection without writes.

The browser test clones a card, adds it to a configuration, starts and completes an encounter, saves notes/rating, and reloads the saved configuration. Install its local browser once if needed with `npx playwright install chromium`.
