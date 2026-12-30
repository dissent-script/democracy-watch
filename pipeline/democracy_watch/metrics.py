from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass, field
from datetime import date

from democracy_watch.names import Member, NameIndex
from democracy_watch.parse_report import ParsedReport


@dataclass
class VoteRecord:
    session_id: str
    number: int
    title: str
    yes: list[str]
    no: list[str]
    abstain: list[str]
    unmatched: list[str]


@dataclass
class SessionRecord:
    id: str
    number: int
    date: date
    slot: str
    status: str
    html_url: str
    pdf_url: str
    provisional: bool
    excused_list_found: bool
    votes: list[VoteRecord] = field(default_factory=list)
    attendance: dict[str, dict] = field(default_factory=dict)


def build_session_record(
    *,
    session_id: str,
    number: int,
    day: date,
    slot: str,
    status: str,
    html_url: str,
    pdf_url: str,
    report: ParsedReport,
    index: NameIndex,
    members: list[Member],
) -> tuple[SessionRecord, list[dict]]:
    unmatched_rows: list[dict] = []
    votes: list[VoteRecord] = []
    participated: dict[str, int] = defaultdict(int)

    for vote in report.votes:
        mapped = {"yes": [], "no": [], "abstain": []}
        unmatched: list[str] = []
        for choice, names in (("yes", vote.yes), ("no", vote.no), ("abstain", vote.abstain)):
            for name in names:
                result = index.match(name, on_date=day)
                if result.member is None:
                    unmatched.append(name)
                    unmatched_rows.append(
                        {
                            "session_id": session_id,
                            "vote": vote.number,
                            "name": name,
                            "reason": result.reason,
                        }
                    )
                    continue
                mapped[choice].append(result.member.id)
                participated[result.member.id] += 1
        votes.append(
            VoteRecord(
                session_id=session_id,
                number=vote.number,
                title=vote.title,
                yes=mapped["yes"],
                no=mapped["no"],
                abstain=mapped["abstain"],
                unmatched=unmatched,
            )
        )

    excused_ids: dict[str, str] = {}
    for item in report.excused:
        result = index.match(item.name, on_date=day)
        if result.member is None:
            unmatched_rows.append(
                {
                    "session_id": session_id,
                    "vote": None,
                    "name": item.name,
                    "reason": f"excused-{result.reason}",
                }
            )
            continue
        excused_ids[result.member.id] = item.reason

    vote_count = len(votes)
    attendance: dict[str, dict] = {}
    for member in members:
        if not member.active_on(day):
            continue
        votes_taken = participated.get(member.id, 0)
        if votes_taken > 0:
            status_label = "present"
        elif member.id in excused_ids:
            status_label = "excused"
        else:
            status_label = "absent"
        attendance[member.id] = {
            "status": status_label,
            "votes_taken": votes_taken,
            "vote_count": vote_count,
            "participation_rate": (votes_taken / vote_count) if vote_count else None,
            "excuse_reason": excused_ids.get(member.id),
        }

    record = SessionRecord(
        id=session_id,
        number=number,
        date=day,
        slot=slot,
        status=status,
        html_url=html_url,
        pdf_url=pdf_url,
        provisional=report.provisional,
        excused_list_found=report.excused_list_found,
        votes=votes,
        attendance=attendance,
    )
    return record, unmatched_rows


def aggregate(members: list[Member], sessions: list[SessionRecord]) -> dict:
    scored = [s for s in sessions if s.votes]
    mp_stats = []
    for member in members:
        rows = []
        for session in scored:
            att = session.attendance.get(member.id)
            if not att:
                continue
            rows.append((session, att))
        if not rows:
            continue
        present = sum(1 for _, att in rows if att["status"] == "present")
        excused = sum(1 for _, att in rows if att["status"] == "excused")
        absent = sum(1 for _, att in rows if att["status"] == "absent")
        eligible = len(rows)
        votes_taken = sum(att["votes_taken"] for _, att in rows)
        votes_total = sum(att["vote_count"] for _, att in rows)
        mp_stats.append(
            {
                "id": member.id,
                "slug": None,
                "first_name": member.first_name,
                "last_name": member.last_name,
                "party": member.party,
                "sessions_eligible": eligible,
                "sessions_present": present,
                "sessions_excused": excused,
                "sessions_absent": absent,
                "absence_rate": absent / eligible if eligible else None,
                "excused_rate": excused / eligible if eligible else None,
                "presence_rate": present / eligible if eligible else None,
                "participation_rate": votes_taken / votes_total if votes_total else None,
                "votes_taken": votes_taken,
                "votes_total": votes_total,
            }
        )

    party_map: dict[str, list[dict]] = defaultdict(list)
    for row in mp_stats:
        party_map[row["party"]].append(row)
    party_stats = []
    for party, rows in party_map.items():
        eligible = sum(r["sessions_eligible"] for r in rows)
        absent = sum(r["sessions_absent"] for r in rows)
        excused = sum(r["sessions_excused"] for r in rows)
        present = sum(r["sessions_present"] for r in rows)
        votes_taken = sum(r["votes_taken"] for r in rows)
        votes_total = sum(r["votes_total"] for r in rows)
        party_stats.append(
            {
                "party": party,
                "members": len(rows),
                "sessions_eligible": eligible,
                "sessions_present": present,
                "sessions_excused": excused,
                "sessions_absent": absent,
                "absence_rate": absent / eligible if eligible else None,
                "participation_rate": votes_taken / votes_total if votes_total else None,
            }
        )

    day_map: dict[str, list[SessionRecord]] = defaultdict(list)
    for session in sessions:
        day_map[session.date.isoformat()].append(session)
    days = []
    for day, day_sessions in sorted(day_map.items()):
        scored_day = [s for s in day_sessions if s.votes]
        eligible = absent = excused = present = 0
        for session in scored_day:
            for att in session.attendance.values():
                eligible += 1
                if att["status"] == "absent":
                    absent += 1
                elif att["status"] == "excused":
                    excused += 1
                else:
                    present += 1
        days.append(
            {
                "date": day,
                "session_ids": [s.id for s in day_sessions],
                "vote_count": sum(len(s.votes) for s in day_sessions),
                "absence_rate": (absent / eligible) if eligible else None,
                "excused_rate": (excused / eligible) if eligible else None,
                "presence_rate": (present / eligible) if eligible else None,
                "eligible": eligible,
                "absent": absent,
                "excused": excused,
                "present": present,
            }
        )

    session_summaries = []
    for session in sessions:
        eligible = len(session.attendance) if session.votes else 0
        absent = sum(1 for a in session.attendance.values() if a["status"] == "absent") if session.votes else 0
        excused = sum(1 for a in session.attendance.values() if a["status"] == "excused") if session.votes else 0
        present = sum(1 for a in session.attendance.values() if a["status"] == "present") if session.votes else 0
        session_summaries.append(
            {
                "id": session.id,
                "number": session.number,
                "date": session.date.isoformat(),
                "slot": session.slot,
                "status": session.status,
                "provisional": session.provisional,
                "html_url": session.html_url,
                "pdf_url": session.pdf_url,
                "vote_count": len(session.votes),
                "excused_list_found": session.excused_list_found,
                "eligible": eligible,
                "present": present,
                "excused": excused,
                "absent": absent,
                "absence_rate": (absent / eligible) if eligible else None,
                "participation_note": None
                if session.votes
                else "Aucun vote nominatif dans ce compte rendu.",
            }
        )

    return {
        "members": mp_stats,
        "parties": sorted(party_stats, key=lambda r: (-(r["absence_rate"] or 0), r["party"])),
        "days": days,
        "sessions": session_summaries,
    }
