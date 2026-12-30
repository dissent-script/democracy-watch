from pathlib import Path

from democracy_watch.parse_report import parse_report_html, split_name_list, _parse_excused


FIXTURES = Path(__file__).parent / "fixtures"


def test_parse_nominal_votes_and_skip_cancelled():
    report = parse_report_html((FIXTURES / "vote_sample.html").read_bytes())
    assert report.date_iso == "2026-12-17"
    assert report.provisional is True
    numbers = [vote.number for vote in report.votes]
    assert numbers == [1, 3]
    vote = report.votes[0]
    assert vote.yes == ["D'Haese Christoph", "Van den Bosch Annik"]
    assert vote.no == ["De Smet François"]
    assert vote.abstain == ["Van Quickenborne Vincent"]
    assert vote.yes_count == 2


def test_voter_list_with_jacquet_is_not_treated_as_a_count():
    html = """
    <html><body>
    <p>08-10-2026</p>
    <p>Naamstemming - Vote nominatif: 1</p>
    <table><tr><td>Ja</td><td>2</td><td>Oui</td></tr></table>
    <p>Jacquet Farah, Aerts Staf</p>
    <table><tr><td>Nee</td><td>1</td><td>Non</td></tr></table>
    <p>Almaci Meyrem</p>
    <table><tr><td>Onthoudingen</td><td>0</td><td>Abstentions</td></tr></table>
    </body></html>
    """.encode("utf-8")
    report = parse_report_html(html)
    assert report.votes[0].yes == ["Jacquet Farah", "Aerts Staf"]
    assert report.votes[0].no == ["Almaci Meyrem"]


def test_split_name_list():
    assert split_name_list("D'Amico Roberto, De Witte Kim") == [
        "D'Amico Roberto",
        "De Witte Kim",
    ]


def test_debate_mentions_are_not_an_excused_list():
    text = "Vincent Van Quickenborne est verontschuldigd wegens ziekte aujourd'hui."
    excused, found = _parse_excused(text)
    assert found is False
    assert excused == []


def test_excused_block_from_historical_format():
    text = (FIXTURES / "excused_sample.txt").read_text(encoding="utf-8")
    excused, found = _parse_excused(text)
    assert found is True
    names = {item.name for item in excused}
    assert "Maya Detiège" in names
    assert "Vanessa Matz" in names
    assert "Johan Vande Lanotte" in names
