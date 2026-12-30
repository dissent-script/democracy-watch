from datetime import date

from democracy_watch.metrics import aggregate, build_session_record
from democracy_watch.names import Member, NameIndex
from democracy_watch.parse_report import ParsedReport, ParsedVote


def test_presence_excused_absent_and_participation():
    members = [
        Member("a", "Staf", "Aerts", "Ecolo-Groen"),
        Member("b", "Meyrem", "Almaci", "Ecolo-Groen"),
        Member("c", "Kim", "De Witte", "PVDA-PTB"),
    ]
    report = ParsedReport(
        date_iso="2026-10-08",
        provisional=False,
        votes=[
            ParsedVote(1, "Vote 1", yes=["Aerts Staf"], no=["Almaci Meyrem"], abstain=[]),
            ParsedVote(2, "Vote 2", yes=["Aerts Staf"], no=[], abstain=[]),
        ],
        excused=[],
        excused_list_found=False,
    )
    # Mark De Witte excused via the report list.
    from democracy_watch.parse_report import ExcusedMember

    report.excused = [ExcusedMember("De Witte Kim", "raisons de santé")]
    report.excused_list_found = True

    record, unmatched = build_session_record(
        session_id="56-143",
        number=143,
        day=date(2026, 10, 8),
        slot="jeudi PM",
        status="définitive",
        html_url="https://example.test",
        pdf_url="https://example.test",
        report=report,
        index=NameIndex(members),
        members=members,
    )
    assert unmatched == []
    assert record.attendance["a"]["status"] == "present"
    assert record.attendance["a"]["votes_taken"] == 2
    assert record.attendance["a"]["participation_rate"] == 1
    assert record.attendance["b"]["status"] == "present"
    assert record.attendance["b"]["participation_rate"] == 0.5
    assert record.attendance["c"]["status"] == "excused"

    summary = aggregate(members, [record])
    by_id = {row["id"]: row for row in summary["members"]}
    assert by_id["a"]["absence_rate"] == 0
    assert by_id["c"]["sessions_excused"] == 1
    party = {row["party"]: row for row in summary["parties"]}
    assert party["PVDA-PTB"]["sessions_excused"] == 1
