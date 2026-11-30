"""Neighbourhoods and coarse public pins (Stage R, phase 5).

A startup's exact point never leaves the server. Members see `public_location`: the centre of its neighbourhood plus a small
jitter that is fixed per startup (so pins don't stack and don't move between requests). No neighbourhood means no public pin;
we never invent a place.
"""

import hashlib
import math
import re
from collections.abc import Iterable

from django.conf import settings
from django.contrib.gis.geos import Point

from apps.startups.models import Neighbourhood, Startup

JITTER_M = 250
EARTH_KM = 6371.0088


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lng2 - lng1) / 2) ** 2
    return 2 * EARTH_KM * math.asin(math.sqrt(a))


def nearest(point: Point, rows: Iterable[Neighbourhood], max_km: float) -> Neighbourhood | None:
    """The closest neighbourhood centre within max_km, or None."""
    best, best_km = None, max_km
    for n in rows:
        km = haversine_km(point.y, point.x, n.centre.y, n.centre.x)
        if km <= best_km:
            best, best_km = n, km
    return best


def jitter(startup_id: int) -> tuple[float, float]:
    """(north, east) offset in metres, stable per startup id, at most JITTER_M from the centre."""
    h = hashlib.sha256(f"pin:{startup_id}".encode()).digest()
    angle = int.from_bytes(h[:4], "big") / 2**32 * 2 * math.pi
    radius = (0.3 + 0.7 * int.from_bytes(h[4:8], "big") / 2**32) * JITTER_M
    return radius * math.sin(angle), radius * math.cos(angle)


def public_point(centre: Point, startup_id: int) -> Point:
    north, east = jitter(startup_id)
    dlat = north / 111_320.0
    dlng = east / (111_320.0 * max(math.cos(math.radians(centre.y)), 0.01))
    return Point(centre.x + dlng, centre.y + dlat, srid=4326)


def _norm(s: str) -> str:
    s = " ".join(s.lower().replace(".", "").split())
    while (t := re.sub(r"\b([a-z]) (?=[a-z]\b)", r"\1", s)) != s:  # "J. P. Nagar" and "JP Nagar" are the same place
        s = t
    return s


def place(startup: Startup, hint: str = "", city: str = "", rows: list[Neighbourhood] | None = None) -> bool:
    """Set the startup's neighbourhood and public pin. `hint` is a neighbourhood name from a research file (it wins over distance).

    Saves only when something changed. Returns True when the startup now has a public pin.
    """
    if rows is None:
        rows = list(Neighbourhood.objects.filter(city__iexact=city) if city else Neighbourhood.objects.all())
    found: Neighbourhood | None = None
    if hint:
        found = next((n for n in rows if _norm(n.name) == _norm(hint)), None)
    if found is None and startup.address:  # "Koramangala, Bengaluru": the address names the area
        text = f" {_norm(startup.address)} "
        named = [n for n in rows if f" {_norm(n.name)} " in text.replace(",", " ")]
        found = max(named, key=lambda n: len(n.name), default=None)
    if found is None and startup.location is not None:
        found = nearest(startup.location, rows, float(settings.NEIGHBOURHOOD_MAX_KM))
    pub = public_point(found.centre, startup.pk) if found else None
    new_id = found.pk if found else None
    if (
        startup.neighbourhood_id != new_id
        or (startup.public_location and pub and startup.public_location.coords != pub.coords)
        or ((startup.public_location is None) != (pub is None))
    ):
        startup.neighbourhood_id, startup.public_location = new_id, pub
        startup.save(update_fields=["neighbourhood", "public_location"])
    return pub is not None
