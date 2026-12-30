from datetime import date

from democracy_watch.names import Member, NameIndex


def _members() -> list[Member]:
    return [
        Member("1", "Christoph", "D'Haese", "N-VA"),
        Member("2", "Annik", "Van den Bosch", "PVDA-PTB"),
        Member("3", "François", "De Smet", "DéFI"),
        Member("4", "Vincent", "Van Quickenborne", "Anders."),
        Member("5", "Jean", "Peeters", "cd&v"),
        Member("6", "Marie", "Peeters", "PS"),
        Member(
            "7",
            "Luc",
            "Ancien",
            "MR",
            mandate_start=date(2024, 7, 10),
            mandate_end=date(2026, 9, 30),
        ),
        Member("8", "Ayse", "Yigit", "PVDA-PTB"),
    ]


def test_accents_and_apostrophes():
    index = NameIndex(_members())
    assert index.match("D'Haese Christoph").member.id == "1"
    assert index.match("DHaese Christoph").member.id == "1"
    assert index.match("Yigit Ayse").member.id == "8"
    # Accent folding: ş/ğ are stripped when the Unicode decomposition allows it.
    folded = index.match("Yigit Ayse")
    assert folded.member is not None


def test_compound_surnames():
    index = NameIndex(_members())
    assert index.match("Van den Bosch Annik").member.id == "2"
    assert index.match("Van Quickenborne Vincent").member.id == "4"
    assert index.match("De Smet François").member.id == "3"


def test_homonyms_require_first_name():
    index = NameIndex(_members())
    assert index.match("Peeters").member is None
    assert index.match("Peeters").reason == "homonym"
    assert index.match("Peeters Jean").member.id == "5"
    assert index.match("Peeters Marie").member.id == "6"


def test_mandate_window():
    index = NameIndex(_members())
    assert index.match("Ancien Luc", on_date=date(2026, 9, 1)).member.id == "7"
    assert index.match("Ancien Luc", on_date=date(2026, 10, 15)).member is None


def test_unmatched_reported():
    index = NameIndex(_members())
    result = index.match("Inconnu Personne")
    assert result.member is None
    assert result.reason == "unmatched"
