# Circuit — Launch plan (fresh build: Django + Next.js)

How to use this file:
- Each session prompt names the stage(s) to do. Do only those; read CLAUDE.md,
  PRODUCTION.md and those stages.
- Each stage ends with: tests pass, commit on the stage branch, tick boxes here, update
  PROGRESS.md, explain in plain language, stop.
- [YOU] items need the human (accounts, money, approvals). Never fake them; ask.
- Scope is frozen to CLAUDE.md features F1–F22. New ideas go to BACKLOG.md.
- Features beyond the core ship behind feature flags (CLAUDE.md "Feature flags"); a
  stage is done when its code is merged and tested with its flag on AND off.

## Build order (backend first, then frontend)
Backend sessions, each on its own branch, merged via PR before the next:
- B0: Stage 1b (feature flags, `/api/config`, Makefile + COMMANDS.md). Short; do first.
- B1: Stage 3b (social API) → then wire ONLY the Home screen on the frontend branch for
  an hour to check the API shape fits DESIGN.md
- B2: Stage 4b backend (beta gate, waitlist endpoint, invite emails)
- B3: Stage 6 + 7 backend (settings, notification prefs, export/delete, email
  notifications, Realtime auth, consent versions, data requests, retention job,
  legal drafts in docs/legal/ for the lawyer)
- B3b: Stage 4d backend (promotions: campaigns, serving slots, caps, stats, admin)
- B3c: Stage 4e backend (Razorpay payments: packages, orders, signature check,
  webhooks, reconciliation, refunds)
- B3d: Stage 4f backend (investor mode: sectors, investor profiles, picks, founder
  opt-in, filtered feeds)
- B3e: Stage 4g backend (partner mode: org verification, cohorts, calls, events,
  announcements, partner home)
- B4: Stage 4c (ML pipeline) — can run in parallel on a second account
- B5: Stage 5 backend: deployment code for Google Cloud (image, deploy scripts, jobs, scheduler, probes, smoke test, runbook). Code only; production is deployed first in a separate session, staging and demo later
- B6: Stage 8 + 9 backend (monitoring, production env, backups + restore drill,
  backend CI, keyless deploys)
- B7: Stage 10 + 11 backend (API load test, cleanup, RUNBOOK.md) + FRONTEND_HANDOFF.md
  (per screen: hook name, returned shape, endpoints, errors, Realtime, rate limits) +
  contract tests with reusable JSON fixtures (also used by mock mode) + frozen
  openapi.json + per-source funnel query for signup_source
Frontend sessions afterwards: every "Frontend remaining" item recorded in PROGRESS.md,
built against FRONTEND_HANDOFF.md and DESIGN.md.

---

## Stage 0 — Accounts ready [YOU] (before any code)
- [ ] GitHub organisation with 2FA required; empty repo created; branch protection on main
- [ ] Supabase demo + staging projects: postgis and vector extensions on; Google + email OTP on
- [ ] Google OAuth client (Web): Supabase callback URLs as redirect URIs; app URLs + localhost:3000 as origins
- [ ] Upstash Redis: demo + staging databases
- [ ] Vercel: projects circuit-landing, circuit-app-demo, circuit-app-staging (repo connected)
- [ ] GCP project (staging) in asia-south1 with billing + budget alert; gcloud logged in on laptop
- [ ] Temporary staging deploy service-account key (Cloud Run Admin, Artifact Registry Writer, Secret Manager Secret Accessor, Service Account User) + short-lived Vercel token, added as secrets
- [ ] Resend test API key; LLM key (Gemini or Groq free tier for dev/demo/staging)
- [ ] All values in the password manager and local .env (never pasted into chat)

## Stage 1 — Backend foundation (Session A)
- [x] Monorepo layout per CLAUDE.md; uv project; pnpm workspace root
- [x] docker compose: Postgres 16 + PostGIS + pgvector (multi-arch Dockerfile), Redis
- [x] Django settings per ENV, validated at startup; .env.example complete
- [x] structlog JSON request logging with request_id; one error format; one pagination style
- [x] All models + migrations per CLAUDE.md data model; GIST, HNSW and FK indexes
- [x] Capability and trait lists; seed generator with the five demo stories; `manage.py reset_demo` (idempotent)
- [x] Django admin registered for all models (read-only where appropriate); TOTP 2FA required; disabled in demo
- [x] `/api/health` and `/api/health/deps`
- [x] core/cache (Redis + Postgres fallback), core/graph (recursive SQL + networkx), core/embeddings (fastembed + fake), core/llm (mockable)

