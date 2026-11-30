import os
from typing import Any
from urllib.parse import unquote, urlparse

from circuit.config import ROOT, load_config, parse_job_intervals

cfg = load_config()

ENV = cfg.env
DEBUG = cfg.debug
SECRET_KEY = cfg.secret_key
ALLOWED_HOSTS = cfg.csv(cfg.allowed_hosts)
ROOT_URLCONF = "circuit.urls"
WSGI_APPLICATION = "circuit.wsgi.application"
ASGI_APPLICATION = "circuit.asgi.application"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
BASE_DIR = ROOT / "backend"

INSTALLED_APPS = [
    "core.admin_config.CircuitAdminConfig",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",  # collectstatic gathers the Django admin's CSS/JS for WhiteNoise
    "django.contrib.gis",
    "django.contrib.postgres",
    "corsheaders",
    "ninja",
    "core",
    "django_otp",
    "django_otp.plugins.otp_totp",
    "apps.organisations",
    "apps.accounts",
    "apps.matching",
    "apps.startups",
    "apps.jobs",
    "apps.intros",
    "apps.circuits",
    "apps.notifications",
    "apps.moderation",
    "apps.events",
    "apps.dashboard",
    "apps.social",
    "apps.messaging",
    "apps.beta",
    "apps.news",
]

MIDDLEWARE = [
    "core.health.ProbeMiddleware",  # /health and /ready answer before host checks, redirects and request logging
    "core.logging.RequestLogMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",  # serves the Django admin's CSS/JS from the container (collectstatic runs at image build)
    # Security headers sit outside everything that can answer early (CORS preflight, redirects, errors).
    "core.security.SecurityHeadersMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django_otp.middleware.OTPMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "core.errors.ApiErrorFormatMiddleware",  # innermost: a bare 405 from the router becomes our error format
]

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ]
        },
    }
]

_db = urlparse(cfg.database_url)
DATABASES: dict[str, dict[str, Any]] = {
    "default": {
        "ENGINE": "django.contrib.gis.db.backends.postgis",
        "NAME": _db.path.lstrip("/"),
        "USER": unquote(_db.username or ""),
        "PASSWORD": unquote(_db.password or ""),
        "HOST": _db.hostname,
        "PORT": _db.port or 5432,
        "CONN_MAX_AGE": 60,  # one connection per gunicorn thread, reused for a minute: Cloud Run keeps few, busy instances
        "CONN_HEALTH_CHECKS": True,  # a connection the pooler dropped while the instance was idle is replaced, not used
        "OPTIONS": {"connect_timeout": 5},  # a database that does not answer must fail /ready quickly, not hang the probe
    }
}
if ENV != "dev" and _db.hostname not in ("localhost", "127.0.0.1"):
    DATABASES["default"]["OPTIONS"]["sslmode"] = "require"  # the default (prefer) would silently fall back to plain text
if cfg.database_pooler == "transaction":
    # Supabase's transaction pooler hands out a different server connection for every transaction. Two things break on that:
    #  - server-side cursors (QuerySet.iterator() on Postgres) live on one connection: switched off here;
    #  - prepared statements are per connection: Django's psycopg 3 backend leaves them off unless prepare_threshold is set,
    #    which tests/unit/test_database_pooler.py asserts so nobody turns it on by accident.
    DATABASES["default"]["DISABLE_SERVER_SIDE_CURSORS"] = True

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 12}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
]
USE_TZ = True
TIME_ZONE = "UTC"
STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
if ENV == "dev":
    import warnings

    # WhiteNoise looks for the collected admin files; on a laptop nobody has run collectstatic and runserver serves them itself.
    warnings.filterwarnings("ignore", message="No directory at")
else:
    # Hashed file names + gzip/brotli copies, so the admin's static files can be cached for a year.
    STORAGES = {
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
        "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
    }

