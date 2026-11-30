import pytest

from apps.news.parse import FeedError, parse_feed

RSS = b"""<?xml version="1.0"?><rss version="2.0"><channel><title>Wire</title>
<item><title>  Seed round &lt;b&gt;closes&lt;/b&gt;
   for a Chennai startup </title><link>https://news.example/a</link><pubDate>Mon, 30 Nov 2026 06:00:00 +0000</pubDate></item>
<item><title>No link here</title></item>
<item><title>Bad scheme</title><link>javascript:alert(1)</link></item>
<item><link>https://news.example/untitled</link></item>
</channel></rss>"""

ATOM = b"""<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom">
<entry><title>Demo day announced</title><link rel="self" href="https://news.example/self"/>
<link rel="alternate" href="https://news.example/b"/><updated>2026-11-30T05:00:00Z</updated></entry></feed>"""


def test_rss_titles_are_cleaned_and_bad_entries_dropped():
    entries = parse_feed(RSS)
    assert [(e.title, e.link) for e in entries] == [("Seed round closes for a Chennai startup", "https://news.example/a")]
    assert entries[0].published_at.year == 2026 and entries[0].published_at.tzinfo is not None


def test_atom_uses_the_alternate_link_and_updated_date():
    (entry,) = parse_feed(ATOM)
    assert entry.link == "https://news.example/b"
    assert entry.published_at.hour == 5


def test_long_titles_are_cut():
    big = b"<rss><channel><item><title>" + b"word " * 200 + b"</title><link>https://x.example/1</link></item></channel></rss>"
    assert len(parse_feed(big)[0].title) <= 280


@pytest.mark.parametrize(
    "data",
    [
        b'<?xml version="1.0"?><!DOCTYPE rss [<!ENTITY a "boom">]><rss><channel/></rss>',
        b"<!doctype html><html></html>",
        b"<rss><channel><item><title>&lol;</title></item></channel></rss><!ENTITY x 'y'>",
        b"<rss><channel>",
        b"not xml at all",
        b"<html><body>hello</body></html>",
    ],
)
def test_unsafe_or_broken_feeds_are_refused(data):
    with pytest.raises(FeedError):
        parse_feed(data)
