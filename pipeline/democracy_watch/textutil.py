from __future__ import annotations

import re
import unicodedata


_WS = re.compile(r"\s+")
_NON_ALNUM = re.compile(r"[^a-z0-9]+")


def collapse_ws(value: str) -> str:
    return _WS.sub(" ", value.replace("\xa0", " ")).strip()


def strip_accents(value: str) -> str:
    decomposed = unicodedata.normalize("NFKD", value)
    return "".join(ch for ch in decomposed if not unicodedata.combining(ch))


def normalize_name(value: str) -> str:
    """Accent-, case- and punctuation-insensitive name key."""
    text = strip_accents(collapse_ws(value)).lower()
    # Drop apostrophes so D'Haese and DHaese collapse to the same key.
    text = text.replace("'", "").replace("'", "").replace("'", "").replace("`", "")
    text = _NON_ALNUM.sub(" ", text)
    return collapse_ws(text)


def slugify(value: str) -> str:
    text = normalize_name(value).replace(" ", "-")
    return text or "inconnu"
