# Chessillion

A daily chess knowledge game. Everyone gets the same seven questions, and the rarer your correct answer, the better the piece you earn for it, from a pawn (10 points) to a king (100). A perfect day is 700.

**Play it: https://ival37.github.io/Chessillion/**

Every question is typed into one answer box, including moves (`Nf3` or "knight to f3"). A wrong answer is marked wrong and can be retried until the 40 seconds run out; the first accepted answer counts. Whatever is still in the box when time runs out is sent as one last guess. Questions about a set-up position show a still picture of it. The **?** button explains chess notation.

## Quick start

Requires Node.js 22.15 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. No accounts, keys or database are needed: without credentials the app runs as a **local demo**.

## Three ways to run it

|  | GitHub Pages | Local demo | Hosted (Supabase) |
| --- | --- | --- | --- |
| Chosen when | Built with `npm run build:pages` | No Supabase variables are set | All three are set |
| Rules run | In the player's browser | On the server | On the server |
| Answers kept secret | **No** | Yes | Yes |
| Players | One per browser | A browser cookie | Anonymous Supabase users, upgradeable to an account |
| Storage | The browser's `localStorage` | `.chessillion/demo-v4.json` | PostgreSQL |
| Leaderboards | Only this browser's games | Only games on this computer | Real and global |

All three run the same rules from `lib/game/service.ts`. If only some of the variables are set, the app shows an error instead of quietly becoming a demo.

Delete `.chessillion/` to reset the demo. If the disk is read-only, the demo continues in memory.

## Environment variables

Copy `.env.example` to `.env.local`.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable (anon) key, used in the browser for sign-in only |
| `SUPABASE_SECRET_KEY` | Secret (service role) key, server only |
| `NEXT_PUBLIC_GOOGLE_AUTH` | `1` shows the Google button |
| `CHESSILLION_DEMO_FILE` | Demo save file, or `memory` |
| `LICHESS_TOKEN`, `STOCKFISH_PATH` | Content preparation only |

## Supabase setup

1. Create a project, then link it and apply the schema. The seed is optional; it publishes the first two weeks.

   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push --include-seed
   ```

2. Configure authentication. `supabase/config.toml` holds the settings: anonymous sign-ins, manual linking, rate limits and the code emails. Change `site_url` and `additional_redirect_urls` to your domain, then run `npx supabase config push`. In the dashboard, the equivalents are under **Authentication**.
3. For production email, add an SMTP provider. Supabase's built-in sender only allows a few messages an hour.
4. For Google sign-in, enable the provider in Supabase, add its callback URL in Google Cloud, and set `NEXT_PUBLIC_GOOGLE_AUTH=1`.
5. For more protection against automated guests, enable CAPTCHA in Supabase. The app would then need to pass a CAPTCHA token to `signInAnonymously` in `lib/supabase/browser.ts`.

To run Supabase locally, use Docker and `npx supabase start`, which applies the migration and seed.

### Accounts

- Starting a game creates an anonymous user in the browser, so Supabase's per-address limits see the real visitor.
- **Save your progress** adds an email or Google identity to that same user. The id does not change, so all results carry over and the one-game-per-day rule still holds.
- Signing in to a different, existing account switches players. Guest results are deliberately not merged, because merging would let someone play a day several times as a guest and keep the best run.

## GitHub Pages and CI

`.github/workflows/ci.yml` runs on every push to `main` and on every pull request: lint, formatting, types, unit and integration tests, browser tests against the server build, and browser tests against the Pages build. When all of them pass on `main`, the Pages build that was just tested goes live. In the repository settings, **Pages → Source** must be **GitHub Actions**.

Pages only serves files, so `lib/browser/backend.ts` takes the place of the API there. This has a price: anyone who looks can find the answers, and scores cannot be verified or shared between players. A hosted deployment has neither limit, as long as the repository is private too.

```bash
npm run build:pages   # writes out/
npm run serve:pages   # http://localhost:3312/Chessillion/
npm run test:pages
```

The site is built for the address `/Chessillion`. For another one, such as a custom domain, set `NEXT_PUBLIC_BASE_PATH` (empty for the root).

## Deploying to Vercel

1. Import the repository. The defaults for Next.js are correct.
2. Add the three Supabase variables for Production. Use a separate Supabase project for Preview.
3. Deploy, then play one game to confirm that a session is saved.

If a day has no published challenge, the first request publishes that day's scheduled questions from the repository. The game therefore never depends on a cron job, though publishing ahead is better.

## Daily challenges and content

The day changes at midnight in each player's own time zone. With a server, the browser sends its zone with every request and the server works out the date from its own clock, so changing a device's clock does nothing there. Changing its time zone can open a day at most as early as it begins somewhere in the world. Challenge #1 is `FIRST_CHALLENGE_DATE` in `lib/game/daily.ts`. The bank has 243 questions: 47 complete days and 8 questions in reserve. The first three days were played before questions needed ten answers. They run once, and the other 44 repeat.

**The primary design rule:** someone new to chess must be able to give at least one accepted answer to every question. The build refuses a question without an easy answer. [AGENTS.md](AGENTS.md) has the details.

```
data/authoring/   questions, aliases and best-known-first lists, written by hand
data/fixtures/    snapshots: players, ratings, glossary, opening names, move counts
        ↓  npm run content:build
