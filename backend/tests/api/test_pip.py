"""pip, the news bot (Stage R Phase 13): it shows in everyone's Pulse, and nowhere that treats it as a person."""

import pytest
from django.contrib.gis.geos import Point
from django.utils import timezone

from apps.events.models import Event
from apps.moderation.models import Report
from apps.news.models import NewsFeed, NewsItem
from apps.news.services import ensure_pip
from apps.notifications.models import Notification
from apps.social.drop import build_all
from apps.social.models import DailyDrop, Post

pytestmark = pytest.mark.django_db


@pytest.fixture
def pip_post(make_post):
    pip = ensure_pip()
    post = make_post(pip, body="Seed round closes", link="https://wire.example/1")
    feed = NewsFeed.objects.create(name="The Wire", url="https://wire.example/rss")
    NewsItem.objects.create(feed=feed, link=post.link, title=post.body, post=post)
    return pip, post


def test_pip_posts_reach_a_member_with_no_connections_and_say_where_they_came_from(make_member, pip_post, client_for):
    pip, post = pip_post
    me = make_member("student", display_name="Me")
    items = client_for(me).get("/api/pulse").json()["items"]
    (row,) = [i["post"] for i in items if i["kind"] == "post"]
    assert row["id"] == post.pk and row["source"] == "The Wire" and row["link"] == "https://wire.example/1"
    assert row["author"]["is_bot"] is True and row["author"]["display_name"] == "pip"


def test_an_under_18_sees_pip_too(make_member, pip_post, client_for):
    kid = make_member("student", is_minor=True, display_name="Kid")
    items = client_for(kid).get("/api/pulse").json()["items"]
    assert [i["post"]["author"]["is_bot"] for i in items if i["kind"] == "post"] == [True]


def test_a_member_post_has_no_source_and_is_not_a_bot(make_member, make_post, connect, client_for):
    me, friend = make_member("student"), make_member("founder", display_name="Friend")
    connect(me, friend)
    make_post(friend, body="Shipped")
    (row,) = [i["post"] for i in client_for(me).get("/api/pulse").json()["items"] if i["kind"] == "post"]
    assert row["source"] is None and row["author"]["is_bot"] is False


def test_blocking_pip_hides_its_posts(make_member, pip_post, block, client_for):
    pip, _ = pip_post
    me = make_member("student")
    block(me, pip)
    assert [i for i in client_for(me).get("/api/pulse").json()["items"] if i["kind"] == "post"] == []


def test_pip_has_no_profile_and_cannot_be_reached(make_member, pip_post, client_for):
    pip, _ = pip_post
    me = make_member("student", display_name="Me")
    client = client_for(me)
    assert client.get(f"/api/members/{pip.pk}").status_code == 404
    assert client.post("/api/intros", {"target_id": pip.pk, "message": "hi"}).status_code in (403, 404, 422)
    assert client.post("/api/conversations", {"member_id": pip.pk, "body": "hi"}).status_code in (403, 404, 422)
    assert client.get("/api/search", {"q": "pip"}).json()["people"] == []


def test_pip_is_never_matched_dropped_or_counted(make_member, pip_post, client_for):
    from apps.dashboard.services import org_members
    from apps.matching import services as matching

    pip, _ = pip_post
    me = make_member("student", display_name="Me", location=Point(80.27, 13.08, srid=4326), city="Chennai")
    assert pip.pk not in matching.load_world(timezone.now()).members
    build_all()
    assert not DailyDrop.objects.filter(member=pip).exists()
    assert not any(pip.pk in (d.candidates or []) for d in DailyDrop.objects.filter(member=me))
    assert not org_members(0).filter(pk=pip.pk).exists()


def test_members_can_mark_a_pip_post_helpful_but_nothing_else(make_member, pip_post, client_for):
    _, post = pip_post
    client = client_for(make_member("student"))
    assert client.put(f"/api/posts/{post.pk}/reactions/helpful").status_code in (200, 201, 204)
    for kind in ("intro_me", "lets_talk"):
        r = client.put(f"/api/posts/{post.pk}/reactions/{kind}")
        assert r.status_code == 422 and r.json()["error"]["code"] == "not_allowed"
    assert Event.objects.filter(type="reaction.added").count() == 1


def test_a_reply_to_pip_works_and_notifies_nobody(make_member, pip_post, client_for):
    pip, post = pip_post
    r = client_for(make_member("student")).post(f"/api/posts/{post.pk}/replies", {"body": "Good read"})
    assert r.status_code == 201
    assert not Notification.objects.filter(member=pip).exists()


def test_a_pip_post_can_be_reported(make_member, pip_post, client_for):
    _, post = pip_post
    r = client_for(make_member("student")).post("/api/reports", {"target_type": "post", "target_id": post.pk, "reason": "Spam"})
    assert r.status_code in (200, 201)
    assert Report.objects.filter(target_id=post.pk).exists()


def test_a_super_admin_adding_a_feed_is_audit_logged(rf):
    from django.contrib import admin
    from django.contrib.auth import get_user_model

    from apps.moderation.models import AuditLog
    from apps.news.admin import NewsFeedAdmin, NewsFeedForm

    staff = get_user_model().objects.create_user("staff", password="x", is_staff=True)
    request = rf.post("/")
    request.user = staff
    form = NewsFeedForm({"name": "Wire", "url": "https://wire.example/rss", "active": True})
    assert form.is_valid()
    NewsFeedAdmin(NewsFeed, admin.site).save_model(request, form.instance, form, change=False)
    feed = NewsFeed.objects.get()
    assert feed.added_by == staff
    assert AuditLog.objects.filter(target_type="news.newsfeed", target_id=str(feed.pk), action="create").exists()


def test_the_feed_form_refuses_plain_http():
    from apps.news.admin import NewsFeedForm

    form = NewsFeedForm({"name": "Wire", "url": "http://wire.example/rss", "active": True})
    assert not form.is_valid() and "https://" in str(form.errors)
    assert NewsFeedForm({"name": "Wire", "url": "https://wire.example/rss", "active": True}).is_valid()


def test_the_post_count_is_unchanged_by_reading_pulse(make_member, pip_post, client_for):
    before = Post.objects.count()
    client_for(make_member("student")).get("/api/pulse")
    assert Post.objects.count() == before
