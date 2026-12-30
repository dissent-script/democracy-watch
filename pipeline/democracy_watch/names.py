from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date

from democracy_watch.textutil import normalize_name


@dataclass
class Member:
    id: str
    first_name: str
    last_name: str
    party: str
    language: str = ""
    photo_key: str = ""
    mandate_start: date | None = None
    mandate_end: date | None = None
    source_url: str = ""
    aliases: list[str] = field(default_factory=list)

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}".strip()

    @property
    def report_name(self) -> str:
        return f"{self.last_name} {self.first_name}".strip()

    def active_on(self, day: date) -> bool:
        if self.mandate_start and day < self.mandate_start:
            return False
        if self.mandate_end and day > self.mandate_end:
            return False
        return True


@dataclass
class MatchResult:
    member: Member | None
    query: str
    reason: str


class NameIndex:
    """Match plenary-report names (Surname Firstname) to official members."""

    def __init__(self, members: list[Member]) -> None:
        self.members = members
        self.by_id = {m.id: m for m in members}
        self._exact: dict[str, list[Member]] = {}
        self._last: dict[str, list[Member]] = {}
        for member in members:
            keys = {
                normalize_name(member.report_name),
                normalize_name(member.full_name),
                normalize_name(f"{member.last_name}, {member.first_name}"),
            }
            for alias in member.aliases:
                keys.add(normalize_name(alias))
            for key in keys:
                if key:
                    self._exact.setdefault(key, []).append(member)
            last_key = normalize_name(member.last_name)
            if last_key:
                self._last.setdefault(last_key, []).append(member)

    def match(self, query: str, on_date: date | None = None) -> MatchResult:
        raw = query.strip()
        key = normalize_name(raw)
        if not key:
            return MatchResult(None, raw, "empty")

        candidates = _unique(self._exact.get(key, []))
        candidates = _active(candidates, on_date)
        if len(candidates) == 1:
            return MatchResult(candidates[0], raw, "exact")
        if len(candidates) > 1:
            return MatchResult(None, raw, "homonym")

        # Surname-only fallback, only when unique among members active that day.
        last_hits = _active(_unique(self._last.get(key, [])), on_date)
        if len(last_hits) == 1:
            return MatchResult(last_hits[0], raw, "surname-unique")
        if len(last_hits) > 1:
            return MatchResult(None, raw, "homonym")

        # Compound surnames: try splitting the query into last + first tokens.
        tokens = key.split()
        if len(tokens) >= 2:
            for split_at in range(len(tokens) - 1, 0, -1):
                last = " ".join(tokens[:split_at])
                first = " ".join(tokens[split_at:])
                hits = []
                for member in self.members:
                    if on_date and not member.active_on(on_date):
                        continue
                    if normalize_name(member.last_name) == last and _first_compatible(
                        normalize_name(member.first_name), first
                    ):
                        hits.append(member)
                hits = _unique(hits)
                if len(hits) == 1:
                    return MatchResult(hits[0], raw, "compound")
                if len(hits) > 1:
                    return MatchResult(None, raw, "homonym")

        return MatchResult(None, raw, "unmatched")


def _unique(members: list[Member]) -> list[Member]:
    seen: dict[str, Member] = {}
    for member in members:
        seen[member.id] = member
    return list(seen.values())


def _active(members: list[Member], on_date: date | None) -> list[Member]:
    if on_date is None:
        return members
    return [m for m in members if m.active_on(on_date)]


def _first_compatible(official: str, reported: str) -> bool:
    if not official or not reported:
        return False
    if official == reported:
        return True
    # Reports sometimes drop a second given name, or keep only the first token.
    return official.startswith(reported + " ") or reported.startswith(official + " ")