## Stage 1b — Feature flags and commands (session B0, short)
- [x] core/flags.py with the seven flags from CLAUDE.md "Feature flags"; `FEATURES` env parsing; dependency validation at startup
- [x] feature_flags model + Django admin (audit-logged; blocks switching off promotions/payments while money is in flight); members.is_tester
- [x] `@require_flag` for routers; `flags.enabled()` for services and jobs; Redis cache with Postgres fallback
- [x] `GET /api/config` (public) with env, beta_mode, features; contract test
- [x] `manage.py flags` (list / set); on and off tests for every flag that already has code
- [x] Makefile with every target in COMMANDS.md (`make help` prints them); README points to COMMANDS.md
- [x] Existing features wrapped in their flags (pulse, daily_drop, circuits …) with on/off tests

## Stage 2 — Auth and security (Session A)
- [x] Ninja auth class: Supabase JWT via JWKS (signature, expiry, audience, pinned alg); Member lookup by auth_user_id; first-login member creation
- [x] DEMO_AUTH persona tokens in dev/demo; startup refusal in staging/production (tested)
- [x] Permission helpers: require_role, require_level, organisation scoping
- [x] Organisations: create (super admin), join by code or verified email domain, leave, remove
- [x] RLS deny-by-default on every table (migration); app DB role documented
- [x] Rate limits on extraction, intros, applications, reports, claims
- [x] CORS exact origins + staging preview regex; security headers; Django SECURE_* settings
- [x] Tests: expired/forged tokens, every role on every endpoint, IDOR on every ID, org scoping, no PII in logs

## Stage 3 — Core features API (Session A)
- [x] Members, startups, needs, offers; smart onboarding endpoint with LLM + manual fallback (F1)
- [ ] Onboarding state on the member (current step + saved answers) so the app resumes mid-flow (done in B4: `members.onboarding`, `members.signup_source`, `GET/PATCH /api/onboarding/state`); organisation auto-detect from verified email domain; instant first Daily Drop for brand-new members
- [x] Geo: nearby + bbox endpoints; student skill-to-startup score; view/interest tracking (F2)
- [x] Claim flow via company email domain (simulated in dev/demo) (F3)
- [x] Jobs + applications endpoints (F11)
- [x] Matching: scoring, candidates, ranking, reasons, bridge flag; `compute_matches`; Redis cache; eval set + `eval_matching` (F4)
- [x] Warm intros with capacity limits and outcome rating (F5)
- [x] Circuits: edges, cycles, CP-SAT, `run_circuit_round`, consent, expiry, mark done, rating (F6)
- [x] Verification levels (F7); partner dashboard endpoints with counts < 5 hidden (F8)
- [x] Events written for every product action (F10); notifications model + endpoints
- [x] Demo story tests 1–5 pass; `make check` prints PASS/FAIL per story
- [x] OpenAPI spec clean; every endpoint described

## Stage 3b — Social API (Session A)
- [x] social app: posts, post_media (Supabase Storage uploads, size/type checks, server-side resize variants), reactions, replies, follows, update_views
- [x] Pulse endpoint: chronological last 7 days, visibility rules, mixes build logs + nearby matching roles + system activity, cursor pagination, "caught up" marker
- [x] Daily Drop: `manage.py build_daily_drops` (08:00 IST job) using match_results; 3 per member; swipe outcomes logged as events
- [x] Today strip endpoint (authors with posts or roles in the last 24h among connections, follows, organisation) (to be replaced by the Live wire endpoint below)
- [x] Live wire endpoint: up to 12 updates from the last 24h (shipped, hiring, needs, joined, closed a circuit), ranked by relevance to the viewer, each with image, verb, one-line reason and one action
- [x] Daily Drop returns match strength as a label (Strong ≥ 0.75, Good ≥ 0.55) and excludes candidates below 0.55; API never exposes raw low scores
- [x] messaging app: conversations (request | active | blocked), messages, Realtime channel per conversation with RLS; under-18 rules enforced server-side
- [x] Reports on posts, replies, messages and profiles; hide/remove from Django admin; audit-logged
- [x] Rate limits on posting, replies, messages and connection requests
- [x] Seed data: build logs for the demo personas using screenshot-style images of their (fictional) projects rendered from simple SVG/HTML mockups — no stock photos, no AI-generated people; plus follows and conversations
- [x] Tests: visibility (everyone / connections / org), minors rules, IDOR on posts/messages, no public counts in API responses to non-authors

