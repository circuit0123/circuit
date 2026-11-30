"""One-off load of researched startups from a CSV as unclaimed, visible profiles (F3). Safe to run again."""

import csv
import difflib
from collections import Counter
from collections.abc import Callable
from pathlib import Path
from urllib.parse import urlparse

from django.contrib.gis.geos import Point
from django.db import transaction

from apps.events.services import record
from apps.startups import areas
from apps.startups.geocode import MAX_KM_FROM_CITY, km_between
from apps.startups.models import Startup
from core.cities import CITIES
from seed.data import SECTORS

REQUIRED = ("name", "website_domain", "city", "address", "address_note", "description", "sector", "stage", "hiring", "confidence")
DETAIL_COLUMNS = (
    "careers_url",
    "funding_evidence",
    "address_source",
    "address_note",
    "needs_check",
    "scraped_from",
    "scraped_at",
    "city",
    "neighbourhood",
    "area_basis",
    "notes",
    "open_roles_count",
)
CONFIDENCE = {"high": 0.9, "medium": 0.6, "low": 0.3}
NEW_REQUIRED = ("name", "website", "city", "neighbourhood", "office_address_public", "one_line", "sector", "stage", "hiring")
CITY_CENTRES = {name.lower(): (lat, lng) for name, lat, lng in CITIES}

# CSV sector word -> one of our fixed sectors (seed.data.SECTORS)
SECTOR_MAP = {
    **{s: s for s in SECTORS},
    "ai": "deeptech", "spacetech": "deeptech", "climate": "cleantech", "mobility": "logistics",
    "ecommerce": "d2c", "consumer": "d2c", "foodtech": "d2c", "media": "d2c", "gaming": "d2c",
    "proptech": "saas", "hrtech": "saas", "legaltech": "saas", "traveltech": "saas",
    # words from the Nov 2026 research file (incubator directories use their own labels)
    "healthcare & biotech": "healthtech", "healthcare": "healthtech", "medtech": "healthtech", "biotech / health / agri (bbc cohort)": "biotech",
    "ai & data science": "deeptech", "sensors, photonics & electronic systems": "deeptech", "semiconductor & vlsi": "deeptech",
    "robotics & automation": "deeptech", "space & aerospace": "deeptech", "space tech": "deeptech", "quantum technology": "deeptech",
    "immersive technologies & xr": "deeptech", "communications & networking": "deeptech", "cybersecurity": "deeptech",
    "autonomous navigation / mobility (tihan ecosystem)": "deeptech", "materials & manufacturing": "deeptech",
    "energy & cleantech": "cleantech", "clean tech": "cleantech", "construction & built environment": "cleantech",
    "mobility & transport": "logistics", "education": "edtech", "edtech & skilling": "edtech", "agritech & foodtech": "agritech",
    "fintech applications": "fintech", "fintech & financial services": "fintech", "wealth tech": "fintech", "insurtech": "fintech",
    "lending": "fintech", "banking services": "fintech", "b2b / fintech": "fintech", "b2b / finance": "fintech",
    "3d bioprinting": "biotech", "precision medicine": "biotech", "healthcare / life sciences": "healthtech", "healthcare it": "healthtech",
    "aerospace": "deeptech", "aerospace / defence": "deeptech", "ai / communications": "deeptech", "ai / robotics": "deeptech",
    "radar / semiconductors": "deeptech", "semiconductors": "deeptech", "telecom / space tech": "deeptech", "industrial ai": "deeptech",
    "industrials / robotics": "deeptech", "xr / industrial": "deeptech", "government": "saas", "industrial safety": "deeptech",
    "energy": "cleantech", "energy / power electronics": "cleantech", "energy storage": "cleantech", "renewable energy": "cleantech",
    "water tech": "cleantech", "climate / ev": "cleantech", "electric vehicles": "cleantech", "construction / interiors": "cleantech",
    "construction materials": "cleantech", "consumer / logistics": "logistics", "consumer / mobility": "logistics",
    "b2b / automotive": "logistics", "b2b / operations": "logistics", "b2b / infrastructure": "saas", "b2b / manufacturing": "saas",
    "b2b / ai": "saas", "b2b / product": "saas", "b2b / developer tools": "saas", "b2b / identity": "saas", "b2b / marketing": "saas",
    "b2b / recruiting": "saas", "b2b / retail": "saas", "b2b / e-commerce": "d2c", "b2b / food tech": "d2c", "hr tech": "saas",
    "real estate": "saas", "real estate / marketplace": "saas", "fintech / proptech": "fintech", "fintech / web3": "fintech",
    "fintech / insurance": "fintech", "consumer / fintech": "fintech", "b2b / insurance": "fintech", "embedded finance": "fintech",
    "p2p lending": "fintech", "payments": "fintech", "savings platforms": "fintech",
    "b2b": "saas", "b2b / productivity": "saas", "b2b / sales": "saas", "b2b / hr": "saas", "technology enablers": "saas",
}  # fmt: skip

Geocoder = Callable[[str], tuple[float, float] | None]


def map_sector(word: str, unknown: dict[str, str]) -> str:
    word = word.strip().lower()
    if word in SECTOR_MAP:
        return SECTOR_MAP[word]
    close = difflib.get_close_matches(word, list(SECTORS), n=1, cutoff=0.0)
    unknown[word] = close[0]
    return close[0]


def wants_pin(row: dict) -> bool:
    return bool(row["address"].strip()) and "area only" not in row["address_note"].lower()


def _host(url: str) -> str:
    url = url.strip()
    if not url:
        return ""
    return (urlparse(url if "://" in url else f"http://{url}").hostname or "").lower().removeprefix("www.")