# Circuit-specific settings -------------------------------------------------
APP_URL = cfg.app_url
LANDING_URL = cfg.landing_url
API_URL = cfg.api_url
REDIS_URL = cfg.redis_url
ADMIN_PATH = cfg.admin_path
DEMO_AUTH = cfg.demo_auth
DEMO_PUBLIC = cfg.demo_public
SUPABASE_URL = cfg.supabase_url
SUPABASE_JWT_AUDIENCE = cfg.supabase_jwt_audience
SUPABASE_JWT_ALG = cfg.supabase_jwt_alg
SUPABASE_SERVICE_ROLE_KEY = cfg.supabase_service_role_key
STORAGE_PROVIDER = cfg.storage_provider
MEDIA_ROOT = BASE_DIR / ".media"  # STORAGE_PROVIDER=local only (dev)
STORAGE_BUCKETS = {
    "post": "posts",
    "message": "messages",
    "avatar": "avatars",
    "startup_logo": "avatars",
    "highlight": "posts",  # same private bucket as build logs: the folder name (highlight/<member>/...) keeps them apart
    "export": "private",
    "ml": "private",  # trained ranker files under ml/models/<version>/
}  # private buckets; reads use short-lived signed URLs
MAX_UPLOAD_BYTES = 5 * 1024 * 1024
MEDIA_VARIANT_WIDTHS = (1440, 480)
MEDIA_AVATAR_WIDTHS = (480,)  # profile photos and startup logos are only ever shown small: one size
MEDIA_WEBP_QUALITY = cfg.media_webp_quality
MEDIA_VARIANT_MAX_BYTES = {
    1440: 300_000,
    480: 60_000,
}  # per width: quality steps down until a re-encoded image fits (media._encode)
MEDIA_MAX_PIXELS = 40_000_000  # decompression-bomb guard
LLM_PROVIDER = cfg.llm_provider
LLM_DAILY_CALL_LIMIT = cfg.llm_daily_call_limit
GEMINI_API_KEY = cfg.gemini_api_key
GROQ_API_KEY = cfg.groq_api_key
ANTHROPIC_API_KEY = cfg.anthropic_api_key
EMBEDDING_PROVIDER = cfg.embedding_provider
EMAIL_FROM = cfg.email_from
SUPPORT_EMAIL = cfg.support_email
FEATURES = cfg.features
BETA_MODE = cfg.beta_mode
INVITES_PER_MEMBER = cfg.invites_per_member
TRUSTED_PROXY_HOPS = cfg.trusted_proxy_hops
RESEND_API_KEY = cfg.resend_api_key
REDIS_LEAN = cfg.redis_lean
REDIS_LEAN_MAX_TTL = cfg.redis_lean_max_ttl
POLICY_VERSION = cfg.policy_version
GRIEVANCE = {"name": cfg.grievance_officer_name, "email": cfg.grievance_email, "address": cfg.grievance_address}
GOOGLE_CLOUD_PROJECT = os.environ.get("GOOGLE_CLOUD_PROJECT", "")  # set by deploy/gcp; only used to link log lines to traces
SEED_CITY = {"name": cfg.seed_city_name, "lat": cfg.seed_city_lat, "lng": cfg.seed_city_lng}
CSRF_TRUSTED_ORIGINS = cfg.csv(cfg.csrf_trusted_origins)

# CORS: exact origins (+ the staging preview regex). Bearer tokens, so no cookies cross origins.
CORS_ALLOWED_ORIGINS = cfg.csv(cfg.cors_allowed_origins)
CORS_ALLOWED_ORIGIN_REGEXES = [cfg.cors_preview_regex] if cfg.cors_preview_regex else []
CORS_URLS_REGEX = r"^/api/"
CORS_ALLOW_CREDENTIALS = False
CORS_ALLOW_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
CORS_ALLOW_HEADERS = ["authorization", "content-type", "x-request-id"]
CORS_EXPOSE_HEADERS = ["x-request-id"]
CORS_PREFLIGHT_MAX_AGE = 600

# Security headers and request limits (PRODUCTION.md §3)
X_FRAME_OPTIONS = "DENY"
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "same-origin"
SECURE_CROSS_ORIGIN_OPENER_POLICY = "same-origin"
DATA_UPLOAD_MAX_MEMORY_SIZE = 1_000_000
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_AGE = 8 * 3600
if ENV != "dev":  # demo is on the public internet too
    SECURE_SSL_REDIRECT = True
    SECURE_REDIRECT_EXEMPT = [r"^api/health"]  # /health and /ready are answered before this (core.health.ProbeMiddleware)
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")  # Cloud Run terminates TLS
    SECURE_HSTS_SECONDS = 31_536_000
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True

