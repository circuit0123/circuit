"""RSS 2.0 and Atom headlines, read with the standard library only.

Only a title, a link and a date are kept: never the article text or images. Feeds that carry a DOCTYPE or entity
declarations are refused outright, which closes the XML entity-expansion attacks (billion laughs and friends).
"""

import re
import xml.etree.ElementTree as ET
from dataclasses import dataclass
from datetime import UTC, datetime
from email.utils import parsedate_to_datetime
from urllib.parse import urlsplit

TITLE_MAX = 280
_TAGS = re.compile(r"<[^>]*>")
_SPACE = re.compile(r"\s+")
ATOM = "{http://www.w3.org/2005/Atom}"


class FeedError(Exception):
    """The feed could not be read. The message is short and safe to show an admin."""


@dataclass(frozen=True)
class Entry:
    title: str
    link: str
    published_at: datetime | None


def clean_title(raw: str) -> str:
    text = _SPACE.sub(" ", _TAGS.sub("", raw)).strip()
    return text if len(text) <= TITLE_MAX else text[: TITLE_MAX - 1].rstrip() + "…"


def clean_link(raw: str) -> str:
    link = raw.strip()
    parts = urlsplit(link)
    return link if parts.scheme in ("http", "https") and parts.netloc and len(link) <= 500 else ""


def _date(raw: str | None) -> datetime | None:
    if not raw or not raw.strip():
        return None
    raw = raw.strip()
    try:
        when = parsedate_to_datetime(raw)  # RSS: RFC 822
    except (TypeError, ValueError, IndexError):
        try:
            when = datetime.fromisoformat(raw.replace("Z", "+00:00"))  # Atom: RFC 3339
        except ValueError:
            return None
    return when if when.tzinfo else when.replace(tzinfo=UTC)


def _text(node: ET.Element | None) -> str:
    return "".join(node.itertext()) if node is not None else ""


def parse_feed(data: bytes) -> list[Entry]:
    head = data[:4096].lower()
    if b"<!doctype" in head or b"<!entity" in data.lower():
        raise FeedError("feed has a DOCTYPE or entity declaration")
    try:
        root = ET.fromstring(data)
    except ET.ParseError as exc:
        raise FeedError("feed is not valid XML") from exc
    entries: list[Entry] = []
    if root.tag == "rss" or root.tag.endswith("}RDF"):
        for item in root.iter("item"):
            link = clean_link(_text(item.find("link")))
            entries.append(Entry(clean_title(_text(item.find("title"))), link, _date(_text(item.find("pubDate")))))
    elif root.tag == f"{ATOM}feed":
        for item in root.findall(f"{ATOM}entry"):
            href = ""
            for ln in item.findall(f"{ATOM}link"):
                if ln.get("rel", "alternate") == "alternate" and ln.get("href"):
                    href = ln.get("href", "")
                    break
            stamp = _text(item.find(f"{ATOM}published")) or _text(item.find(f"{ATOM}updated"))
            entries.append(Entry(clean_title(_text(item.find(f"{ATOM}title"))), clean_link(href), _date(stamp)))
    else:
        raise FeedError("not an RSS or Atom feed")
    return [e for e in entries if e.title and e.link]
