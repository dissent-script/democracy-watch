from __future__ import annotations

import os
import tomllib
from dataclasses import dataclass
from datetime import date
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]


def _as_bool(value: str | None, default: bool) -> bool:
    if value is None or value.strip() == "":
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class Config:
    legislature: int
    start_date: date
    end_date: date
    photos_enabled: bool
    user_agent: str
    request_pause_seconds: float
    raw_dir: Path
    processed_dir: Path
    site_data_dir: Path
    portraits_dir: Path
    root: Path = ROOT


def load_config(path: Path | None = None) -> Config:
    cfg_path = path or (ROOT / "pipeline" / "config.toml")
    data = tomllib.loads(cfg_path.read_text(encoding="utf-8"))
    end_raw = str(data.get("end_date") or "").strip()
    photos = _as_bool(os.environ.get("DW_PHOTOS_ENABLED"), bool(data.get("photos_enabled", True)))
    return Config(
        legislature=int(data["legislature"]),
        start_date=date.fromisoformat(str(data["start_date"])),
        end_date=date.fromisoformat(end_raw) if end_raw else date.today(),
        photos_enabled=photos,
        user_agent=str(data["user_agent"]),
        request_pause_seconds=float(data.get("request_pause_seconds", 0.35)),
        raw_dir=ROOT / str(data["raw_dir"]),
        processed_dir=ROOT / str(data["processed_dir"]),
        site_data_dir=ROOT / str(data["site_data_dir"]),
        portraits_dir=ROOT / str(data["portraits_dir"]),
    )