## Stage 4 — Frontends (Session B; follow DESIGN.md exactly)
- [ ] DESIGN.md is final (lifestyle redesign); do not change it without my OK
- [x] packages/ui components listed in DESIGN.md §6, with dark and light themes — F1 added ThemeProvider, ListRow, GroupedList, ErrorState, Sheet with detents, TopBar, LargeTitleHeader and the TabBar presets; F2 the AccentPicker; F5 CircuitRing; F6 PostComposer (MediaSlot, AddMedia, CharCounter, CropFrame), ReplyThread and Toggle
- [x] packages/api-client generated from the backend OpenAPI spec (script; mock spec until Stage 3 lands) (F1: regenerated from the frozen openapi.json; `make api-client`)
- [ ] apps/landing: home + /students, /founders, /mentors, /investors, /partners per DESIGN.md §4 "Landing site"; role-aware CTAs (`/join?role=…&src=…`); waitlist form; SEO + OG per page; footer (privacy, terms, contact)
- [x] App `/join` route reads role, org, invite code and src; onboarding skips the steps they answer; src saved on the member (F2: invite, role and college-email skips and `src` saving are tested)
- [x] `useFeatures()` hook from `/api/config`; tabs, entry points and routes for an off flag are removed (DESIGN.md §3), and their URLs show the 404 screen (F1: tabs hide; `/circuits`, an unbuilt or off tab, shows the 404 page)
- [x] Data layer: one hook per screen/action in apps/app/src/data; ESLint rule forbids API client, Supabase or fetch imports outside src/data; tested by `apps/app/tests/boundary.test.mjs` for the app and packages/ui (F1)
- [ ] Mock mode: `pnpm dev:mock` with MSW handlers generated from contract fixtures and scenario switcher (empty, loading, error, slow 3G, under-18, partner, investor, features off) — F1 built `make mock` with temporary fixtures typed against openapi.json and the scenarios default, empty, loading, error, slow 3G, beta access missing, features off, under 18. Still open: partner and investor scenarios (their screens come later). B7 part 1 made the contract fixtures (`packages/api-client/fixtures/`, one file per screen and scenario); pointing `make mock` at them is a frontend task
- [ ] apps/app shell: Supabase sign-in (Google + OTP), auth callback, navigation per DESIGN.md §3 (Home · Discover · Circuits · Inbox · Profile; create in top bar), environment banner, persona switcher (dev/demo)
- [x] Sign-up and onboarding per DESIGN.md §4 "Sign-up and onboarding": one thing per screen (steps 1–14), resumable, inference before asking, under-18 defaults, measured time-to-first-drop < 2 min (Playwright test with timing) (F2; the investor and partner branches arrive with their flags, and the photo step is mock-only until an avatar upload endpoint exists)
- [x] Home: Live wire + Update view, reason-first Daily Drop stack, Pulse feed with build logs and "caught up" end (F3: mobile and desktop Home, Update view, Notifications, the intro confirm sheet; Pulse off / Daily Drop off / both off / under-18 states)
- [x] Build log composer and post view (media pager, reactions, replies, report) (F6: media first, crop, client-side resize to 1440px, per-photo progress and Retry, required descriptions, 500 counter, 3 capability chips, link, who can see it with the under-18 default; post view with private totals for the author, one-level replies, report post or reply, delete your own; both 404 with `pulse` off)
- [x] Discover: People, Startups, Jobs (+ job page, apply), Map (F4: search over all four, filters in a sheet, Skills in demand, the promoted slot, MapLibre map with the pin sheet and Back to the same pin and zoom, Startup page with Follow, founders and the claim flow; empty, loading, error, under-18 and features-off states)
- [x] Circuits: ring cards, live status, signature closing animation (F5: Accept/Decline with a confirm sheet, live segments through Realtime `circuit:<id>`, the §7 closing moment once per circuit and its reduced-motion version, mark done, rating, completed history, empty/under-18/loading/error/features-off; Realtime tested on the mock bus only, not yet against real Supabase)
- [x] Inbox: Chats + Requests, realtime messages, report/block (F5: no Requests for under-18s, unread states and the tab dot, New message, conversation with optimistic send and Retry, image share, Accept for requests, report/block confirm sheets; Realtime `conversation:<id>` tested on the mock bus only, not yet against real Supabase)
- [x] Profile: header, needs/offers, highlights, build log grid, circuits, about; connect/follow/message/intro via mutual (F6: own profile with the owner-only strength meter, someone else's with Connect / Message / Intro via a mutual and Report / Block; under-18 profiles private to strangers; follow is on the Startup page, F4; highlights, connection state and shared circuits come from marked mocks until the API sends them)
- [ ] Founder applicants view, my applications, partner dashboard — F4: founder applicant view (ranked by skill match, Shortlist / Not now / Hired) and "Your applications" are built. Still open: the partner dashboard
- [ ] Every screen: loading, empty, error states; works at 375px and 1280px
- [x] TabPager: swipe between tabs per DESIGN.md §3 gesture rules (Playwright touch tests: swipe commits, vertical scroll wins, no conflict with Live wire, Daily Drop, media pager, map) — F1: touch tests for the swipe commit and snap-back, vertical scroll, Live wire, Daily Drop, chips rows, segmented control, a swipe lock for the Map, sheets, text fields, scroll position, reduced motion and the toggle. F4: the real Map holds the lock (touch test in discover.spec.ts). F6: a sideways swipe on a post's pictures stays with the media pager (touch test in compose.spec.ts)
- [x] ThemeProvider + AccentPicker: accent applied before first paint, all six accents pass contrast checks in both themes — F1 built ThemeProvider (first paint, 250ms crossfade) and tested contrast for all six accents in both themes; the AccentPicker is built and used on the sign-up Colour step (F2); F6: Settings → Appearance (theme, accent, swipe toggle, saved on the member, kept after a reload)
- [ ] Playwright tests for the five demo stories at both widths; axe checks

## Stage 4b — Invite-only beta (F18)
- [x] invite_codes, beta_access, waitlist models (+ allowlist, email outbox); Django admin to create codes, approve waitlist, revoke access
- [x] Access gate on every member endpoint when BETA_MODE is on (except onboarding, waitlist and redeem-code); tests prove a non-beta member gets 403 everywhere else
- [x] App: "Enter invite code" + waitlist screen after sign-in (F2 part 1); landing: waitlist form (rate-limited, no account needed) (L1–L2)
- [x] Invite emails (Resend) with a one-tap link containing the code
- [x] Each beta member can invite 3 others (codes tied to the inviter, logged)

## Stage 4c — Matching ML pipeline (backend)
- [x] Ranker interface: RuleRanker (v1) + ModelRanker (LightGBM LambdaRank); RuleRanker fallback on any error
- [x] feature_snapshots logged for every candidate shown; banned features test (no college, gender or proxies)
- [x] `simulate_network` (synthetic members, hidden preferences, simulated responses)
- [x] `build_training_set` (graded labels from events) and `train_ranker` (offline NDCG@10, eval-set agreement, fairness check by college tier and bridge vs local)
- [x] model_versions + versioned model files in private Supabase Storage; promotion in Django admin only when it beats RuleRanker and passes fairness
- [x] Shadow mode and A/B split setting; acceptance-rate comparison report per arm
- [x] Tests: pipeline runs end to end on simulated data; a simulation-only model can never be promoted to active in production

## Stage 4d — Promoted startups and roles (F19)
- [ ] apps/promotions: campaigns, campaign_stats_daily, hidden_promotions; Django admin to create, pause and end campaigns and record price and invoice reference
- [ ] Serving endpoint per slot (pulse, discover_startups, jobs) applying targeting, dates, caps, frequency rules and hidden campaigns; under-18 only verified-startup roles
- [ ] Server-side aggregate impression/tap counting; applications attributed to a campaign when started from a promoted item
- [ ] "Why am I seeing this?" text generated from targeting only
- [ ] Fill `on_startup_unclaimed` (apps/startups/services.py): pause every active campaign of a startup whose claimant was deleted or replaced; test it with account deletion (B3 built the hook, deletion calls it)
- [ ] Block switching `promotions` off in admin while a paid campaign is active (B0 left only a comment in `flags.set_audience`)
- [ ] Founder endpoint: promotion results (daily aggregates)
- [ ] Tests: ranker/Daily Drop/Live wire/search/applicant outputs identical with and without campaigns; caps; no promotion in banned surfaces; under-18 rules; no per-member tracking stored
- [ ] Frontend: Promoted label and "…" menu on cards, slot rendering in Pulse/Discover/Jobs, founder "Promotion results" card

## Stage 4e — Payments with Razorpay (F20)
- [ ] [YOU] Razorpay account; test keys + test webhook secret into .env / staging secrets; live activation (KYC) started; accountant confirms GST invoice format
- [ ] promotion_packages, orders, payments, refunds, webhook_events models; packages managed in Django admin
- [ ] POST create order (server computes amount from package; only founders of claimed + verified startups)
- [ ] POST verify checkout (payment signature, constant-time compare) → order shows "processing" until webhook
- [ ] Webhook endpoint: raw-body signature check with webhook secret, event-id idempotency, handles payment.captured, payment.failed, refund.processed; activates the campaign in one transaction
- [ ] `reconcile_payments` job (10 min) + 24h expiry; refunds from Django admin; receipt email
- [ ] Block switching `payments` off in admin while an order is `created` (pause or refund first); webhooks are processed even with `payments` off
- [ ] Startup check: live keys refused outside production
- [ ] CSP allows Razorpay Checkout only on the payment screen
- [ ] Frontend: package picker on the startup page, Checkout, "processing" → "Your promotion is live" states, payment history
- [ ] Account deletion keeps orders, payments, refunds and invoices for FINANCIAL_RECORD_RETENTION_YEARS (accountant confirms); add the test that deleting a member with a paid order keeps every payment row (B3 never deletes the Member row, so the foreign keys hold)
- [ ] Tests: PRODUCTION.md §14 rows 7–9, 18 (payments), plus amount tampering, wrong-startup purchase, duplicate webhooks, out-of-order events, refund flow, all in Razorpay test mode

## Stage 4f — Investor mode (F21)
- [ ] sectors list (seeded), startup fields (sector, stage, team_size, open_to_investors default false, fundraising_status), investor_profiles, investor_picks
- [ ] Investor onboarding endpoints (focus, stages, cheque band, verification link) + Django admin review for verification level 3
- [ ] `build_investor_picks` (08:00 IST, frozen per day, no repeats within 30 days, promotions excluded); investor-filtered Pulse and Live wire endpoints
- [ ] Founder controls: "Open to investor conversations" toggle and fundraising status on the startup page
- [ ] Intro requests from investors require founder consent; unverified investors get 403 on intro requests
- [ ] Tests: startups with open_to_investors=false never appear to investors anywhere; picks stable within a day; minors' posts never in investor feeds; no promotions in investor feeds
- [ ] Frontend: investor onboarding steps 8i–11i, Investor home (Today's picks, filtered Pulse and Live wire), Profile → Investing, founder toggle
- [ ] Seed: 2 demo investors with focus that matches 5–10 seeded startups open to investors

## Stage 4g — Partner mode (F22)
- [ ] Organisation kinds, verification flow (domain OTP or website + super admin review), join requests to existing orgs
- [ ] Cohorts with invite → accept → leave; cohort_startups and cohort_members
- [ ] Calls + applications (partner-defined questions, max 5) + review pipeline (shortlist/accept/decline with notifications)
- [ ] Events + RSVPs (capacity, waitlist, cancel, calendar file)
- [ ] Announcements (1/day per org, members and followers only, under-18 push hours)
- [ ] Partner home endpoint (needs attention, cohort health aggregates, open calls, events, filtered Pulse); Organisation page endpoint
- [ ] Partner items in Pulse for matching members, capped 1 per 10, labelled, never paid
- [ ] Tests: unverified partner has no admin powers; partners never see other orgs' members or non-consenting startups; counts under 5 hidden; announcement and Pulse caps; minors' rules
- [ ] Frontend: partner onboarding 8p–11p, Partner home, `New` sheet, Organisation page, call and event cards/pages, application form, review pipeline, RSVP
- [ ] Seed: one college and one incubator with a cohort, an open call, an upcoming demo day

## Stage 5 — Deploy (Google Cloud, asia-south1; Sessions A + B together)
Production is deployed first, behind BETA_MODE. Staging and demo are postponed until before payments or public launch; the
same code and scripts serve all three (`ENV=staging|demo|production`, `deploy/gcp/<env>.toml`).

Backend code (B5, written and tested; nothing was deployed or created in the cloud):
- [x] Backend image: multi-stage, non-root, gunicorn on `$PORT`, healthcheck, embedding model baked in; builds on ARM64 + x86_64
- [x] Deploy config as code: `deploy/gcp/*.toml` + `scripts/gcp.py` create/update the Cloud Run service, one Cloud Run Job per job, the Cloud Scheduler triggers (India time), least-privilege service accounts and Secret Manager bindings; idempotent; prints every gcloud command and asks first
- [x] Startup checks: refuse DEMO_AUTH in staging/production, live Razorpay keys outside production, a flag on without its dependency, a missing or empty required variable, and the deployed-only requirements (real email, embeddings, LLM key, CSRF origins, TLS Redis); one test per rule
- [x] `/health` and `/ready` (Redis down = warning); Cloud Run probes use `/health`; logs carry `severity`
- [x] Migrations run as their own job before a new revision gets traffic, never at container start
- [x] Jobs: flag off = `skipped: flag off` and exit 0; database lease so overlapping runs do the work once; JSON start/end/skipped lines; every job has a schedule (tested); the frequent jobs share one trigger
- [x] Supabase pooler settings (transaction mode, no server-side cursors, TLS) documented in PRODUCTION.md
- [x] `make gcp-setup | deploy | rollback | secret | jobs-run | logs | jobs | smoke`, documented in COMMANDS.md; `make smoke` tested against the local stack
- [x] RUNBOOK.md "First production deploy on Google Cloud" + monthly cost table

Deployment (next session):
- [ ] Backend image deployed to Cloud Run (production first); jobs + scheduler created
- [ ] Vercel: landing, app (production) deployed with §2a variables
- [ ] Supabase redirect URLs + Google OAuth origins set
- [ ] `make smoke` passes on production (landing loads, app sign-in page loads, CORS preflight passes, one authed read, one write, test email)
- [ ] Staging and demo deployed, `make reset-demo ENV=demo` + nightly reset job (code ready: the `reset-demo` job exists for demo only) (postponed until before payments or public launch)

## Stage 6 — Product basics
- [x] Account settings: edit profile, notification preferences, privacy, export, delete (backend, B3; screens: PROGRESS.md "Frontend remaining")
- [x] Appearance: theme, personal accent (six options, validated server-side), swipe between tabs toggle; GET/PATCH endpoint; accent offered once at the end of onboarding (backend, B3; the onboarding step and picker are frontend)
- [x] Notifications in-app (Supabase Realtime) + email (Resend) for intros, applications, circuits; unsubscribe (backend, B3)
- [x] Report and block users; moderation via Django admin (backend, B3; the report and block sheets are frontend)
- [x] Help/FAQ, support contact, 404 and 500 pages (backend done in B3: support/grievance endpoint, public contact endpoint, JSON 404/500; the 404/500 screens are F1; F6: Settings → Help with the FAQ, Contact support with a reference, and the Grievance Officer)
- [ ] Circuit completion moment and live status polished (backend done in B3: one call returns members, consent, done, ratings, next step, time left, Realtime nudges; the screen and animation are frontend)

## Stage 7 — Legal and privacy
- [x] Privacy policy, terms, cookie notice drafts (docs/legal/, B3; also refund policy, community guidelines, grievance officer page; the landing and app pages are frontend)
- [ ] [YOU] Lawyer review
- [x] Consent stored with version + timestamp; data request process; retention cleanup job (backend, B3)

## Stage 8 — Reliability and monitoring
- [x] Sentry for the backend with PII scrubbing and environment/release tags; uptime checks and alert policies (5xx, p95 latency, job failures, overdue jobs, usage) as code in `infra/monitoring/`, applied by `make monitoring` (B6)
- [ ] Sentry in the app (frontend session); [YOU] create the email + phone notification channels, then `make monitoring ENV=production` so alerts reach a phone
- [x] Job failure alerts; every job records last success and last error; `check_jobs` flags any job overdue (2x its interval); `GET /api/health/jobs` for super admins; `expire_items` every 5 min (B6)
- [ ] Timeouts/retries/fallbacks audit
- [ ] [YOU] Production Supabase (Pro), Upstash, Cloud Run, Vercel production project
- [x] Nightly encrypted `pg_dump` to a private bucket (30-day lifecycle), `make backup-now`, `make restore-drill` (B6, code)
- [ ] [YOU] First production backup and restore drill (RUNBOOK.md "One-time setup", step 8); decide on PITR
- [ ] Budget alerts on all paid services (Google Cloud: `make gcp-setup`, B5; the others are in their dashboards)
- [x] Free-tier guards: image compression, retention for events/notifications/webhook records/snapshots, Resend daily budget with in-app fallback, Redis lean mode, `LLM_PROVIDER=none` and a daily LLM cap, weekly `usage_report` warning at 70% (B6)

## Stage 9 — CI/CD hardening
- [x] GitHub Actions on every pull request: ruff, mypy and `make check` (pytest, tsc, ESLint, Playwright, axe), uv and pnpm cached (B6)
- [ ] [YOU] Branch protection on `main` requiring the `ci` check, so a red pull request cannot merge (RUNBOOK.md "One-time setup", step 7)
- [x] Merge → staging deploy + smoke; tag → demo; manual approval → production (B6: `.github/workflows/deploy*.yml`; staging and demo switch on with a repository variable once they exist)
- [x] Workload Identity Federation in code (`make gcp-setup`), no JSON key in any workflow (B6)
- [ ] [YOU] Run `make gcp-setup`, set the GitHub variables, then delete the temporary deploy key and the Vercel token
- [x] Rollback documented (RUNBOOK.md "Rollback"); the deploy rolls back by itself when the live smoke test fails (tested with fakes)
- [ ] [YOU] Rollback tried once for real (RUNBOOK.md "One-time setup", step 9)

## B7 part 1 — API handoff and frontend gaps (backend session)
- [x] Every "Frontend → API needed" entry in PROGRESS.md (F1–F5) built with its endpoint, field or Realtime event, permission and flag checks, IDOR tests, one success and one failure test; the two that need tables from Stages 4d and 4g are explained, not built (B7)
- [x] Each DESIGN.md §4 screen checked against its endpoint: one call returns everything the screen shows (no per-card follow-ups), privacy-sensitive fields absent for people who may not see them, tests prove it (found and fixed: startup `view_count` / `interest_count` went to every viewer) (B7)
- [x] FRONTEND_HANDOFF.md: per screen the hook, endpoints, shapes, errors (incl. `feature_off`), Realtime channels and payloads, rate limits (B7)
- [x] Contract tests in `backend/tests/contract/` that make the handoff's calls against the seeded demo world, check them against openapi.json and compare with fixtures exported to `packages/api-client/fixtures/` (B7)
- [x] openapi.json and `packages/api-client` regenerated; `make api-client` and `make contract-fixtures` documented in COMMANDS.md (B7)
- [x] PROGRESS.md: each handled entry marked "done in B7", plus the list "Frontend: switch these hooks from mocks to the real API" (B7)
- [ ] Frontend: update `apps/app` mocks to the new types (48 type errors), then switch the hooks in that list
- [ ] Promoted and partner items in Pulse and Discover (Stage 4d and 4g backends first)

## B7 part 2 — load test, cleanup, funnel, RUNBOOK, freeze (backend session)
- [x] `make load-test URL=… [USERS=50,200]`: beta mix, p50/p95/error rate against PRODUCTION.md §9, refuses production (and anything it cannot identify); run locally at 50 and 200 users, results in PROGRESS.md
- [x] Fixes from it: Live wire N+1 (52 → 37 queries), jobs rows built for the page only, Pulse role cards filtered before building, gunicorn worker recycling 10x rarer (it dropped about 1 request in 800); query-count tests on the 12 busiest endpoints
- [x] Cleanup: one India-time helper (`core/ist.py`), one small-count rule (`core/smallcount.py`), one distance function, unused settings and definitions removed; ruff and mypy clean, no new `noqa` / `type: ignore`
- [x] Funnel per `signup_source`: `POST /api/join/visit` (aggregate click counter), `make funnel`, Django admin → Metrics
- [x] RUNBOOK.md completed for launch
- [x] API frozen at 1.1.0: version line in FRONTEND_HANDOFF.md, `make api-freeze`, CI step that fails when openapi.json changes without a version bump and a handoff change
- [ ] [YOU] Run the load test on staging; fill in the RUNBOOK contacts and manual-check dates

## Stage 10 — Quality and performance
- [ ] Every row in PRODUCTION.md §14 has a passing automated test or a dated manual check in RUNBOOK.md
- [ ] PWA for apps/app: manifest, icons, offline shell, update prompt, install prompt (incl. iOS)
- [ ] Lighthouse ≥ 90 mobile (landing, app Home); bundle budget; lazy-load map and charts
- [ ] Load test staging (~1,000 concurrent users); fix top bottlenecks — B7 part 2 built `make load-test` (refuses production), ran it at 50 and 200 users against `make run-prod-local` and fixed what it found (PROGRESS.md "B7 part 2"). Still open: the staging run ([YOU])
- [x] Privacy-friendly analytics for the pilot funnel — per-source funnel (clicks, signed up, beta access, onboarding done, first match action), counts under 5 hidden, in Django admin → Metrics and `make funnel` (B7 part 2). Frontend must call `POST /api/join/visit` from `/join`

## Stage 11 — Cleanup (alone, last)
- [x] Remove dead code, unused deps, debug code, stray TODOs; consistent patterns — backend done in B7 part 2 (no TODOs were left; one India-time helper, one small-count rule, unused settings and definitions removed, `.env.example` tied to the settings by a test). Frontend and unused npm packages are still open
- [ ] README: setup in under 10 minutes on Mac, Linux (Arch/Omarchy) and WSL, using only COMMANDS.md targets
- [ ] Every COMMANDS.md target works from a fresh clone; no command missing from it
- [x] RUNBOOK.md: deploy, rollback, restore, rotate secrets, outage, data request, takedown — completed in B7 part 2 ("Running the beta": deploy approval, invite codes, waitlist, flags, takedowns, staging load test, incident checklist, contacts, dated manual checks). The `<…>` placeholders are yours to fill
- [ ] All tests and smoke green

## Stage R — v5 redesign behind `ui_v2` (branch `redesign-v5`, one commit per phase; plan in PROGRESS.md)
Design kit: `design-kit/` (README.md, COMPONENTS.md). Everything stays behind `NEXT_PUBLIC_UI_V2`; the old UI works with it off. Each phase: typecheck, lint, `make test-web` (flag off), `make test-web-v2`, `next build`.
- [x] 1 Foundations: kit tokens scoped to `data-ui="v2"`, Tailwind names, icons, Logo, dark only, `make check-v5-tokens`, `/design` v5 section
- [x] 2 Shell: four-tab bar (Home, Intros, Discover, Inbox) with real badges, nav header (lockup, +, avatar), back button; Profile and Circuits become pushed screens; bell on Profile
- [x] 3 Core atoms (`packages/ui/src/v5`): button, chip, tag, avatar stack, startup logo, grouped list, row, switch, stepper, fields, segmented control, sheet, bottom bar, invite card, post (icon button and avatar came in Phase 2)
- [x] 4 Screens A: Home, Intros, Intro detail ("Meet <person>"), Ask sheet (with an optional note); Live wire left off v5 Home (your choice)
- [x] 5 Backend: neighbourhoods and coarse map pins (migration, local only); `neighbourhoods.csv` is hand-entered and approximate, see PROGRESS.md
- [x] 6 Screens B: Discover, Startup, Event (Event is mock mode only until Stage 4g, a 404 in the real app)
- [x] 7 Screens C: Inbox, Chat (API 1.5.0: `ConversationOut.intro`; intro cards answer here with Decline and "Accept and say hi"; the rating moved to Intros → Connected)
- [x] 8 Screens D: Profile, Person, Notifications, Settings (incl. "Max requests per week", one number with "Allow intro requests": `open_intro_slots`, no backend change)
- [x] 9 Screens E: onboarding (Welcome, Invite, Role, Photo, Offers; every other sign-up step wears the same v5 frame; Offers and needs are one screen, the Colour step is gone under v5)
- [x] 10 In-app map (MapLibre + OpenFreeMap, kit colours, OSM credit; Geist Mono glyphs built once with `make map-glyphs`)
- [x] 11 Public city map at `/<city>/` on the landing site (city from `NEXT_PUBLIC_PILOT_CITY`) + public startups endpoint (API 1.6.0: `GET /api/public/startups`)
- [x] 12 Startup logos (Brandfetch for listed startups, lettermark fallback; API 1.7.0: `PinOut.website_domain`)
- [x] 13 pip, the news bot (RSS headlines, admin-managed feeds; API 1.8.0: `AuthorOut.is_bot`, `PostOut.source`)
- [x] 14 Cleanup: delete the PM code and its aliases (the flag and the classic UI stay as the rollback; removing them is a later stage)

## Stage 12 — Go live
- [ ] [YOU] Buy domain; follow PRODUCTION.md §2a switch checklist
- [ ] [YOU] Fresh-eyes test with 5 real students + 1 founder; fix what confused them
- [ ] Production deploy + smoke
- [ ] Production flags set per PRODUCTION.md §2b; switch-ons dated in PROGRESS.md
- [ ] [YOU] Pilot college onboarded
