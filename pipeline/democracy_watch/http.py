from __future__ import annotations

import hashlib
import time
from pathlib import Path

import requests

from democracy_watch.config import Config


class Fetcher:
    def __init__(self, config: Config) -> None:
        self.config = config
        self.session = requests.Session()
        self.session.headers.update(
            {
                "User-Agent": config.user_agent,
                "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                "Accept-Language": "fr,nl;q=0.8,en;q=0.5",
            }
        )
        self._last_request = 0.0

    def _pause(self) -> None:
        elapsed = time.monotonic() - self._last_request
        wait = self.config.request_pause_seconds - elapsed
        if wait > 0:
            time.sleep(wait)

    def get_bytes(self, url: str, dest: Path, refresh: bool = False) -> bytes:
        dest.parent.mkdir(parents=True, exist_ok=True)
        if dest.exists() and dest.stat().st_size > 0 and not refresh:
            return dest.read_bytes()
        self._pause()
        response = self.session.get(url, timeout=60)
        self._last_request = time.monotonic()
        response.raise_for_status()
        dest.write_bytes(response.content)
        checksum = hashlib.sha256(response.content).hexdigest()
        dest.with_suffix(dest.suffix + ".sha256").write_text(checksum + "\n", encoding="utf-8")
        return response.content

    def get_json(self, url: str, dest: Path, refresh: bool = False) -> object:
        import json

        raw = self.get_bytes(url, dest, refresh=refresh)
        return json.loads(raw.decode("utf-8"))
