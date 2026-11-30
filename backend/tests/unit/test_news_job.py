from datetime import timedelta

import httpx
import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.accounts.models import Member
from apps.events.models import Event
from apps.news.models import NewsFeed, NewsItem
from apps.news.services import ensure_pip, fetch, run_news
from apps.social.models import Post

pytestmark = pytest.mark.django_db


def rss(*items):
    body = "".join(f"<item><title>{t}</title><link>{link}</link><pubDate>{when}</pubDate></item>" for t, link, when in items)
    return f'<?xml version="1.0"?><rss version="2.0"><channel>{body}</channel></rss>'.encode()


def stamp(hours_ago=1):
    return (timezone.now() - timedelta(hours=hours_ago)).strftime("%a, %d %b %Y %H:%M:%S +0000")


def client(routes: dict, calls: list | None = None):
    """A fake httpx client: routes maps url -> bytes, an int status, or a callable returning a Response."""

    def handler(request: httpx.Request) -> httpx.Response:
        if calls is not None:
            calls.append(str(request.url))
        out = routes[str(request.url)]
        if callable(out):
            return out(request)
        if isinstance(out, int):
            return httpx.Response(out)
        return httpx.Response(200, content=out)

    return httpx.Client(transport=httpx.MockTransport(handler))


def feed(name="Wire", url="https://wire.example/rss", **kw):
    return NewsFeed.objects.create(name=name, url=url, **kw)


def test_new_headlines_become_pip_posts_with_the_source():
    f = feed()
    data = rss(("Seed round closes", "https://wire.example/1", stamp(2)), ("Demo day", "https://wire.example/2", stamp(1)))
    result = run_news(client({f.url: data}))
    assert result == {"feeds": 1, "failed": 0, "new": 2, "posted": 2}
    pip = Member.objects.get(is_bot=True)
    assert pip.display_name == "pip"
    posts = Post.objects.filter(author=pip)
    assert {p.body for p in posts} == {"Seed round closes", "Demo day"}
    assert all(p.visibility == "everyone" and p.link.startswith("https://wire.example/") for p in posts)
    assert NewsItem.objects.filter(feed=f).count() == 2
    assert Event.objects.filter(type="news.posted").count() == 2


def test_running_again_posts_nothing_new():
    f = feed()
    data = rss(("Seed round closes", "https://wire.example/1", stamp()))
    run_news(client({f.url: data}))
    again = run_news(client({f.url: data}))
    assert again["posted"] == 0 and again["new"] == 0
    assert Post.objects.count() == 1


def test_the_daily_cap_counts_across_feeds_and_across_runs(settings):
    settings.NEWS_MAX_PER_DAY = 3
    a, b = feed("A", "https://a.example/rss"), feed("B", "https://b.example/rss")
    routes = {
        a.url: rss(*[(f"A{i}", f"https://a.example/{i}", stamp(i + 1)) for i in range(3)]),
        b.url: rss(*[(f"B{i}", f"https://b.example/{i}", stamp(i + 1)) for i in range(3)]),
    }
    assert run_news(client(routes))["posted"] == 3
    assert run_news(client(routes))["posted"] == 0
    assert NewsItem.objects.count() == 3


def test_the_newest_headlines_go_first(settings):
    settings.NEWS_MAX_PER_DAY = 1
    f = feed()
    run_news(client({f.url: rss(("Old", "https://wire.example/old", stamp(10)), ("New", "https://wire.example/new", stamp(1)))}))
    assert list(Post.objects.values_list("body", flat=True)) == ["New"]


def test_old_entries_and_inactive_feeds_are_skipped():
    on, off = feed("On", "https://on.example/rss"), feed("Off", "https://off.example/rss", active=False)
    calls: list = []
    routes = {
        on.url: rss(("Stale", "https://on.example/stale", stamp(72))),
        off.url: rss(("Never", "https://off.example/never", stamp(1))),
    }
    assert run_news(client(routes, calls))["posted"] == 0
    assert calls == [on.url]


def test_one_broken_feed_does_not_stop_the_others():
    bad, good = feed("Bad", "https://bad.example/rss"), feed("Good", "https://good.example/rss")
    routes = {bad.url: b"<html>oops</html>", good.url: rss(("Fine", "https://good.example/1", stamp()))}
    result = run_news(client(routes))
    assert result["failed"] == 1 and result["posted"] == 1
    bad.refresh_from_db()
    good.refresh_from_db()
    assert bad.last_error and not good.last_error and good.last_fetched_at


def test_fetch_retries_server_errors_with_backoff_then_succeeds():
    seen = {"n": 0}

    def flaky(request):
        seen["n"] += 1
        return httpx.Response(503) if seen["n"] < 3 else httpx.Response(200, content=b"ok")

    pauses: list = []
    assert fetch("https://x.example/rss", client({"https://x.example/rss": flaky}), pauses.append) == b"ok"
    assert seen["n"] == 3 and pauses == [0.5, 1.0]


def test_fetch_gives_up_after_the_last_attempt():
    from apps.news.parse import FeedError

    with pytest.raises(FeedError):
        fetch("https://x.example/rss", client({"https://x.example/rss": 500}), lambda s: None)


def test_fetch_refuses_http_big_feeds_and_http_redirects(settings):
    from apps.news.parse import FeedError

    with pytest.raises(FeedError):
        fetch("http://x.example/rss", client({}))
    settings.NEWS_MAX_BYTES = 10
    with pytest.raises(FeedError, match="too big"):
        fetch("https://x.example/rss", client({"https://x.example/rss": b"x" * 100}))
    hop = lambda request: httpx.Response(302, headers={"location": "http://evil.example/rss"})  # noqa: E731
    with pytest.raises(FeedError, match="non-https"):
        fetch("https://x.example/rss", client({"https://x.example/rss": hop}))


def test_ensure_pip_is_idempotent_and_keeps_the_bot_out_of_the_world():
    one, two = ensure_pip(), ensure_pip()
    assert one.pk == two.pk and Member.objects.filter(is_bot=True).count() == 1
    assert one.open_intro_slots == 0 and not one.allow_requests and not one.circuits_opt_in


def test_the_command_is_flag_gated(settings, capsys, monkeypatch):
    settings.FEATURES = "pulse:off"
    called = []
    monkeypatch.setattr("apps.news.management.commands.fetch_news.run_news", lambda: called.append(1) or {})
    call_command("fetch_news")
    assert called == [] and "skipped" in capsys.readouterr().out
