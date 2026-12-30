from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

from democracy_watch.config import Config
from democracy_watch.metrics import SessionRecord
from democracy_watch.names import Member
from democracy_watch.textutil import slugify


def write_outputs(
    config: Config,
    members: list[Member],
    sessions: list[SessionRecord],
    aggregates: dict,
    unmatched: list[dict],
    portraits: dict[str, str | None],
    match_stats: dict,
) -> None:
    config.processed_dir.mkdir(parents=True, exist_ok=True)
    config.site_data_dir.mkdir(parents=True, exist_ok=True)
    (config.site_data_dir / "sessions").mkdir(parents=True, exist_ok=True)
    (config.site_data_dir / "mps").mkdir(parents=True, exist_ok=True)

    slug_by_id = _slugs(members)
    for row in aggregates["members"]:
        row["slug"] = slug_by_id[row["id"]]
        row["photo"] = portraits.get(row["id"]) if config.photos_enabled else None

    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    meta = {
        "project": "Democracy Watch",
        "legislature": config.legislature,
        "period_start": config.start_date.isoformat(),
        "period_end": config.end_date.isoformat(),
        "generated_at": generated_at,
        "photos_enabled": config.photos_enabled,
        "photos_credit": "© Chambre des représentants de Belgique",
        "presence_definition": (
            "Un député est considéré comme présent à une séance s'il a pris part "
            "à au moins un vote nominatif. Ce n'est pas une mesure de présence physique."
        ),
        "sources": {
            "votes": "Comptes rendus intégraux HTML de la Chambre (doc/PCRI/html)",
            "members": "Liste officielle des députés (cvlist54) et API acteurs data.dekamer.be pour les dates de mandat",
            "photos": "Portraits officiels de la Chambre, si photos_enabled",
        },
        "limitations": [
            "L'API open data de la Chambre n'expose pas les votes nominatifs par député.",
            "Les comptes rendus de la 56e législature consultés pour ce POC ne publient plus la liste des membres excusés.",
            "Un vote enregistré ne signifie pas que le député a suivi le débat.",
        ],
        "match_stats": match_stats,
        "counts": {
            "sessions": len(sessions),
            "sessions_with_votes": sum(1 for s in sessions if s.votes),
            "votes": sum(len(s.votes) for s in sessions),
            "members": len(members),
            "unmatched_names": len(unmatched),
        },
    }

    _write_json(config.processed_dir / "meta.json", meta)
    _write_json(config.processed_dir / "unmatched.json", unmatched)
    _write_json(config.site_data_dir / "meta.json", meta)
    _write_json(
        config.site_data_dir / "index.json",
        {
            "meta": meta,
            "days": aggregates["days"],
            "sessions": aggregates["sessions"],
            "members": aggregates["members"],
            "parties": aggregates["parties"],
        },
    )

    members_by_id = {m.id: m for m in members}
    for session in sessions:
        payload = {
            "id": session.id,
            "number": session.number,
            "date": session.date.isoformat(),
            "slot": session.slot,
            "status": session.status,
            "provisional": session.provisional,
            "html_url": session.html_url,
            "pdf_url": session.pdf_url,
            "excused_list_found": session.excused_list_found,
            "votes": [
                {
                    "number": vote.number,
                    "title": vote.title,
                    "yes": vote.yes,
                    "no": vote.no,
                    "abstain": vote.abstain,
                    "unmatched": vote.unmatched,
                }
                for vote in session.votes
            ],
            "attendance": [
                {
                    "id": member_id,
                    "slug": slug_by_id.get(member_id),
                    "name": members_by_id[member_id].full_name if member_id in members_by_id else member_id,
                    "party": members_by_id[member_id].party if member_id in members_by_id else "",
                    **att,
                }
                for member_id, att in sorted(
                    session.attendance.items(),
                    key=lambda item: (
                        members_by_id[item[0]].last_name if item[0] in members_by_id else item[0],
                        members_by_id[item[0]].first_name if item[0] in members_by_id else "",
                    ),
                )
            ],
        }
        _write_json(config.site_data_dir / "sessions" / f"{session.id}.json", payload)

    history: dict[str, list[dict]] = {m.id: [] for m in members}
    for session in sessions:
        for member_id, att in session.attendance.items():
            if member_id not in history:
                continue
            history[member_id].append(
                {
                    "session_id": session.id,
                    "date": session.date.isoformat(),
                    "slot": session.slot,
                    "vote_count": len(session.votes),
                    **att,
                }
            )

    stats_by_id = {row["id"]: row for row in aggregates["members"]}
    for member in members:
        stats = stats_by_id.get(member.id, {})
        payload = {
            "id": member.id,
            "slug": slug_by_id[member.id],
            "first_name": member.first_name,
            "last_name": member.last_name,
            "party": member.party,
            "language": member.language,
            "mandate_start": member.mandate_start.isoformat() if member.mandate_start else None,
            "mandate_end": member.mandate_end.isoformat() if member.mandate_end else None,
            "source_url": member.source_url,
            "photo": portraits.get(member.id) if config.photos_enabled else None,
            "stats": stats,
            "history": history.get(member.id, []),
        }
        _write_json(config.site_data_dir / "mps" / f"{slug_by_id[member.id]}.json", payload)

    _write_sqlite(config.processed_dir / "democracy_watch.sqlite", members, sessions, unmatched, slug_by_id)
    _write_json(config.processed_dir / "aggregates.json", aggregates)


