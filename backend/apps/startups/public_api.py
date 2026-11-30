from django.http import HttpResponse
from ninja import Query, Router, Schema
from pydantic import Field

from apps.startups import services
from core.ratelimit import check_rate, ip_key

router = Router()


class PublicStartupOut(Schema):
    id: int
    name: str
    sector: str
    area: str | None
    hiring: bool
    open_roles: int
    claimed: bool
    logo: str | None  # signed link; claimed startups only
    website_domain: str | None  # unclaimed startups only (the landing page draws their logo from it)
    lat: float  # the neighbourhood's centre plus a small fixed offset, never the exact point
    lng: float


class PublicStartupsParams(Schema):
    city: str = Field(min_length=1, max_length=80)


@router.get(
    "/startups",
    auth=None,
    response=list[PublicStartupOut],
    summary="A city's startups, for the public map",
    description="Public, for the landing site's city map. No account needed. Company facts only at the coarse public pin: no member "
    "data, founders, view counts or exact addresses. Hidden startups and startups with no area are left out; an unknown city gives "
    "an empty list. Hiring first, then by name, at most 500. Cached for 5 minutes. Rate limited per address.",
)
def public_startups(request, response: HttpResponse, params: PublicStartupsParams = Query(...)):
    check_rate(ip_key(request), "public_startups")
    response["Cache-Control"] = f"public, max-age={services.PUBLIC_TTL}"
    return services.public_city(params.city.strip())
