from core.schemas import PersonOut, person


class AuthorOut(PersonOut):
    headline: str
    city: str
    is_bot: bool = False  # a Circuit-run account (pip): no profile, no intros, no messages


def author(m) -> dict:
    return {**person(m), "headline": (m.bio or "").strip()[:140], "city": m.city, "is_bot": m.is_bot}