def _slugs(members: list[Member]) -> dict[str, str]:
    used: dict[str, int] = {}
    result: dict[str, str] = {}
    for member in members:
        base = slugify(f"{member.last_name}-{member.first_name}")
        count = used.get(base, 0) + 1
        used[base] = count
        result[member.id] = base if count == 1 else f"{base}-{member.id}"
    return result


def _write_json(path: Path, payload: object) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def _write_sqlite(
    path: Path,
    members: list[Member],
    sessions: list[SessionRecord],
    unmatched: list[dict],
    slug_by_id: dict[str, str],
) -> None:
    if path.exists():
        path.unlink()
    conn = sqlite3.connect(path)
    cur = conn.cursor()
    cur.executescript(
        """
        CREATE TABLE members (
          id TEXT PRIMARY KEY,
          slug TEXT,
          first_name TEXT,
          last_name TEXT,
          party TEXT,
          mandate_start TEXT,
          mandate_end TEXT
        );
        CREATE TABLE sessions (
          id TEXT PRIMARY KEY,
          number INTEGER,
          date TEXT,
          slot TEXT,
          vote_count INTEGER,
          excused_list_found INTEGER
        );
        CREATE TABLE votes (
          session_id TEXT,
          number INTEGER,
          title TEXT,
          PRIMARY KEY (session_id, number)
        );
        CREATE TABLE vote_choices (
          session_id TEXT,
          vote_number INTEGER,
          member_id TEXT,
          choice TEXT
        );
        CREATE TABLE attendance (
          session_id TEXT,
          member_id TEXT,
          status TEXT,
          votes_taken INTEGER,
          vote_count INTEGER,
          participation_rate REAL,
          excuse_reason TEXT,
          PRIMARY KEY (session_id, member_id)
        );
        CREATE TABLE unmatched (
          session_id TEXT,
          vote INTEGER,
          name TEXT,
          reason TEXT
        );
        """
    )
    cur.executemany(
        "INSERT INTO members VALUES (?,?,?,?,?,?,?)",
        [
            (
                m.id,
                slug_by_id[m.id],
                m.first_name,
                m.last_name,
                m.party,
                m.mandate_start.isoformat() if m.mandate_start else None,
                m.mandate_end.isoformat() if m.mandate_end else None,
            )
            for m in members
        ],
    )
    for session in sessions:
        cur.execute(
            "INSERT INTO sessions VALUES (?,?,?,?,?,?)",
            (
                session.id,
                session.number,
                session.date.isoformat(),
                session.slot,
                len(session.votes),
                1 if session.excused_list_found else 0,
            ),
        )
        for vote in session.votes:
            cur.execute(
                "INSERT INTO votes VALUES (?,?,?)",
                (session.id, vote.number, vote.title),
            )
            for choice, ids in (("yes", vote.yes), ("no", vote.no), ("abstain", vote.abstain)):
                cur.executemany(
                    "INSERT INTO vote_choices VALUES (?,?,?,?)",
                    [(session.id, vote.number, member_id, choice) for member_id in ids],
                )
        for member_id, att in session.attendance.items():
            cur.execute(
                "INSERT INTO attendance VALUES (?,?,?,?,?,?,?)",
                (
                    session.id,
                    member_id,
                    att["status"],
                    att["votes_taken"],
                    att["vote_count"],
                    att["participation_rate"],
                    att["excuse_reason"],
                ),
            )
    cur.executemany(
        "INSERT INTO unmatched VALUES (?,?,?,?)",
        [(row["session_id"], row["vote"], row["name"], row["reason"]) for row in unmatched],
    )
    conn.commit()
    conn.close()