# A row with no address and no neighbourhood takes the area of the incubator campus whose directory lists it (source_url host).
# It says "listed with <campus>", not "office here": details["area_basis"] records it. Y Combinator rows have no campus: no pin.
CAMPUS_AREA = {
    "respark.iitm.ac.in": ("Chennai", "Taramani"),
    "cie.iiit.ac.in": ("Hyderabad", "Gachibowli"),
    "tihan.iith.ac.in": ("Hyderabad", "Kandi"),
    "www.t-hub.co": ("Hyderabad", "Raidurg"),
    "www.fsid-iisc.in": ("Bengaluru", "Sadashivanagar"),
    "bioinnovationcentre.com": ("Bengaluru", "Electronic City"),
    "nsrcel.org": ("Bengaluru", "Bannerghatta Road"),
}


def _from_research_file(r: dict) -> dict:
    """The Nov 2026 research file has its own columns; give it the shape the loader already knows."""
    campus_city, campus_area = CAMPUS_AREA.get(urlparse(r["source_url"]).hostname or "", ("", ""))
    from_campus = bool(campus_area) and not r["neighbourhood"] and not r["office_address_public"]
    return {
        "name": r["name"], "website_domain": _host(r["website"]), "city": r["city"] or (campus_city if from_campus else ""), "area_basis": "incubator listing" if from_campus else "", "address": r["office_address_public"],
        "address_note": "", "description": r["one_line"], "sector": r["sector"],
        "stage": "" if r["stage"].lower() == "unknown" else r["stage"],
        "hiring": "true" if r["hiring"].lower() == "yes" else "false", "careers_url": r["careers_url"],
        "confidence": r["confidence"], "scraped_from": r["source_url"], "scraped_at": r["last_checked"],
        "neighbourhood": campus_area if from_campus else r["neighbourhood"], "notes": r["notes"], "open_roles_count": r["open_roles_count"],
    }  # fmt: skip


def read_rows(path: Path) -> list[dict]:
    with open(path, encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        fields = reader.fieldnames or []
        new_format = "website" in fields and "website_domain" not in fields
        missing = [c for c in (NEW_REQUIRED if new_format else REQUIRED) if c not in fields]
        if missing:
            raise ValueError(f"CSV is missing columns: {', '.join(missing)}")
        rows = [{k: (v or "").strip() for k, v in r.items() if k} for r in reader]
        return [_from_research_file(r) for r in rows] if new_format else rows


def load(path: Path, geocode: Geocoder, dry_run: bool = False) -> dict:
    rows = read_rows(path)
    skipped = [r for r in rows if not r["website_domain"]]  # no domain: nobody could ever claim it, so it is not loaded
    rows = [r for r in rows if r["website_domain"]]
    out = {
        "created": 0,
        "updated": 0,
        "claimed": 0,
        "other_source": 0,
        "unchanged": 0,
        "pins": 0,
        "no_pin": 0,
        "no_address": 0,
        "misses": 0,
        "no_website": 0,
        "placed": 0,
    }
    sectors: Counter[tuple[str, str]] = Counter()
    unknown: dict[str, str] = {}
    with transaction.atomic():
        for row in rows:
            sector = map_sector(row["sector"], unknown)
            sectors[(row["sector"].lower(), sector)] += 1
            _load_row(row, sector, geocode, out)
            s = Startup.objects.filter(website_domain=row["website_domain"].lower()).first()
            if s and not s.claimed_by_id and areas.place(s, row.get("neighbourhood", ""), row["city"]):
                out["placed"] += 1
        if dry_run:
            transaction.set_rollback(True)
    out["no_website"] = len(skipped)
    return {**out, "sectors": sectors, "unknown_sectors": unknown, "rows": len(rows) + len(skipped), "skipped_rows": skipped}


def _point(row: dict, geocode: Geocoder, out: dict) -> Point | None:
    """Never invent a pin: no address / area only -> none; a far-away hit -> none."""
    if not wants_pin(row):
        out["no_address"] += 1
        return None
    hit = geocode(row["address"])
    centre = CITY_CENTRES.get(row["city"].lower())
    if hit is None or (centre and km_between(centre, hit) > MAX_KM_FROM_CITY):
        out["misses"] += 1
        return None
    out["pins"] += 1
    return Point(hit[1], hit[0], srid=4326)


def _load_row(row: dict, sector: str, geocode: Geocoder, out: dict) -> None:
    domain = row["website_domain"].lower()
    existing = Startup.objects.filter(website_domain=domain).first()
    if existing and existing.claimed_by_id:
        out["claimed"] += 1
        return
    if existing and existing.source != Startup.Source.CRAWLER:
        out["other_source"] += 1
        return
    wanted = {
        "name": row["name"], "description": row["description"], "sector": sector, "stage": row["stage"],
        "hiring": row["hiring"].lower() == "true", "confidence": CONFIDENCE.get(row["confidence"].lower(), 0.6),
        "details": {c: row[c] for c in DETAIL_COLUMNS if row.get(c)},
    }  # fmt: skip
    if existing is None:
        point = _point(row, geocode, out)
        s = Startup.objects.create(
            website_domain=domain, source=Startup.Source.CRAWLER, address=row["address"], location=point, **wanted
        )
        record(
            "startup.created", target_type="startup", target_id=s.pk, sector=sector, city=row["city"], has_pin=point is not None
        )
        out["created"] += 1
        return
    changed = [f for f, v in wanted.items() if getattr(existing, f) != v]
    for f in changed:
        setattr(existing, f, wanted[f])
    if not existing.location and existing.address in ("", row["address"]):  # a pin or address set by a person is never replaced
        point = _point(row, geocode, out)
        if point:
            existing.location, existing.address = point, row["address"]
            changed += ["location", "address"]
    if changed:
        existing.save(update_fields=changed)
        out["updated"] += 1
    else:
        out["unchanged"] += 1
