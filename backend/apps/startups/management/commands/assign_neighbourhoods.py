import csv
from collections import Counter
from pathlib import Path

from django.conf import settings
from django.contrib.gis.geos import Point
from django.core.management.base import CommandError
from django.utils.text import slugify

from apps.startups import areas
from apps.startups.models import Neighbourhood, Startup
from core.jobs import JobCommand

DEFAULT_FILE = Path(settings.BASE_DIR) / "data" / "neighbourhoods.csv"


class Command(JobCommand):
    help = (
        "Load neighbourhood centres (city,name,lat,lng; OpenStreetMap, ODbL) and give every startup its area and public pin. "
        "Safe to run again."
    )

    def add_arguments(self, parser):
        parser.add_argument("--file", type=Path, default=DEFAULT_FILE)

    def handle(self, *args, **options):
        self.file = options["file"]
        super().handle(*args, **options)

    def run(self) -> dict:
        file = self.file
        if file.exists():
            with open(file, encoding="utf-8-sig", newline="") as f:
                for r in csv.DictReader(f):
                    Neighbourhood.objects.update_or_create(
                        city=r["city"].strip(), slug=slugify(r["name"]),
                        defaults={"name": r["name"].strip(), "centre": Point(float(r["lng"]), float(r["lat"]), srid=4326)},
                    )  # fmt: skip
        elif not Neighbourhood.objects.exists():
            raise CommandError(f"No such file: {file}, and no neighbourhoods in the database")
        by_city: dict[str, list[Neighbourhood]] = {}
        for n in Neighbourhood.objects.all():
            by_city.setdefault(n.city.lower(), []).append(n)
        everything = [n for rows in by_city.values() for n in rows]
        pinned: Counter[str] = Counter()
        unpinned: Counter[str] = Counter()
        for s in Startup.objects.filter(hidden_at__isnull=True).iterator():
            d = s.details if isinstance(s.details, dict) else {}
            hint, city = d.get("neighbourhood", ""), str(d.get("city", "")).lower()
            ok = areas.place(s, hint, rows=by_city.get(city, everything))
            (pinned if ok else unpinned)[city or "unknown city"] += 1
        self.by_city = {c: (pinned[c], unpinned[c]) for c in sorted(set(pinned) | set(unpinned))}
        return {"neighbourhoods": Neighbourhood.objects.count(), "pinned": sum(pinned.values()), "no_pin": sum(unpinned.values())}

    def summary(self, result: dict) -> str:
        lines = [
            f"{result['neighbourhoods']} neighbourhoods. Startups with a public pin: {result['pinned']}, without: {result['no_pin']}"
        ]
        lines += [f"  {c}: pinned {p}, no pin {n}" for c, (p, n) in self.by_city.items()]
        return "\n".join(lines)
