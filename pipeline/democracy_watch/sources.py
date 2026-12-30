from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import date, datetime
from pathlib import Path

from bs4 import BeautifulSoup

from democracy_watch.config import Config
from democracy_watch.http import Fetcher
from democracy_watch.parse_report import decode_html
from democracy_watch.textutil import collapse_ws


FR_MONTHS = {
    "janvier": 1,
    "février": 2,
    "fevrier": 2,
    "mars": 3,
    "avril": 4,
    "mai": 5,
    "juin": 6,
    "juillet": 7,
    "août": 8,
    "aout": 8,
    "septembre": 9,
    "octobre": 10,
    "novembre": 11,
    "décembre": 12,
    "decembre": 12,
}


@dataclass
class SessionListing:
    number: int
    date: date
    slot: str
    status: str
    html_url: str
    pdf_url: str


@dataclass
class ListedMember:
    key: str
    last_name: str
    first_name: str
    party: str
    profile_url: str
    photo_url: str


def listing_url(legislature: int) -> str:
    return (
        "https://www.dekamer.be/kvvcr/showpage.cfm?section=/cricra&language=fr"
        f"&cfm=dcricra.cfm?type=plen&cricra=CRI&count=all&legislat={legislature}"
    )


def member_list_url() -> str:
    return (
        "https://www.dekamer.be/kvvcr/showpage.cfm?section=/depute&language=fr"
        "&rightmenu=right&cfm=cvlist54.cfm"
    )


def report_html_url(legislature: int, number: int) -> str:
    return f"https://www.dekamer.be/doc/PCRI/html/{legislature}/ip{number:03d}x.html"


def report_pdf_url(legislature: int, number: int) -> str:
    return f"https://www.dekamer.be/doc/PCRI/pdf/{legislature}/ip{number:03d}.pdf"


def photo_url(key: str, legislature: int) -> str:
    return f"https://www.dekamer.be/site/wwwroot/images/cv/PERSON_ID_{legislature}/{key}.jpg"


def parse_french_date(value: str) -> date | None:
    text = collapse_ws(value).lower()
    match = re.search(r"(\d{1,2})\s+([a-zéûô]+)\s+(\d{4})", text)
    if not match:
        return None
    day = int(match.group(1))
    month = FR_MONTHS.get(match.group(2))
    year = int(match.group(3))
    if not month:
        return None
    return date(year, month, day)


def parse_listing(html: bytes, legislature: int) -> list[SessionListing]:
    soup = BeautifulSoup(decode_html(html), "lxml")
    sessions: list[SessionListing] = []
    for row in soup.select("div#story table tr"):
        cells = row.find_all("td")
        if len(cells) < 3:
            continue
        number_text = collapse_ws(cells[0].get_text(" ", strip=True))
        if not number_text.isdigit():
            continue
        number = int(number_text)
        slot = collapse_ws(cells[1].get_text(" ", strip=True))
        parsed = parse_french_date(cells[2].get_text(" ", strip=True))
        if not parsed:
            continue
        status = collapse_ws(cells[4].get_text(" ", strip=True)) if len(cells) > 4 else ""
        sessions.append(
            SessionListing(
                number=number,
                date=parsed,
                slot=slot,
                status=status,
                html_url=report_html_url(legislature, number),
                pdf_url=report_pdf_url(legislature, number),
            )
        )
    sessions.sort(key=lambda s: s.number)
    return sessions


def parse_member_list(html: bytes, legislature: int) -> list[ListedMember]:
    soup = BeautifulSoup(decode_html(html), "lxml")
    members: list[ListedMember] = []
    for row in soup.select("table tr"):
        link = row.find("a", href=re.compile(r"cvview54\.cfm\?key="))
        if not link:
            continue
        href = link.get("href") or ""
        key_match = re.search(r"key=([A-Za-z0-9]+)", href)
        if not key_match:
            continue
        key = key_match.group(1)
        if key.isdigit():
            key = key.zfill(5)
        full = collapse_ws(link.get_text(" ", strip=True))
        last, first = split_listed_name(full)
        cells = row.find_all("td")
        party = collapse_ws(cells[1].get_text(" ", strip=True)) if len(cells) > 1 else ""
        profile = (
            "https://www.dekamer.be/kvvcr/showpage.cfm?section=/depute&language=fr"
            f"&cfm=cvview54.cfm?key={key}&lactivity={legislature}"
        )
        members.append(
            ListedMember(
                key=key,
                last_name=last,
                first_name=first,
                party=party,
                profile_url=profile,
                photo_url=photo_url(key, legislature),
            )
        )
    return members


def split_listed_name(full: str) -> tuple[str, str]:
    """Chamber lists are 'Surname Firstname'. First name is the last token, unless particles."""
    parts = full.split()
    if len(parts) == 1:
        return parts[0], ""
    # The official list puts the family name first and the usual first name last.
    # Compound first names are uncommon in this listing; keep the last token as first name
    # and the rest as surname. This matches 'Van Quickenborne Vincent'.
    return " ".join(parts[:-1]), parts[-1]


def fetch_listing(fetcher: Fetcher, config: Config, refresh: bool = False) -> list[SessionListing]:
    dest = config.raw_dir / "listing" / f"plen-{config.legislature}.html"
    html = fetcher.get_bytes(listing_url(config.legislature), dest, refresh=refresh)
    return parse_listing(html, config.legislature)


def fetch_members(fetcher: Fetcher, config: Config, refresh: bool = False) -> list[ListedMember]:
    dest = config.raw_dir / "members" / "cvlist-fr.html"
    html = fetcher.get_bytes(member_list_url(), dest, refresh=refresh)
    return parse_member_list(html, config.legislature)


def fetch_report(fetcher: Fetcher, config: Config, session: SessionListing, refresh: bool = False) -> Path:
    dest = config.raw_dir / "reports" / f"ip{session.number:03d}x.html"
    fetcher.get_bytes(session.html_url, dest, refresh=refresh)
    return dest


def actr_search_url(last_name: str, first_name: str) -> str:
    from urllib.parse import quote

    return (
        "https://data.dekamer.be/opda/actr?"
        f"name={quote(last_name)}&fName={quote(first_name)}"
    )


def actr_person_url(gaab_id: int | str) -> str:
    return f"https://data.dekamer.be/opda/actr/{gaab_id}"


def parse_yyyymmdd(value: str | None) -> date | None:
    if not value:
        return None
    try:
        return datetime.strptime(value, "%Y%m%d").date()
    except ValueError:
        return None
