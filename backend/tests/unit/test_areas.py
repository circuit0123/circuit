import csv
import math

import pytest
from django.contrib.gis.geos import Point
from django.core.management import call_command

from apps.startups import areas
from apps.startups.management.commands.load_startups import Command
from apps.startups.models import Neighbourhood, Startup

pytestmark = pytest.mark.django_db


def hood(name, lat, lng, city="Chennai"):
    return Neighbourhood.objects.create(
        city=city, name=name, slug=name.lower().replace(" ", "-"), centre=Point(lng, lat, srid=4326)
    )


def startup(domain="a.io", lat=13.0, lng=80.2, **kw):
    loc = Point(lng, lat, srid=4326) if lat is not None else None
    return Startup.objects.create(name=domain, website_domain=domain, location=loc, **kw)


def metres(a, b):
    return areas.haversine_km(a.y, a.x, b.y, b.x) * 1000


def test_nearest_picks_the_closest_centre_within_range():
    a, b = hood("A", 13.00, 80.20), hood("B", 13.02, 80.20)
    assert areas.nearest(Point(80.2, 13.015, srid=4326), [a, b], 3) == b
    assert areas.nearest(Point(80.2, 13.10, srid=4326), [a, b], 3) is None  # ~8 km from both


def test_jitter_is_stable_and_at_most_250_m():
    assert areas.jitter(7) == areas.jitter(7) and areas.jitter(7) != areas.jitter(8)
    centre = Point(80.2, 13.0, srid=4326)
    for i in range(1, 200):
        assert metres(centre, areas.public_point(centre, i)) <= areas.JITTER_M + 1
        n, e = areas.jitter(i)
        assert math.hypot(n, e) <= areas.JITTER_M + 1e-6


def test_place_sets_area_and_a_pin_that_is_not_the_exact_point():
    n = hood("Guindy", 13.0, 80.2)
    s = startup(lat=13.001, lng=80.201)
    assert areas.place(s) is True
    s.refresh_from_db()
    assert s.neighbourhood == n and s.public_location is not None
    assert s.public_location.coords != s.location.coords
    assert metres(s.public_location, n.centre) <= areas.JITTER_M + 1


def test_a_startup_with_no_centre_in_range_gets_no_pin():
    hood("Guindy", 13.0, 80.2)
    s = startup(lat=13.5, lng=80.2)
    assert areas.place(s) is False
    s.refresh_from_db()
    assert s.neighbourhood is None and s.public_location is None


def test_a_name_from_the_file_beats_distance_and_works_without_an_exact_point():
    hood("Guindy", 13.0, 80.2)
    far = hood("Taramani", 12.98, 80.24)
    s = startup(lat=None)
    assert areas.place(s, hint="taramani", city="Chennai") is True
    s.refresh_from_db()
    assert s.neighbourhood == far and s.location is None


def test_place_is_idempotent_and_follows_a_moved_pin(django_assert_num_queries):
    hood("Guindy", 13.0, 80.2)
    other = hood("Adyar", 13.2, 80.3)
    s = startup()
    areas.place(s)
    first = s.public_location.coords
    rows = list(Neighbourhood.objects.all())
    with django_assert_num_queries(0):  # nothing changed: no save
        areas.place(s, rows=rows)
    s.location = Point(80.3, 13.2, srid=4326)
    areas.place(s)
    assert s.neighbourhood == other and s.public_location.coords != first


def test_assign_neighbourhoods_command_loads_the_csv_and_places_everyone(tmp_path, capsys):
    f = tmp_path / "n.csv"
    with open(f, "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerows([("city", "name", "lat", "lng"), ("Chennai", "Guindy", 13.0, 80.2)])
    startup("a.io", 13.001, 80.2)
    startup("b.io", 14.0, 80.2)
    call_command("assign_neighbourhoods", "--file", str(f))
    call_command("assign_neighbourhoods", "--file", str(f))  # again: same result
    assert Neighbourhood.objects.count() == 1
    assert Startup.objects.filter(public_location__isnull=False).count() == 1
    assert "pinned" in capsys.readouterr().out


def test_research_file_loads_skips_no_website_and_keeps_the_old_address(tmp_path):
    hood("Taramani", 12.99, 80.24)
    cols = ["name", "website", "city", "neighbourhood", "office_address_public", "one_line", "sector", "stage", "source_url",
            "careers_url", "ats", "ats_token", "hiring", "open_roles_count", "last_checked", "confidence", "notes"]  # fmt: skip
    base = dict.fromkeys(cols, "") | {
        "city": "Chennai",
        "stage": "Unknown",
        "hiring": "unknown",
        "confidence": "low",
        "sector": "Fintech",
    }
    rows = [
        base | {"name": "Alpha", "website": "https://www.alpha.in/x", "neighbourhood": "Taramani", "hiring": "yes"},
        base | {"name": "NoSite", "website": ""},
    ]
    p = tmp_path / "new.csv"
    with open(p, "w", newline="") as f:
        w = csv.DictWriter(f, cols)
        w.writeheader()
        w.writerows(rows)

    class Geo:
        def lookup(self, a):
            return None

    Command.geocoder = Geo()
    try:
        call_command("load_startups", str(p))
    finally:
        Command.geocoder = None
    s = Startup.objects.get(website_domain="alpha.in")
    assert s.hiring is True and s.stage == "" and s.confidence == 0.3 and s.sector == "fintech"
    assert s.neighbourhood and s.neighbourhood.name == "Taramani" and s.public_location is not None and s.location is None
    assert not Startup.objects.filter(name="NoSite").exists()
    assert "NoSite" in (tmp_path / "new_skipped.csv").read_text()


def test_an_address_that_names_the_area_places_the_startup_without_an_exact_point():
    hood("JP Nagar", 12.9063, 77.5857, city="Bengaluru")
    hood("Adugodi", 12.9427, 77.6074, city="Bengaluru")
    s = startup(lat=None, address="1119, 25th Main Road, TMC Layout, J. P. Nagar, Bengaluru 560078")
    assert areas.place(s) is True
    s.refresh_from_db()
    assert s.neighbourhood.name == "JP Nagar"
    assert areas.place(startup("b.io", lat=None, address="Somewhere else, Bengaluru")) is False


def test_a_listing_with_no_address_takes_its_incubator_campus_and_says_so(tmp_path):
    hood("Taramani", 12.99, 80.24)
    cols = ["name", "website", "city", "neighbourhood", "office_address_public", "one_line", "sector", "stage", "source_url",
            "careers_url", "ats", "ats_token", "hiring", "open_roles_count", "last_checked", "confidence", "notes"]  # fmt: skip
    base = dict.fromkeys(cols, "") | {
        "city": "Chennai",
        "sector": "Fintech",
        "stage": "Unknown",
        "hiring": "no",
        "confidence": "high",
    }
    rows = [
        base | {"name": "Listed", "website": "https://listed.in", "source_url": "https://respark.iitm.ac.in/x"},
        base | {"name": "Yc", "website": "https://yc.in", "source_url": "https://www.ycombinator.com/companies/x"},
    ]
    p = tmp_path / "c.csv"
    with open(p, "w", newline="") as f:
        w = csv.DictWriter(f, cols)
        w.writeheader()
        w.writerows(rows)

    class Geo:
        def lookup(self, a):
            return None

    Command.geocoder = Geo()
    try:
        call_command("load_startups", str(p))
    finally:
        Command.geocoder = None
    listed = Startup.objects.get(website_domain="listed.in")
    assert listed.neighbourhood.name == "Taramani" and listed.details["area_basis"] == "incubator listing"
    assert Startup.objects.get(website_domain="yc.in").public_location is None
