from __future__ import annotations

import argparse
import json
from datetime import date

from democracy_watch.config import load_config
from democracy_watch.export import write_outputs
from democracy_watch.http import Fetcher
from democracy_watch.mandates import enrich_mandates, lookup_former_member
from democracy_watch.metrics import aggregate, build_session_record
from democracy_watch.names import NameIndex
from democracy_watch.parse_report import parse_report_html
from democracy_watch.photos import sync_portraits
from democracy_watch.sources import fetch_listing, fetch_members, fetch_report


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Democracy Watch data pipeline")
    parser.add_argument("--refresh", action="store_true", help="Re-download cached sources")
    parser.add_argument("--skip-photos", action="store_true", help="Do not download portraits")
    parser.add_argument("--start", help="Override start date YYYY-MM-DD")
    parser.add_argument("--end", help="Override end date YYYY-MM-DD")
    args = parser.parse_args(argv)

    config = load_config()
    if args.start or args.end or args.skip_photos:
        config = config.__class__(
            legislature=config.legislature,
            start_date=date.fromisoformat(args.start) if args.start else config.start_date,
            end_date=date.fromisoformat(args.end) if args.end else config.end_date,
            photos_enabled=False if args.skip_photos else config.photos_enabled,
            user_agent=config.user_agent,
            request_pause_seconds=config.request_pause_seconds,
            raw_dir=config.raw_dir,
            processed_dir=config.processed_dir,
            site_data_dir=config.site_data_dir,
            portraits_dir=config.portraits_dir,
        )

    fetcher = Fetcher(config)
    print(f"Listing plenary sessions for legislature {config.legislature}…")
    listing = fetch_listing(fetcher, config, refresh=args.refresh)
    selected = [s for s in listing if config.start_date <= s.date <= config.end_date]
    print(f"{len(selected)} sessions in {config.start_date} → {config.end_date}")

    print("Fetching official member list…")
    listed = fetch_members(fetcher, config, refresh=args.refresh)
    print(f"{len(listed)} current members")
    members = enrich_mandates(fetcher, config, listed, refresh=args.refresh)

    reports = []
    for session in selected:
        path = fetch_report(fetcher, config, session, refresh=args.refresh)
        report = parse_report_html(path.read_bytes())
        reports.append((session, report))
        print(
            f"  séance {session.number:03d} {session.date} "
            f"votes={len(report.votes)} excused_list={report.excused_list_found}"
        )

    # Discover former members named in votes but absent from the current list.
    index = NameIndex(members)
    extra_names: set[str] = set()
    for session, report in reports:
        for vote in report.votes:
            for name in vote.yes + vote.no + vote.abstain:
                if index.match(name, on_date=session.date).member is None:
                    extra_names.add(name)
        for item in report.excused:
            if index.match(item.name, on_date=session.date).member is None:
                extra_names.add(item.name)

    known_ids = {m.id for m in members}
    for name in sorted(extra_names):
        former = lookup_former_member(fetcher, config, name, refresh=args.refresh)
        if former and former.id not in known_ids:
            members.append(former)
            known_ids.add(former.id)
            print(f"  added former/other member from vote list: {former.report_name}")

    index = NameIndex(members)
    sessions = []
    unmatched: list[dict] = []
    name_mentions = 0
    for session, report in reports:
        day = session.date
        if report.date_iso:
            day = date.fromisoformat(report.date_iso)
        record, misses = build_session_record(
            session_id=f"{config.legislature}-{session.number:03d}",
            number=session.number,
            day=day,
            slot=session.slot,
            status=session.status,
            html_url=session.html_url,
            pdf_url=session.pdf_url,
            report=report,
            index=index,
            members=members,
        )
        for vote in report.votes:
            name_mentions += len(vote.yes) + len(vote.no) + len(vote.abstain)
        sessions.append(record)
        unmatched.extend(misses)

    portraits = sync_portraits(fetcher, config, members, refresh=args.refresh)
    aggregates = aggregate(members, sessions)
    unmatched_mentions = len(unmatched)
    match_stats = {
        "name_mentions": name_mentions,
        "unmatched_mentions": unmatched_mentions,
        "unmatched_rate": (unmatched_mentions / name_mentions) if name_mentions else 0.0,
        "unique_unmatched": sorted({row["name"] for row in unmatched}),
    }
    write_outputs(config, members, sessions, aggregates, unmatched, portraits, match_stats)

    print(json.dumps({"counts": {
        "sessions": len(sessions),
        "votes": sum(len(s.votes) for s in sessions),
        "members": len(members),
        "unmatched_mentions": unmatched_mentions,
        "unmatched_rate": match_stats["unmatched_rate"],
    }, "unique_unmatched": match_stats["unique_unmatched"]}, ensure_ascii=False, indent=2))
    return 0
