"""Notice sources and the importer: sample file, CSV, and idempotent upserts."""

from datetime import datetime, timezone
from decimal import Decimal

import pytest
from sqlalchemy import func, select

from app.discovery.importer import import_notices
from app.discovery.sources import CsvSource, NoticeData, SampleSource, SourceError
from app.models import TenderNotice
from app.scripts import import_notices as script

NOW = datetime(2026, 12, 1, 6, 0, tzinfo=timezone.utc)


def count(db) -> int:
    return db.scalar(select(func.count()).select_from(TenderNotice))


def test_sample_source_has_about_thirty_valid_notices():
    notices = SampleSource(now=NOW).fetch()
    assert len(notices) == 30
    assert len({n.source_ref for n in notices}) == 30
    assert {n.category for n in notices} == {"works", "goods", "services"}
    # Some are already closed, so "show closed" has something to show.
    assert any(n.deadline < NOW for n in notices)
    assert all(n.deadline.tzinfo is not None for n in notices)


def test_sample_dates_follow_the_day_of_import():
    first = SampleSource(now=NOW).fetch()[0]
    later = SampleSource(now=NOW.replace(year=2027)).fetch()[0]
    assert later.deadline.year == 2027
    assert (later.deadline - later.published_at) == (first.deadline - first.published_at)


def test_importing_twice_creates_no_duplicates(db_session):
    notices = SampleSource(now=NOW).fetch()

    first = import_notices(db_session, notices)
    second = import_notices(db_session, SampleSource(now=NOW).fetch())

    assert (first.created, first.updated) == (30, 0)
    assert (second.created, second.updated, second.unchanged) == (0, 0, 30)
    assert count(db_session) == 30


def test_a_changed_notice_is_updated_in_place(db_session):
    import_notices(db_session, SampleSource(now=NOW).fetch())
    original = SampleSource(now=NOW).fetch()[0]
    corrected = NoticeData(**{**vars(original), "title": "Corrected title"})

    result = import_notices(db_session, [corrected])

    assert (result.created, result.updated) == (0, 1)
    assert count(db_session) == 30
    stored = db_session.scalar(select(TenderNotice).where(TenderNotice.source_ref == original.source_ref))
    assert stored.title == "Corrected title"


def test_the_same_reference_twice_in_one_import_is_refused(db_session):
    notice = SampleSource(now=NOW).fetch()[0]
    with pytest.raises(SourceError, match="appears twice"):
        import_notices(db_session, [notice, notice])
    assert count(db_session) == 0


CSV_HEADER = (
    "source_ref,title,procuring_entity,category,location,estimated_value,required_turnover,"
    "required_experience_years,tender_security,published_at,deadline,document_url\n"
)


def write_csv(tmp_path, rows: str):
    path = tmp_path / "notices.csv"
    path.write_text(CSV_HEADER + rows, encoding="utf-8")
    return path


def test_csv_source_reads_amounts_dates_and_blanks(tmp_path):
    path = write_csv(
        tmp_path,
        'PWD-77,School building,Public Works Department,Works,Dhaka,"4,50,00,000",,7,,2026-11-20,2026-12-20,\n',
    )
    [notice] = CsvSource(path).fetch()
    assert notice.source == "csv"
    assert notice.category == "works"
    assert notice.estimated_value == Decimal("45000000")
    assert notice.required_turnover is None
    assert notice.required_experience_years == 7
    # A date without a time closes at noon, Bangladesh time (06:00 UTC).
    assert notice.deadline == datetime(2026, 12, 20, 6, 0, tzinfo=timezone.utc)


@pytest.mark.parametrize(
    ("row", "message"),
    [
        (",Title,PWD,works,,,,,,,2026-12-20,\n", "source_ref is required"),
        ("R1,Title,PWD,boats,,,,,,,2026-12-20,\n", "category must be one of"),
        ("R1,Title,PWD,works,,lots,,,,,2026-12-20,\n", "estimated_value must be an amount"),
        ("R1,Title,PWD,works,,,,,,,20/12/2026,\n", "deadline must be a date"),
        ("R1,Title,PWD,works,,,,,,,2026-12-20,ftp://x/a.pdf\n", "document_url must start with"),
    ],
)
def test_csv_errors_name_the_row(tmp_path, row, message):
    path = write_csv(tmp_path, row)
    with pytest.raises(SourceError, match=f"row 2: {message}"):
        CsvSource(path).fetch()


def test_csv_without_required_columns_is_refused(tmp_path):
    path = tmp_path / "bad.csv"
    path.write_text("title,deadline\nRoad,2026-12-20\n", encoding="utf-8")
    with pytest.raises(SourceError, match="missing column"):
        CsvSource(path).fetch()


def test_import_command_runs_and_can_run_again(db_session, monkeypatch, capsys):
    monkeypatch.setattr(script, "SessionLocal", lambda: _NoClose(db_session))

    assert script.main([]) == 0
    assert script.main([]) == 0

    output = capsys.readouterr().out
    assert "30 created" in output
    assert "0 created, 0 updated, 30 unchanged" in output
    assert count(db_session) == 30


def test_import_command_reports_a_bad_csv(tmp_path, capsys):
    path = write_csv(tmp_path, "R1,Title,PWD,boats,,,,,,,2026-12-20,\n")
    assert script.main(["--csv", str(path)]) == 1
    assert "nothing was stored" in capsys.readouterr().err


class _NoClose:
    """Lets the command use the test's session as `with SessionLocal() as db`."""

    def __init__(self, session):
        self.session = session

    def __enter__(self):
        return self.session

    def __exit__(self, *exc):
        return False
