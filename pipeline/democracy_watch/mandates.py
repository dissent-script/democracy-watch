from __future__ import annotations

from datetime import date

from democracy_watch.config import Config
from democracy_watch.http import Fetcher
from democracy_watch.names import Member
from democracy_watch.sources import (
    ListedMember,
    actr_person_url,
    actr_search_url,
    parse_yyyymmdd,
)


def enrich_mandates(
    fetcher: Fetcher,
    config: Config,
    listed: list[ListedMember],
    refresh: bool = False,
) -> list[Member]:
    members: list[Member] = []
    for item in listed:
        start, end, language = _mandate_from_actr(fetcher, config, item, refresh=refresh)
        members.append(
            Member(
                id=item.key,
                first_name=item.first_name,
                last_name=item.last_name,
                party=item.party or "INDEP",
                language=language,
                photo_key=item.key,
                mandate_start=start,
                mandate_end=end,
                source_url=item.profile_url,
            )
        )
    return members


def lookup_former_member(
    fetcher: Fetcher,
    config: Config,
    report_name: str,
    refresh: bool = False,
) -> Member | None:
    """Resolve a vote-list name that is absent from the current member list."""
    parts = report_name.split()
    if len(parts) < 2:
        return None
    # Report format is Surname ... Firstname. Try last token as first name.
    first = parts[-1]
    last = " ".join(parts[:-1])
    dest = config.raw_dir / "actr" / f"search-{_safe(last)}-{_safe(first)}.json"
    try:
        payload = fetcher.get_json(actr_search_url(last, first), dest, refresh=refresh)
    except Exception:
        return None
    items = payload.get("items") if isinstance(payload, dict) else None
    if not items:
        return None
    # Prefer an exact first/last match.
    chosen = None
    for item in items:
        if str(item.get("name", "")).lower() == last.lower() and str(item.get("fName", "")).lower() == first.lower():
            chosen = item
            break
    chosen = chosen or items[0]
    gaab_id = chosen.get("gaabId")
    if not gaab_id:
        return None
    start, end, language, party = _person_leg_role(fetcher, config, gaab_id, refresh=refresh)
    if start is None and end is None:
        return None
    key = str(gaab_id).zfill(5)
    return Member(
        id=key,
        first_name=str(chosen.get("fName") or first),
        last_name=str(chosen.get("name") or last),
        party=party or "INDEP",
        language=language,
        photo_key=key,
        mandate_start=start,
        mandate_end=end,
        source_url=f"https://www.dekamer.be/kvvcr/showpage.cfm?section=/depute&language=fr&cfm=cvview54.cfm?key={key}&lactivity={config.legislature}",
    )


def _mandate_from_actr(
    fetcher: Fetcher,
    config: Config,
    item: ListedMember,
    refresh: bool,
) -> tuple[date | None, date | None, str]:
    gaab_id = _resolve_gaab_id(fetcher, config, item, refresh=refresh)
    if gaab_id is None:
        return None, None, ""
    start, end, language, _party = _person_leg_role(fetcher, config, gaab_id, refresh=refresh)
    return start, end, language


def _resolve_gaab_id(
    fetcher: Fetcher,
    config: Config,
    item: ListedMember,
    refresh: bool,
) -> int | None:
    # Most Chamber keys are zero-padded GAAB ids. A few current keys use a letter prefix
    # (for example O1078) and must be resolved by name.
    if item.key.isdigit():
        return int(item.key)
    dest = config.raw_dir / "actr" / f"search-{item.key}.json"
    try:
        payload = fetcher.get_json(actr_search_url(item.last_name, item.first_name), dest, refresh=refresh)
    except Exception:
        return None
    items = payload.get("items") if isinstance(payload, dict) else None
    if not items:
        return None
    return int(items[0]["gaabId"])


def _person_leg_role(
    fetcher: Fetcher,
    config: Config,
    gaab_id: int | str,
    refresh: bool,
) -> tuple[date | None, date | None, str, str]:
    dest = config.raw_dir / "actr" / f"person-{gaab_id}.json"
    try:
        payload = fetcher.get_json(actr_person_url(gaab_id), dest, refresh=refresh)
    except Exception:
        return None, None, "", ""
    items = payload.get("items") if isinstance(payload, dict) else None
    if not items:
        return None, None, "", ""
    person = items[0]
    language = str(person.get("languageCode") or "")
    start = None
    end = None
    party = ""
    leg_token = f"Leg {config.legislature}"
    for role in person.get("role") or []:
        ou = str((role.get("ouSummary") or {}).get("fullNameFR") or "")
        if leg_token not in ou:
            continue
        if role.get("functionCode") == "M.02" or "SEANCE PLENIERE" in ou or "PLENUMVERGADERING" in ou:
            role_start = parse_yyyymmdd(role.get("beginDate"))
            role_end = parse_yyyymmdd(role.get("endDate"))
            if role_start and (start is None or role_start < start):
                start = role_start
            if role_end and (end is None or role_end > end):
                end = role_end
            if role.get("status") == "active":
                end = None if role_end is None else role_end
        if "Groupes politiques" in ou or "Politieke fracties" in ou:
            party = ou.rstrip("/").split("/")[-1]
    return start, end, language, party


def _safe(value: str) -> str:
    return "".join(ch if ch.isalnum() else "_" for ch in value)[:80]
