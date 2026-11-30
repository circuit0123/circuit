import pytest
from django.contrib.gis.geos import Point

from apps.startups import areas
from apps.startups.models import Neighbourhood, StartupMember
from tests.api.test_startups import nearby, pins

pytestmark = pytest.mark.django_db


def metres(lat1, lng1, lat2, lng2):
    return areas.haversine_km(lat1, lng1, lat2, lng2) * 1000


def test_the_exact_point_is_in_no_response(make_member, make_startup, client_for):
    s = make_startup("Exact", "exact.io", 13.0831, 80.2712)
    s.location = Point(80.2733, 13.0849, srid=4326)  # the office sits ~300 m from the neighbourhood centre
    s.save()
    areas.place(s, rows=list(Neighbourhood.objects.all()))
    c = client_for(make_member())
    exact = (13.0849, 80.2733)
    got = pins(nearby(c, radius_km=10))[0]
    assert got["area"] and (got["lat"], got["lng"]) != exact
    assert metres(got["lat"], got["lng"], *exact) > 5
    detail = c.get(f"/api/startups/{s.pk}").json()
    assert (detail["lat"], detail["lng"]) == (got["lat"], got["lng"]) and detail["area"] == got["area"]


def test_shrinking_the_map_box_around_the_exact_point_finds_nothing(make_member, make_startup, client_for):
    s = make_startup("Exact", "exact.io", 13.0831, 80.2712)
    s.location = Point(80.2760, 13.0870, srid=4326)
    s.save()
    areas.place(s, rows=list(Neighbourhood.objects.all()))
    s.refresh_from_db()
    assert s.public_location.coords != s.location.coords
    e = 0.0003  # a ~60 m box around the exact point
    lng, lat = s.location.x, s.location.y
    r = client_for(make_member()).get(
        f"/api/startups/map?min_lng={lng - e}&min_lat={lat - e}&max_lng={lng + e}&max_lat={lat + e}"
    )
    assert pins(r) == []


def test_distance_is_rounded_to_half_a_km(make_member, make_startup, client_for):
    make_startup("N", "n.io", 13.1000, 80.2707)
    out = pins(nearby(client_for(make_member()), radius_km=20))
    assert out[0]["distance_km"] * 2 == round(out[0]["distance_km"] * 2)


def test_a_startup_with_no_area_has_no_pin_but_is_still_found_by_search(make_member, make_startup, client_for):
    make_startup("Nowhere Labs", "nowhere.io", 13.0, 80.0, pin=False)
    c = client_for(make_member())
    assert pins(nearby(c, radius_km=100)) == []
    r = c.get("/api/search?q=Nowhere")
    assert r.status_code == 200
    hit = r.json()["startups"][0]
    assert hit["lat"] is None and hit["area"] is None


def test_unclaimed_shows_area_not_street_claimed_keeps_its_address(make_member, make_startup, client_for):
    listed = make_startup("Listed", "listed.io", address="3rd Floor, Baid Hi Tech Park, Taramani")
    founder = make_member(role="founder")
    claimed = make_startup("Claimed", "claimed.io", 13.09, 80.28, address="Plot 5, Guindy", claimed_by=founder)
    c = client_for(make_member())
    assert c.get(f"/api/startups/{listed.pk}").json()["address"] is None
    assert c.get(f"/api/startups/{claimed.pk}").json()["address"] == "Plot 5, Guindy"


def test_the_team_moving_the_pin_moves_the_public_pin(make_member, make_startup, client_for):
    founder = make_member(role="founder")
    s = make_startup("Mine", "mine.io", 13.0, 80.2, claimed_by=founder)
    StartupMember.objects.create(startup=s, member=founder)
    Neighbourhood.objects.create(city="Testville", name="Elsewhere", slug="elsewhere", centre=Point(80.30, 13.20, srid=4326))
    r = client_for(founder).patch(f"/api/startups/{s.pk}", {"lat": 13.201, "lng": 80.301}, content_type="application/json")
    assert r.status_code == 200, r.content
    s.refresh_from_db()
    assert s.neighbourhood.name == "Elsewhere"
    assert metres(s.public_location.y, s.public_location.x, 13.20, 80.30) <= areas.JITTER_M + 1
