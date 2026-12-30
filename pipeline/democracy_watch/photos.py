from __future__ import annotations

from io import BytesIO
from pathlib import Path

from PIL import Image

from democracy_watch.config import Config
from democracy_watch.http import Fetcher
from democracy_watch.names import Member
from democracy_watch.sources import photo_url


def sync_portraits(
    fetcher: Fetcher,
    config: Config,
    members: list[Member],
    refresh: bool = False,
) -> dict[str, str | None]:
    """Download each official portrait once, crop to a square WebP thumbnail."""
    result: dict[str, str | None] = {}
    if not config.photos_enabled:
        # Keep the flag trivial: no downloads, and existing files are left unused.
        return {member.id: None for member in members}

    config.portraits_dir.mkdir(parents=True, exist_ok=True)
    raw_dir = config.raw_dir / "portraits"
    raw_dir.mkdir(parents=True, exist_ok=True)

    for member in members:
        dest = config.portraits_dir / f"{member.id}.webp"
        if dest.exists() and dest.stat().st_size > 0 and not refresh:
            result[member.id] = f"/portraits/{member.id}.webp"
            continue
        raw_path = raw_dir / f"{member.photo_key or member.id}.jpg"
        try:
            data = fetcher.get_bytes(
                photo_url(member.photo_key or member.id, config.legislature),
                raw_path,
                refresh=refresh,
            )
            _write_thumb(data, dest)
            result[member.id] = f"/portraits/{member.id}.webp"
        except Exception:
            result[member.id] = None
    return result


def _write_thumb(data: bytes, dest: Path) -> None:
    image = Image.open(BytesIO(data)).convert("RGB")
    width, height = image.size
    side = min(width, height)
    left = (width - side) // 2
    top = max(0, (height - side) // 5)  # bias toward the face
    if top + side > height:
        top = height - side
    crop = image.crop((left, top, left + side, top + side))
    crop = crop.resize((192, 192), Image.Resampling.LANCZOS)
    dest.parent.mkdir(parents=True, exist_ok=True)
    crop.save(dest, format="WEBP", quality=72, method=6)
