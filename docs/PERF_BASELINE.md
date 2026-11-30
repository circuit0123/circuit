# Performance baseline (2026-11-30, branch `redesign-v5`, after Phase 13)

Measured on a laptop, nothing deployed, no app code changed. Numbers are a baseline to compare against, not a verdict. The API ran on Django's dev server (`runserver`), so API load numbers are pessimistic.

## 1. JavaScript every screen must load (`next build`, `route-bundle-stats.json`, gzipped)

| Route | First-load JS (raw) | First-load JS (gzip) |
|---|---|---|
| `/` , `/discover`, `/inbox`, `/profile`, `/discover/jobs/[id]` | 1267 KB | **373 KB** |
| `/circuits` | 1268 KB | 373 KB |
| `/settings` | 1276 KB | 376 KB |
| `/join` (before sign-in) | 1085 KB | 321 KB |

- Building with `NEXT_PUBLIC_UI_V2=on` and `off` gives byte-identical sizes. The flag is checked at run time, so **the old UI and v5 both ship in every build.** Phase 14 should shrink this.
- Home, Discover, Inbox and the job page share one identical bundle (the tab pager loads every tab).
- MapLibre (1 MB raw, 293 KB gz) is already lazy: no route loads it up front. Good.
- The shared chunks hold: react-dom (about 80 KB gz), Supabase + Sentry + API client (97 KB gz), `motion`, lucide-react and geist (73 KB gz), app code.
- Target for cheap Android phones on 4G: 150–200 KB gz.

Commands: `NEXT_PUBLIC_UI_V2=<on|off> NEXT_PUBLIC_MOCK=1 ... pnpm exec next build`, then gzip each chunk listed per route.

## 2. Page load on a phone-like setup (production build, mock mode)

390px viewport, Fast 4G (1.6 Mbit/s down, 150 ms latency), 4x CPU slowdown. Median of 3 runs each, cold cache.

| Screen | FCP | LCP | CLS | Transferred | Requests | JS files |
|---|---|---|---|---|---|---|
| Home | 4068 ms | 4372 ms | 0.047 | 646 KB | 38 | 19 |
| Discover | 4064 ms | 4344 ms | 0.068 | 644 KB | 49 | 19 |
| Inbox | 4060 ms | 4280 ms | 0.000 | 644 KB | 39 | 18 |
| Profile | 4068 ms | 4268 ms | 0.000 | 645 KB | 43 | 20 |
| Intros | 4068 ms | 4340 ms | 0.000 | 645 KB | 40 | 19 |

- Every screen paints at about 4.1 s, the same time, because they wait for the same JS. Good targets: FCP under 2 s, LCP under 2.5 s.
- CLS on Home (0.047) and Discover (0.068) is under the 0.1 limit but not zero: something jumps when data arrives.
- Mock mode answers in the browser, so real API latency would add to these.

## 3. API under load (`make load-test URL=http://localhost:8000 USERS=50 SECONDS=30`)

300-member demo seed, local Postgres, dev server. 0% errors and no 429s. All endpoints met their PRODUCTION.md §9 target except one:

| Endpoint | p50 | p95 | Target | Result |
|---|---|---|---|---|
| `GET /api/startups/map` | 110 ms | **1364 ms** | 800 | FAIL |
| `GET /api/jobs` | 118 ms | 412 ms | 800 | pass |
| `GET /api/livewire` | 115 ms | 404 ms | 800 | pass |
| `GET /api/pulse` | 92 ms | 364 ms | 800 | pass |
| `GET /api/search` | 93 ms | 355 ms | 800 | pass |
| `GET /api/matches` | 64 ms | 230 ms | 300 | pass |

The map p95 is probably queueing on the single-threaded dev server (a single map request takes 20 ms, section 4). Re-run against gunicorn (`make run-prod-local`) before treating it as real.

## 4. Queries per request (one member, warm, Django test client on `circuit_dev`)

| Endpoint | Queries | SQL ms | Total ms |
|---|---|---|---|
| `/api/livewire` | **22** | 2 | 17 |
| `/api/pulse` | **18** | 1 | 16 |
| `/api/matches` | 11 | 6 | 13 |
| `/api/search?q=ai` | 10 | 4 | 92 |
| `/api/conversations` | 8 | 2 | 9 |
| `/api/conversations/unread-count` | **8** | 0 | 6 |
| `/api/jobs` | 6 | 3 | 12 |
| `/api/me` | 5 | 0 | 3 |
| `/api/startups/map` | 4 | 2 | 20 |
| `/api/startups/nearby` | 4 | 1 | 9 |
| `/api/drop/today` | 3 | 0 | 2 |
| `/api/config` | 1 | 0 | 2 |

- Single requests are fast (2–20 ms; search 92 ms once). The API is not the bottleneck today.
- `unread-count` runs 8 queries for a number, and the app polls it every 60 s on every screen (`apps/app/src/data/inbox.ts`). Livewire and Pulse run 18–22 queries each: likely repeated lookups per card.
- `EXPLAIN ANALYZE` on the map bounding-box query shows a Seq Scan, 0.22 ms. With about 150 startups the planner is right to skip the GIST index. Re-check with 5,000+ startups.

## 5. Images

- Build-log images are resized on upload (`backend/apps/social/media.py`, `srcSmall`).
- Profile photos have no resize step in `backend/apps/accounts`, so a phone photo can be served at full size into a 32–80px avatar. Not measured on real uploads (local storage is mocked).
- 16 raw `<img>` tags, 6 `next/image` uses and only 3 `loading`/`decoding` hints. Brandfetch logos go straight into `<img>` by design.

## Ranked fixes

| # | Fix | Gain | Effort | When |
|---|---|---|---|---|
| 1 | Delete the old UI and the flag check (Phase 14) so only v5 ships | Large: likely 80–150 KB gz | Already planned | Phase 14 |
| 2 | Split the tab pager so each tab loads its own code; lazy-load `motion` features and the Sentry/Supabase init after first paint | Large: aim at 150–200 KB gz, FCP toward 2 s | Medium | After Phase 14 (so we measure the real remainder) |
| 3 | Resize profile photos on upload (two sizes, like build-log images) | Medium on real data | Small | Any time |
| 4 | Cut `unread-count` and Livewire/Pulse queries (`select_related`/`prefetch_related`, one query for the count) and add query-count tests | Medium at scale, small today | Small | Any time |
| 5 | Re-run the load test on gunicorn and with 5,000+ startups; fix the map query only if it still fails | Unknown until re-measured | Small | Before launch |

Do 1 first; measuring again afterwards tells us whether 2 is still needed.
