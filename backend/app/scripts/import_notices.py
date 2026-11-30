"""Import published tender notices into the database.

Run from the backend folder:

    python -m app.scripts.import_notices                     # the ~30 sample notices
    python -m app.scripts.import_notices --csv notices.csv   # an admin's CSV file

Running it again is safe: notices already stored are updated, not copied.
See app/discovery/sources.py for the CSV columns.
"""

import argparse
import sys
from pathlib import Path

from app.db.session import SessionLocal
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
    args = parser.parse_args(argv)

    source: NoticeSource = CsvSource(args.csv, args.source_name) if args.csv else SampleSource()
    try:
        notices = source.fetch()
        with SessionLocal() as db:
            result = import_notices(db, notices)
    except (SourceError, FileNotFoundError) as exc:
        print(f"Import failed, nothing was stored: {exc}", file=sys.stderr)
        return 1
    print(f"Imported {len(notices)} notices: {result}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
