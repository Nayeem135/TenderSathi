"""Import published tender notices into the database.

Run from the backend folder:

    python -m app.scripts.import_notices                     # the ~30 sample notices
    python -m app.scripts.import_notices --csv notices.csv   # an admin's CSV file
    python -m app.scripts.import_notices --egp               # live notices from e-GP
    python -m app.scripts.import_notices --egp --pages 10    # more e-GP pages

Running it again is safe: notices already stored are updated, not copied.
See app/discovery/sources.py for the CSV columns.
"""

import argparse
import sys
from pathlib import Path

from app.db.session import SessionLocal
from app.core.config import settings
from app.discovery.egp import EgpSource
from app.discovery.importer import import_notices
from app.discovery.sources import CsvSource, NoticeSource, SampleSource, SourceError


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Import tender notices.")
    parser.add_argument("--csv", type=Path, help="a CSV file of notices (default: the sample notices)")
    parser.add_argument(
        "--source-name",
        default="csv",
        help="the source name stored with CSV notices (default: csv)",
    )
    parser.add_argument("--egp", action="store_true", help="read live notices from the public e-GP tender list")
    parser.add_argument(
        "--pages",
        type=int,
        default=settings.egp_max_pages,
        help=f"e-GP pages to read (default: {settings.egp_max_pages})",
    )
    args = parser.parse_args(argv)

    source: NoticeSource
    if args.egp:
        source = EgpSource(
            max_pages=args.pages, page_size=settings.egp_page_size, delay=settings.egp_request_delay
        )
    elif args.csv:
        source = CsvSource(args.csv, args.source_name)
    else:
        source = SampleSource()
    try:
        notices = source.fetch()
        with SessionLocal() as db:
            result = import_notices(db, notices)
    except (SourceError, FileNotFoundError) as exc:
        print(f"Import failed, nothing was stored: {exc}", file=sys.stderr)
        return 1
    print(f"Imported {len(notices)} notices: {result}.")
    skipped = getattr(source, "skipped", [])
    if skipped:
        print(f"{len(skipped)} row(s) could not be read and were skipped:", *skipped[:5], sep="\n  ")
    return 0


if __name__ == "__main__":
    sys.exit(main())