# Rate limits: (max requests, window in seconds) per member per action (core/ratelimit.py)
RATE_LIMITS = {
    "extraction": (10, 3600),
    "intro": (10, 86400),
    "application": (30, 86400),
    "report": (10, 86400),
    "claim": (5, 86400),
    "org_join": (10, 3600),
    "org_search": (60, 3600),  # typing a college name in sign-up
    "search": (120, 3600),  # Discover search across people, startups and roles
    "verify": (5, 86400),
    "post": (10, 86400),
    "reply": (60, 86400),
    "reaction": (300, 3600),
    "upload": (40, 86400),
    "message": (300, 86400),
    "conversation_start": (10, 86400),
    "connection_request": (20, 86400),
    "redeem": (10, 3600),  # per member
    "redeem_ip": (30, 3600),  # per client address, so one network cannot grind through codes with many accounts
    "waitlist": (5, 3600),  # per client address; public endpoint
    "join_visit": (120, 3600),  # per client address; public endpoint (a college can share one address)
    "public_startups": (120, 3600),  # per client address; public endpoint (the landing site's city map)
    "settings_write": (60, 3600),  # profile privacy, appearance and notification preferences
    "block": (30, 86400),
    "export": (3, 86400),
    "support": (5, 86400),
    "consent": (20, 3600),
    "onboarding_state": (120, 3600),  # saving a step as the person moves through the sign-up screens
    "unsubscribe_ip": (30, 3600),  # per client address; public endpoint
}

# Account basics, privacy and retention (Stages 6-7)
UNSUBSCRIBE_TOKEN_DAYS = 90
EXPORT_LINK_HOURS = 24
EXPORT_DOWNLOAD_SECONDS = 300  # the storage link handed out after the signed token is checked
UNVERIFIED_ACCOUNT_DAYS = 30  # signed in but never accepted the terms
REJECTED_WAITLIST_DAYS = 90
# Free-tier housekeeping (the Supabase free database is 500 MB): the retention job removes these when they are this old.
EVENT_RETENTION_DAYS = 365  # product events; long enough for a year of funnel analytics
NOTIFICATION_READ_RETENTION_DAYS = 90  # a notification that was read
NOTIFICATION_RETENTION_DAYS = 180  # any notification, read or not
WEBHOOK_EVENT_RETENTION_DAYS = 90  # payment webhook records (orders, payments and invoices are financial records and are kept)
FINANCIAL_RECORD_RETENTION_YEARS = (
    8  # orders, payments and invoices survive account deletion for this long. ACCOUNTANT TO CONFIRM the period
)
QUIET_HOURS_IST = (9, 19)  # under-18 members get no email or push outside these hours (CLAUDE.md F22 and DESIGN.md §8)
APP_TZ = "Asia/Kolkata"  # India time: notifications, quiet hours, usage days, and the Daily Drop (ready at 08:00)

# Invite-only beta (F18)
INVITE_EXPIRY_DAYS_WAITLIST = 30  # the single-use code emailed when a waitlist entry is approved
EMAIL_RETRY_BACKOFF_MINUTES = (1, 5, 30, 120, 720)  # wait before attempt 2, 3, ... ; the outbox gives up after the last one fails
EMAIL_TIMEOUT_SECONDS = 5
EMAIL_KEEP_DAYS = 30
EMAIL_DAILY_BUDGET = cfg.email_daily_budget  # free-tier budget, see core/email.py
EMAIL_MONTHLY_BUDGET = cfg.email_monthly_budget

# pip, the news bot (apps/news)
NEWS_MAX_PER_DAY = cfg.news_max_per_day
NEWS_FETCH_TIMEOUT_SECONDS = 10
NEWS_FETCH_ATTEMPTS = 3
NEWS_MAX_BYTES = 1_000_000  # a feed bigger than this is refused
NEWS_MAX_AGE_HOURS = 24  # older entries are not headlines any more
EMAIL_DAILY_LIMIT = cfg.email_daily_limit
EMAIL_MONTHLY_LIMIT = cfg.email_monthly_limit

# Free-tier limits the weekly usage report compares against (core/usage_report.py). A paid plan raises them: set FREE_TIER_LIMITS in
# the environment to a JSON object with the keys you want to change, e.g. {"database_bytes": 8589934592} for Supabase Pro.
USAGE_WARN_PCT = 70
FREE_TIER_LIMITS = {
    "database_bytes": 500 * 1024**2,  # Supabase free
    "storage_bytes": 1024**3,  # Supabase free
    "auth_users": 50_000,  # Supabase free monthly active users
    "emails_month": 3000,  # Resend free
    "emails_day": 100,
    "redis_memory_bytes": 256 * 1024**2,  # Upstash free
    "redis_commands_month": 500_000,
    **cfg.free_tier_limit_overrides(),
}

