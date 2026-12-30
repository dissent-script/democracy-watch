from datetime import date

from democracy_watch.sources import parse_french_date, split_listed_name


def test_french_date():
    assert parse_french_date("17 décembre 2026") == date(2026, 12, 17)
    assert parse_french_date("8 octobre 2026") == date(2026, 10, 8)


def test_listed_name_compound_surname():
    assert split_listed_name("Van Quickenborne Vincent") == ("Van Quickenborne", "Vincent")
    assert split_listed_name("Aerts Staf") == ("Aerts", "Staf")
    assert split_listed_name("D'Haese Christoph") == ("D'Haese", "Christoph")
