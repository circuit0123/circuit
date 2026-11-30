"""pip, the news bot: reads the feeds super admins added and posts new headlines to Pulse.

Only a headline, its link and the source name are posted. Never article text, images or jobs.
"""

import time
import uuid
from collections.abc import Callable
from datetime import timedelta

import httpx
import structlog
from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import Member, Role
from apps.events.services import record
from apps.news.models import NewsFeed, NewsItem
from apps.news.parse import Entry, FeedError, parse_feed
from apps.social.models import Post

log = structlog.get_logger("news")

PIP_AUTH_ID = uuid.uuid5(uuid.NAMESPACE_URL, "circuit-bot:pip")  # a fixed id: the account can never sign in


def ensure_pip() -> Member:
    """The pip account, created once. Idempotent. Hidden from matching, intros, messages, search and counts by `is_bot`."""
    pip, _ = Member.objects.get_or_create(
        auth_user_id=PIP_AUTH_ID,
        defaults={
            "display_name": "pip", "role": Role.MENTOR, "is_bot": True, "open_intro_slots": 0, "allow_requests": False,
            "circuits_opt_in": False, "profile_visibility": Member.Visibility.MEMBERS, "verification_level": 3,
        },
    )  # fmt: skip
    return pip


def fetch(url: str, client: httpx.Client | None = None, sleep: Callable[[float], None] = time.sleep) -> bytes:
    """One feed body: https only, a timeout, retries with backoff on 5xx/429/network errors, and a size cap."""
    if not url.startswith("https://"):
        raise FeedError("feed url must be https")
    owns = client is None
    client = client or httpx.Client(follow_redirects=False)
    try:
        last = "no attempt"
        for attempt in range(1, settings.NEWS_FETCH_ATTEMPTS + 1):
            try:
                target = url
                for _hop in range(4):  # follow redirects by hand so an http:// hop is refused
                    with client.stream("GET", target, timeout=settings.NEWS_FETCH_TIMEOUT_SECONDS) as resp:
                        if resp.is_redirect:
                            target = str(resp.headers.get("location", ""))
                            if not target.startswith("https://"):
                                raise FeedError("feed redirects to a non-https address")
                            continue
                        if resp.status_code == 429 or resp.status_code >= 500:
                            last = f"HTTP {resp.status_code}"
                            break
                        if resp.status_code >= 400:
                            raise FeedError(f"HTTP {resp.status_code}")
                        body = b""
                        for chunk in resp.iter_bytes():
                            body += chunk
                            if len(body) > settings.NEWS_MAX_BYTES:
                                raise FeedError("feed is too big")
                        return body
                else:
                    raise FeedError("too many redirects")
            except httpx.HTTPError as exc:
                last = type(exc).__name__
            if attempt < settings.NEWS_FETCH_ATTEMPTS:
                sleep(0.5 * 2 ** (attempt - 1))
        raise FeedError(f"feed unavailable ({last})")
    finally:
        if owns:
            client.close()


def _posted_today() -> int:
    start = timezone.localtime().replace(hour=0, minute=0, second=0, microsecond=0)
    return NewsItem.objects.filter(created_at__gte=start).count()


def run_news(client: httpx.Client | None = None, sleep: Callable[[float], None] = time.sleep) -> dict:
    """Read every active feed, then post the newest unseen headlines up to today's cap. Safe to run again at any time."""
    now = timezone.now()
    fresh_after = now - timedelta(hours=settings.NEWS_MAX_AGE_HOURS)
    candidates: list[tuple[NewsFeed, Entry]] = []
    failed = 0
    feeds = list(NewsFeed.objects.filter(active=True).order_by("pk"))
    for feed in feeds:
        try:
            entries = parse_feed(fetch(feed.url, client, sleep))
            feed.last_error = ""
        except FeedError as exc:
            failed += 1
            feed.last_error = str(exc)[:200]
            log.warning("news_feed_failed", feed_id=feed.pk, error=feed.last_error)
            entries = []
        feed.last_fetched_at = now
        feed.save(update_fields=["last_fetched_at", "last_error"])
        candidates += [(feed, e) for e in entries if e.published_at is None or e.published_at >= fresh_after]
    seen = set(NewsItem.objects.filter(link__in=[e.link for _, e in candidates]).values_list("link", flat=True))
    unique: dict[str, tuple[NewsFeed, Entry]] = {}
    for feed, entry in candidates:
        if entry.link not in seen:
            unique.setdefault(entry.link, (feed, entry))
    # newest first; an entry with no date counts as "now" so it still gets its turn
    ordered = sorted(unique.values(), key=lambda fe: fe[1].published_at or now, reverse=True)
    room = max(0, settings.NEWS_MAX_PER_DAY - _posted_today())
    posted = 0
    if ordered and room:
        pip = ensure_pip()
        for feed, entry in ordered[:room]:
            with transaction.atomic():
                post = Post.objects.create(author=pip, body=entry.title, link=entry.link, visibility=Post.Visibility.EVERYONE)
                NewsItem.objects.create(feed=feed, link=entry.link, title=entry.title, published_at=entry.published_at, post=post)
                record("news.posted", actor=pip, target_type="post", target_id=post.pk, feed_id=feed.pk)
            posted += 1
    return {"feeds": len(feeds), "failed": failed, "new": len(ordered), "posted": posted}