data/questions/bank.json, data/challenges/rotation.json   (validated and frozen)
        ↓  npm run content:publish
Supabase          (immutable once published)
```

| Command | What it does |
| --- | --- |
| `npm run content:players` | Snapshots grandmasters and other players from Wikipedia and Wikidata |
| `npm run content:openings` | Snapshots the Lichess opening names |
| `npm run content:games` | Counts moves in a complete month of Lichess games |
| `npm run content:explorer` | Same, from the Opening Explorer (needs `LICHESS_TOKEN`) |
| `npm run content:build` | Builds and validates the bank. Add `-- --report` to review every tier |
| `npm run content:validate` | Checks the committed bank |
| `npm run content:preview -- --date 2027-01-05` | Prints a day with its answer key |
| `npm run content:publish -- --days 14` | Publishes ahead. Add `--dry-run` to look first |
| `npm run content:seed` | Regenerates `supabase/seed.sql` |
| `npm run art:title` | Redraws the title screen and the gate close up in `app/title` |
| `npm run art:climb` | Redraws the board, pieces and sky of the climb in `app/climb` |
| `npm run art:hall` | Redraws the hall where questions are asked, in `app/hall` |

**Adding questions.** Edit `data/authoring/` and run `content:build`. `rotation.ts` deals the questions into days by itself, so adding one can reshuffle every day that is not listed in its `PLAYED`. Before rebuilding, add the days that have begun, in any time zone, to `PLAYED`, because saved games look their questions up by day. If a day that has begun must change after all, add it to `REVISED` in `lib/repositories/local.ts`: games on its old questions are then set aside, and everyone can play the new ones. The build fails if a question has fewer than ten answers, a qualifying move has no rarity, a question has no easy answer, or a question appears twice. A short name that fits two people goes to the better-known one. Publishing changed content creates a new question version; published days keep the old one.

### How rarity is decided

| Share of answers | Piece | Points |
| --- | --- | --- |
| 30% or more | Pawn | 10 |
| 15% to 30% | Knight | 15 |
| 5% to 15% | Bishop | 30 |
| 1% to 5% | Rook | 60 |
| 0.1% to 1% | Queen | 85 |
| Under 0.1% | King | 100 |

Every question starts again from nothing. The day's score is the sum of the seven.

- **Measured (22 questions).** Shares come from 121,332 rated Lichess games played in January 2013. The whole month was counted, so a move that never appears really was never played. The share is of the games in which a qualifying move was played, matched by exact move order.
- **Curated (221 questions).** Editorial judgement. Answers are listed best known first and split into pieces by position. Players outside the hand-ordered list follow by how many Wikipedia editions cover them. How to play says so.

Thresholds live in `lib/scoring/config.ts` and are versioned. Each challenge records the version it was published with. Answers are counted anonymously in `aggregate_answer_statistics` for future use, and never affect a live challenge.

### The score distribution

The results page shows where a score landed among everyone who finished that day. Until 100 people have finished, there is too little data, so it draws a normal curve (mean 240, standard deviation 100) and labels it **Estimated**. After that it uses the real scores. Both numbers are in `lib/game/distribution.ts`.

Those two numbers are set by hand until there is player data. `npm run scores:estimate` has 60,000 simulated players each play a day from the rotation, with ratings that follow a random sample of 399 Chess.com rapid ratings (`data/fixtures/player-ratings.json`), but it puts the average far below what testers score. Which answers a player of a given rating would know is an assumption, set in `MODEL` in `scripts/estimate-scores.ts`.

## Tests

```bash
npm run typecheck
npm run lint
npm run test:unit
npm run test:integration
npx playwright install chromium   # once
npm run build && npm run test:e2e
```

The integration suite runs the same game tests against both storage adapters. For Supabase it applies the real migration to an embedded PostgreSQL (PGlite) and checks Row Level Security, immutability and idempotency. End-to-end tests use a production build and move a test clock instead of waiting; that clock only exists when `CHESSILLION_E2E=1` in demo mode.

## Architecture

Next.js App Router, React, TypeScript, Tailwind CSS, Motion, chess.js, Zod and Supabase, in one deployable app.

```
app/                   pages and API routes
components/            game, progression (isometric board), leaderboard, layout
lib/game/              rules: service, state machine, daily schedule, statistics, sharing
lib/questions/         judging answers, validating content, scheduling
lib/validation/        text normalisation and matching
lib/chess/             legality and conditions
lib/scoring/           tiers and points
lib/repositories/      storage interface with local and Supabase adapters
lib/server/            configuration, identity, rate limits, route wrapper
lib/browser/           takes the place of the API on GitHub Pages
supabase/migrations/   schema, atomic functions, Row Level Security
```

- The server decides deadlines, correctness, rarity and points. The client only animates the outcome.
- Opening a question fixes its deadline. Refreshing returns the same one. Answers get 1.5 seconds of grace for network delay.
- Settling a question is one transaction that locks the session, so retries, double clicks and extra tabs score once.
- Browsers can never read answer catalogs, and cannot write to any game table.

None of this holds on GitHub Pages, where there is no server.

## Known limitations

- The Supabase schema and adapter are tested on embedded PostgreSQL. Sign-in emails, Google and a live Supabase project have to be checked after you configure yours.
- Guests can clear their browser and play again. Any game without mandatory accounts has this limit; rate limits only slow it down.
- The reference games are from 2013 and include all ratings, so frequencies reflect that period.
- Curated catalogs can miss valid answers. Players can report them from the results page; reports are stored in `answer_reports` for review.
- After 47 days the questions repeat, from day four on, until more are added.
- Player facts are a snapshot from late December 2026. Champions, ratings and new grandmasters need a refresh now and then. `peak-ratings.json` and `glossary.json` were extracted once and have no import script.
- Display names are checked for format, not for offensive words.

## Roadmap

Multiplayer is designed but not built. See [MULTIPLAYER.md](MULTIPLAYER.md).

## Credits and licences

| Source | Used for | Licence |
| --- | --- | --- |
| [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) | Opening names | CC0 1.0 |
| [Lichess open database](https://database.lichess.org) | Move frequencies | CC0 1.0 |
| [chess.js](https://github.com/jhlywa/chess.js) | Rules of chess | BSD-2-Clause |
| Jersey 15, Libre Caslon, Hanken Grotesk (via Fontsource) | Typefaces, self-hosted | OFL 1.1 |
| Wikipedia: [grandmasters](https://en.wikipedia.org/wiki/List_of_chess_grandmasters), [peak ratings](https://en.wikipedia.org/wiki/List_of_chess_players_by_peak_FIDE_rating), [glossary](https://en.wikipedia.org/wiki/Glossary_of_chess) | Player facts and chess terms | CC BY-SA 4.0 |
| [Wikidata](https://www.wikidata.org) | Player facts | CC0 1.0 |

The title scene, the pixel lettering, the isometric board, its pieces and all sounds are original to this project. Sounds are synthesised in the browser. Chessillion is not affiliated with Lichess or with Krillion, which inspired the idea of rewarding rare answers.
