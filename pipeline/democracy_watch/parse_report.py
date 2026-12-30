from __future__ import annotations

import re
from dataclasses import dataclass, field

from bs4 import BeautifulSoup

from democracy_watch.textutil import collapse_ws


VOTE_HEADER = re.compile(
    r"(?:Naamstemming\s*[-–]\s*)?Vote nominatif\s*:\s*(\d+)"
    r"|Vote nominatif\s*[-–]\s*Naamstemming\s*:\s*(\d+)",
    re.IGNORECASE,
)
DATE_RE = re.compile(r"\b(\d{2})-(\d{2})-(\d{4})\b")
CANCELLED_RE = re.compile(r"\b(annul[ée]|geannuleerd|nietig)\b", re.IGNORECASE)

EXCUSE_HEADINGS = (
    "excusés",
    "excuses",
    "berichten van verhindering",
    "verontschuldigd",
)
REASON_MARKERS = (
    "raisons de santé",
    "raison de santé",
    "gezondheidsredenen",
    "wegens ziekte",
    "devoirs de mandat",
    "devoir de mandat",
    "ambtsplicht",
    "en mission",
    "met zending",
    "raisons familiales",
    "familiale redenen",
    "congé de maternité",
    "congé parental",
    "ouderschapsverlof",
)


@dataclass
class ParsedVote:
    number: int
    title: str
    yes: list[str] = field(default_factory=list)
    no: list[str] = field(default_factory=list)
    abstain: list[str] = field(default_factory=list)
    yes_count: int | None = None
    no_count: int | None = None
    abstain_count: int | None = None
    cancelled: bool = False


@dataclass
class ExcusedMember:
    name: str
    reason: str


@dataclass
class ParsedReport:
    date_iso: str | None
    provisional: bool
    votes: list[ParsedVote]
    excused: list[ExcusedMember]
    excused_list_found: bool


def decode_html(raw: bytes) -> str:
    for encoding in ("utf-8", "windows-1252", "latin-1"):
        try:
            return raw.decode(encoding)
        except UnicodeDecodeError:
            continue
    return raw.decode("windows-1252", errors="replace")


def parse_report_html(raw: bytes) -> ParsedReport:
    html = decode_html(raw)
    soup = BeautifulSoup(html, "lxml")
    text = soup.get_text("\n")
    date_iso = _extract_date(text)
    provisional = "Compte Rendu Provisoire" in text or "Voorlopig Verslag" in text
    votes = _parse_votes(soup)
    excused, found = _parse_excused(text)
    return ParsedReport(
        date_iso=date_iso,
        provisional=provisional,
        votes=votes,
        excused=excused,
        excused_list_found=found,
    )


def _extract_date(text: str) -> str | None:
    match = DATE_RE.search(text)
    if not match:
        return None
    day, month, year = match.groups()
    return f"{year}-{month}-{day}"


def _parse_votes(soup: BeautifulSoup) -> list[ParsedVote]:
    votes: list[ParsedVote] = []
    seen: set[int] = set()
    for node in soup.find_all(string=VOTE_HEADER):
        header = collapse_ws(str(node))
        match = VOTE_HEADER.search(header)
        if not match:
            continue
        number = int(match.group(1) or match.group(2))
        if number in seen:
            continue
        parent = node.find_parent(["p", "h2", "h3", "div"]) or node.parent
        block = _collect_vote_block(parent)
        parsed = _parse_vote_block(number, block)
        if parsed.cancelled:
            continue
        # Ignore stray mentions that have no voter lists and no counts.
        if not (parsed.yes or parsed.no or parsed.abstain or parsed.yes_count is not None):
            continue
        seen.add(number)
        votes.append(parsed)
    votes.sort(key=lambda v: v.number)
    return votes


def _collect_vote_block(start) -> list[tuple[str, str]]:
    items: list[tuple[str, str]] = []
    current = start
    # Include the header paragraph itself.
    hops = 0
    while current is not None and hops < 40:
        name = getattr(current, "name", None)
        if name in {"p", "table", "h2", "h3"}:
            text = collapse_ws(current.get_text(" ", strip=True))
            if text:
                items.append((name, text))
            if name in {"h2", "h3"} and hops > 0:
                break
            if name == "p" and hops > 0 and VOTE_HEADER.search(text):
                items.pop()
                break
        current = current.find_next_sibling()
        hops += 1
        if current is None:
            # Word HTML sometimes wraps blocks; walk forward in document order.
            break
    if len(items) <= 2:
        items = _collect_vote_block_forward(start)
    return items


def _collect_vote_block_forward(start) -> list[tuple[str, str]]:
    items: list[tuple[str, str]] = []
    started = False
    for el in start.find_all_next(["p", "table", "h2"]):
        text = collapse_ws(el.get_text(" ", strip=True))
        if not started:
            if el == start or (start in el.parents):
                started = True
            else:
                continue
        if not text:
            continue
        if items and VOTE_HEADER.search(text):
            break
        if items and el.name == "h2":
            break
        items.append((el.name, text))
        if len(items) > 30:
            break
    return items