# Social (F15-F17)
PULSE_WINDOW_DAYS = 7
TODAY_WINDOW_HOURS = 24  # Live wire looks back this far
DROP_SIZE = 3
MATCH_STRONG = 0.75  # at or above: "Strong match" (DESIGN.md §4)
MATCH_GOOD = 0.55  # at or above: "Good match". Below this a match is not shown to a person as a recommendation
DROP_REPEAT_DAYS = 14  # nobody is dropped to the same member twice within this many days

EMAIL_BACKEND = {
    "console": "django.core.mail.backends.console.EmailBackend",
    "disabled": "django.core.mail.backends.dummy.EmailBackend",
    "resend": "core.email.ResendBackend",
}[cfg.email_backend]

# Matching weights (CLAUDE.md: weights live in settings)
MATCH_WEIGHTS = {"complementarity": 0.5, "affinity": 0.2, "trust_path": 0.15, "timing": 0.1, "load_penalty": 0.05}
MATCH_BRIDGE_SHARE = 0.25
MATCH_TOP_N = 20  # matches kept per member
MATCH_MIN_SIMILARITY = 0.8  # text-embedding cosine needed for a "similar capability" to count; tune with eval_matching
MATCH_MIN_COMPLEMENTARITY = 0.05  # below this the pair is not a need/offer fit at all and is not shown
MATCH_KNN = 30  # nearest-neighbour candidates fetched per need/offer
MATCH_MAX_PER_SECTOR = 5  # diversity: at most this many matches from one sector in a member's list
MATCH_MAX_APPEARANCES = 30  # capacity: one person is shown in at most this many members' lists
MATCH_CACHE_TTL = 6 * 3600
# -- learned ranker (Stage 4c). The model only changes the ORDER of a list; the Strong/Good words and the 0.55 cut stay on the rule score.
RANKER_AB_PERCENT = 20  # share of members whose list a model in "ab" status orders
RANKER_LABEL_WINDOW_DAYS = 14  # an intro counts for the latest snapshot of the same pair within this many days before it
RANKER_MIN_GROUPS = 30  # fewer (viewer, day) lists than this and train_ranker skips: too little to learn from
RANKER_FAIRNESS_MAX_GAP = 0.10  # largest allowed gap in mean within-list percentile between college tiers / bridge vs local
RANKER_FAIRNESS_MIN_GROUP = 20  # a group with fewer scored rows than this is left out of the fairness comparison
RANKER_SNAPSHOT_RETENTION_DAYS = 365
RANKER_RESPONSE_DAYS = 90  # window for a candidate's past response rate

INTRO_WEEKLY_LIMIT = 3  # warm intros one member may send per rolling 7 days (a target's own cap is open_intro_slots)
INTRO_EXPIRY_DAYS = 7

CIRCUIT_CONSENT_HOURS = 72
DASHBOARD_MIN_COUNT = 5  # partner dashboards never show a count below this (CLAUDE.md privacy rules)
DASHBOARD_CACHE_SECONDS = 300
HEATMAP_CELL_DEGREES = 0.02  # about 2 km
CIRCUIT_MIN_LEG_SCORE = 0.2  # a loop is only proposed if even its weakest handover is at least this good a match
STUDENT_MAX_DISTANCE_KM = 25
NEIGHBOURHOOD_MAX_KM = 3  # a startup further than this from every neighbourhood centre gets no public pin

from core.logging import configure_logging  # noqa: E402
from core.monitoring import init_sentry  # noqa: E402

configure_logging(cfg.log_level)
RELEASE = cfg.release
BACKUP_BUCKET = cfg.backup_bucket
BACKUP_DATABASE_URL = cfg.backup_database_url
BACKUP_AGE_RECIPIENT = cfg.backup_age_recipient
BACKUP_DIR = BASE_DIR / ".backups"  # BACKUP_BUCKET empty (a laptop): `make backup-now` writes here; gitignored
JOB_INTERVALS = parse_job_intervals(cfg.job_intervals)  # job health: minutes between successes, per scheduled job
init_sentry(cfg.sentry_dsn, environment=cfg.env, release=cfg.release, traces_sample_rate=cfg.sentry_traces_sample_rate)
