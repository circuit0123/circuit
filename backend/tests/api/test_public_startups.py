"""GET /api/public/startups: the landing site's city map. Anonymous, company facts only, coarse pins (API 1.6.0)."""

import pytest
from django.contrib.gis.geos import Point
from django.utils import timezone

from apps.jobs.models import Job
from apps.startups import areas
from apps.startups.models import Neighbourhood

pytestmark = pytest.mark.django_db

KEYS = {"id", "name", "sector", "area", "hiring", "open_roles", "claimed", "logo", "website_domain", "lat", "lng"}


def get(client_for, city="Testville"):
    return client_for().get(f"/api/public/startups?city={city}")


def test_anonymous_gets_only_the_public_fields(client_for, make_startup):
    make_startup("Acme", "acme.io")
    r = get(client_for)
    assert r.status_code == 200
    assert r["Cache-Control"] == "public, max-age=300"
    assert [set(row) for row in r.json()] == [KEYS]


def test_hidden_unpinned_and_other_city_startups_are_left_out(client_for, make_startup):
    make_startup("Shown", "shown.io", 13.01, 80.01)
    make_startup("Hidden", "hidden.io", 13.02, 80.02, hidden_at=timezone.now())
    make_startup("No Pin", "nopin.io", 13.03, 80.03, pin=False)
    elsewhere = make_startup("Elsewhere", "elsewhere.io", 13.04, 80.04, pin=False)
    n = Neighbourhood.objects.create(city="Otherville", name="Far", slug="far", centre=Point(80.04, 13.04, srid=4326))
    areas.place(elsewhere, rows=[n])
    assert [row["name"] for row in get(client_for).json()] == ["Shown"]
    assert [row["name"] for row in get(client_for, "otherville").json()] == ["Elsewhere"]  # the city match ignores case


def test_an_unknown_city_is_an_empty_list_and_a_missing_city_is_refused(client_for):
    assert get(client_for, "Nowhere").json() == []
    assert client_for().get("/api/public/startups").status_code == 422
    assert client_for().get("/api/public/startups?city=" + "x" * 81).status_code == 422


def test_logo_only_for_claimed_and_domain_only_for_unclaimed(client_for, make_startup, make_member, monkeypatch):
    from apps.social import media

    monkeypatch.setattr(media, "small_urls", lambda folders: {f: "https://cdn.test/logo.webp" for f in folders})
    make_startup("Claimed", "claimed.io", 13.01, 80.01, claimed_by=make_member(), logo_path="startups/1")
    make_startup("Listed", "listed.io", 13.02, 80.02, logo_path="startups/2")
    rows = {row["name"]: row for row in get(client_for).json()}
    assert rows["Claimed"]["logo"] == "https://cdn.test/logo.webp" and rows["Claimed"]["website_domain"] is None
    assert rows["Listed"]["logo"] is None and rows["Listed"]["website_domain"] == "listed.io"
    assert rows["Claimed"]["claimed"] and not rows["Listed"]["claimed"]


def test_the_pin_is_coarse_never_the_exact_point(client_for, make_startup):
    s = make_startup("Exact", "exact.io", 13.0831, 80.2712)
    s.location = Point(80.2733, 13.0849, srid=4326)
    s.save()
    areas.place(s, rows=list(Neighbourhood.objects.all()))
    row = get(client_for).json()[0]
    assert (row["lat"], row["lng"]) != (13.0849, 80.2733)
    assert areas.haversine_km(row["lat"], row["lng"], 13.0849, 80.2733) * 1000 > 5
    assert row["area"]


def test_hiring_first_and_open_roles_counted(client_for, make_startup):
    make_startup("Aaa", "aaa.io", 13.01, 80.01)
    b = make_startup("Bbb", "bbb.io", 13.02, 80.02, hiring=True)
    Job.objects.create(startup=b, title="Intern", is_open=True)
    Job.objects.create(startup=b, title="Old", is_open=False)
    rows = get(client_for).json()
    assert [r["name"] for r in rows] == ["Bbb", "Aaa"]
    assert [r["open_roles"] for r in rows] == [1, 0] and rows[0]["hiring"]


def test_no_member_data_in_the_response(client_for, make_startup, make_member):
    founder = make_member(display_name="Secret Founder")
    make_startup("Acme", "acme.io", claimed_by=founder, view_count=77)
    body = get(client_for).content.decode()
    assert "Secret Founder" not in body and "77" not in body and "view_count" not in body and "careers" not in body


def test_the_second_call_is_served_from_the_cache(client_for, make_startup):
    make_startup("Acme", "acme.io")
    first = get(client_for).json()
    make_startup("Later", "later.io", 13.5, 80.5)
    assert get(client_for).json() == first  # still the cached list


def test_it_answers_when_redis_is_down(client_for, make_startup):
    from core import cache as cache_module

    class Down(cache_module.Cache):
        def _safe(self, op, fn, default=None):
            return default

    cache_module.set_cache(Down(None))
    make_startup("Acme", "acme.io")
    assert [r["name"] for r in get(client_for).json()] == ["Acme"]


def test_it_is_rate_limited_per_address(client_for, settings):
    settings.RATE_LIMITS = {**settings.RATE_LIMITS, "public_startups": (2, 3600)}
    assert [get(client_for).status_code for _ in range(3)] == [200, 200, 429]


def test_it_stays_open_while_the_beta_is_on_and_to_a_suspended_visitor(client_for, make_startup, settings):
    settings.BETA_MODE = True
    make_startup("Acme", "acme.io")
    assert get(client_for).status_code == 200
    assert client_for().get("/api/public/startups?city=Testville", HTTP_AUTHORIZATION="Bearer not-a-token").status_code == 200