def _parse_vote_block(number: int, items: list[tuple[str, str]]) -> ParsedVote:
    vote = ParsedVote(number=number, title=f"Vote nominatif n° {number}")
    joined = " ".join(text for _, text in items[:6])
    if CANCELLED_RE.search(joined):
        vote.cancelled = True
        return vote

    section: str | None = None
    for kind, text in items:
        lower = text.lower()
        if kind == "table" or _is_count_line(text):
            section, count = _section_from_count(text)
            if section == "yes":
                vote.yes_count = count
            elif section == "no":
                vote.no_count = count
            elif section == "abstain":
                vote.abstain_count = count
            continue
        if section and _looks_like_name_list(text):
            names = split_name_list(text)
            if section == "yes":
                vote.yes.extend(names)
            elif section == "no":
                vote.no.extend(names)
            elif section == "abstain":
                vote.abstain.extend(names)
            section = None
    return vote


def _is_count_line(text: str) -> bool:
    # Count rows are short ("Ja 33 Oui"). Do not treat voter lists as counts:
    # a substring check would match names such as "Jacquet".
    if len(text) > 40 or "," in text:
        return False
    lower = text.lower()
    return bool(
        re.search(r"\b(oui|non|ja|nee|abstentions?|onthoudingen?)\b", lower)
    )


def _section_from_count(text: str) -> tuple[str | None, int | None]:
    lower = text.lower()
    count = None
    nums = re.findall(r"\b\d+\b", text)
    if nums:
        count = int(nums[0])
    if "abstention" in lower or "onthouding" in lower:
        return "abstain", count
    if re.search(r"\b(nee|non)\b", lower):
        return "no", count
    if re.search(r"\b(ja|oui)\b", lower):
        return "yes", count
    return None, count


def _looks_like_name_list(text: str) -> bool:
    if VOTE_HEADER.search(text):
        return False
    if len(text) < 3:
        return False
    # Name lists are comma-separated surnames; reject prose.
    if text.count(",") >= 1:
        return True
    # Single voter.
    return bool(re.match(r"^[A-ZÀ-Ÿ][^,]{1,60}$", text)) and " " in text


def split_name_list(text: str) -> list[str]:
    parts = [collapse_ws(p) for p in text.split(",")]
    names = []
    for part in parts:
        part = part.strip(" .;")
        if not part:
            continue
        if part.lower() in {"oui", "non", "ja", "nee"}:
            continue
        names.append(part)
    return names


def _parse_excused(text: str) -> tuple[list[ExcusedMember], bool]:
    lower = text.lower()
    start = -1
    for heading in EXCUSE_HEADINGS:
        idx = lower.find(heading)
        if idx != -1 and (start == -1 or idx < start):
            # Avoid matching the ordinary French verb "excuser" in debate.
            window = lower[max(0, idx - 40) : idx + 80]
            if heading in {"excuses", "excusés"} and "berichten van verhindering" not in window:
                # Require a nearby reason marker or a bilingual heading.
                nearby = lower[idx : idx + 500]
                if not any(marker in nearby for marker in REASON_MARKERS) and "verhindering" not in nearby:
                    continue
            start = idx
    if start < 0:
        return [], False

    chunk = text[start : start + 2500]
    # Stop at the next numbered agenda item if present.
    stop = re.search(r"\n\s*0?1\s+[A-ZÀ-Ÿ]", chunk)
    if stop:
        chunk = chunk[: stop.start()]

    excused: list[ExcusedMember] = []
    # Patterns like "Raisons de santé: A, B et C" or "A, B, raisons de santé / gezondheidsredenen"
    for marker in REASON_MARKERS:
        for match in re.finditer(re.escape(marker), chunk, flags=re.IGNORECASE):
            reason = marker
            after = chunk[match.end() : match.end() + 400]
            before = chunk[max(0, match.start() - 400) : match.start()]
            names_blob = ""
            if ":" in after[:8]:
                names_blob = after.split("\n", 1)[0]
                names_blob = names_blob.split(":", 1)[-1]
            else:
                names_blob = before.rsplit("\n", 1)[-1]
            for name in _split_excused_names(names_blob):
                excused.append(ExcusedMember(name=name, reason=reason))

    # Deduplicate while preserving order.
    seen: set[str] = set()
    unique: list[ExcusedMember] = []
    for item in excused:
        key = item.name.lower()
        if key in seen:
            continue
        # Debate prose often contains "verontschuldigd" / "excuses"; keep only person-like names.
        if len(item.name.split()) < 2:
            continue
        seen.add(key)
        unique.append(item)
    # A heading alone is not enough: legislature 56 reports mention excuses in debate
    # without publishing the official excused-member list.
    return unique, bool(unique)


def _split_excused_names(blob: str) -> list[str]:
    blob = blob.replace(" et ", ", ").replace(" en ", ", ")
    blob = re.sub(r"[;/].*$", "", blob)
    names = []
    for part in blob.split(","):
        name = collapse_ws(part).strip(" .:-")
        if len(name) < 3:
            continue
        if any(marker in name.lower() for marker in REASON_MARKERS):
            continue
        if re.search(r"\d", name):
            continue
        names.append(name)
    return names
