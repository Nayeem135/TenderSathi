"""Reading notices from e-GP's public tender list (no network: canned HTML)."""

from datetime import datetime, timezone

import httpx
import pytest

from app.discovery.egp import EgpSource, find_district, parse_page
from app.discovery.importer import import_notices
from app.discovery.sources import SourceError


def row(n, tender_id, ref, nature, title, entity_lines, published, closing):
    entity = ",<br/> ".join(entity_lines)
    return (
        f"<tr class='bgColor-white'><td class=\"t-align-center\">{n}</td>"
        f"<td class=\"t-align-center\">{tender_id},<br/>{ref},<br/><label>Live</label></td>"
        f"<td class=\"t-align-left\">{nature},<br /><form><input type=\"hidden\" name=\"id\" value=\"{tender_id}\" />"
        f"<a href='javascript:void(0);'><span id='tenderBrief_{n}'><p>{title}</p>\n</span></a></form></td>"
        f"<td class=\"t-align-left\">{entity}</td>"
        f"<td class=\"t-align-center\">NCT,<br /> OTM</td>"
        f"<td class=\"t-align-center\">{published},<br />{closing}</td></tr>"
    )


PAGE_1 = (
    row(1, "1383094", "e-GP/RangaW-28/2026-2027", "Goods",
        "Supply of spare parts for a water tanker &amp; pump",
        ["Ministry of Road Transport and Bridges", "Road Transport and Highways Division",
         "Roads &amp; Highways Department (RHD)", "Workshop Division, Rangamati"],
        "07-Dec-2026 12:12", "21-Dec-2026 16:15")
    + row(2, "1390001", "LGED/W-1", "Works", "Construction of a culvert at Ullapara upazila",
          ["Ministry of LGRD", "Local Government Division", "LGED", "Office of the Executive Engineer, Sirajganj"],
          "06-Dec-2026 10:00", "05-Jan-2027 12:00")
    + "<tr><td>broken</td></tr>"
    + '<input type="hidden" id="cntTenBrief" value="2"><input type="hidden" id="totalPages" value="2">'
)
PAGE_2 = (
    row(1, "1390002", "BR/S-9", "Services", "Security services for Comilla station",
        ["Ministry of Railways", "Bangladesh Railway"], "05-Dec-2026 09:00", "20-Dec-2026 15:00")
    + '<input type="hidden" id="totalPages" value="2">'
)


def test_a_page_is_read_into_notices():
    notices, total_pages, skipped = parse_page(PAGE_1)
    assert total_pages == 2
    assert skipped == ["expected 6 columns, got 1"]
    first, second = notices
    assert first.source == "egp" and first.source_ref == "1383094"
    assert first.category == "goods"
    assert first.title == "Supply of spare parts for a water tanker & pump"
    assert first.procuring_entity == "Roads & Highways Department (RHD), Workshop Division, Rangamati"
    assert first.location == "Rangamati"
    # 16:15 in Bangladesh (UTC+6) is 10:15 UTC.
    assert first.deadline == datetime(2026, 12, 21, 10, 15, tzinfo=timezone.utc)
    assert first.published_at == datetime(2026, 12, 7, 6, 12, tzinfo=timezone.utc)
    assert first.document_url.endswith("ViewTender.jsp?id=1383094&h=t")
    assert second.category == "works" and second.location == "Sirajganj"


def test_old_district_spellings_are_recognised():
    assert find_district("RRF, Barisal") == "Barishal"
    assert find_district("Security services for Comilla station") == "Cumilla"
    assert find_district("Head office") is None


def test_fetch_reads_every_page_then_stops():
    seen = []

    def handler(request: httpx.Request) -> httpx.Response:
        page = dict(httpx.QueryParams(request.content.decode()))["pageNo"]
        seen.append(page)
        return httpx.Response(200, text=PAGE_1 if page == "1" else PAGE_2)

    source = EgpSource(max_pages=5, delay=0, client=httpx.Client(transport=httpx.MockTransport(handler)))
    notices = source.fetch()
    assert seen == ["1", "2"]
    assert [n.source_ref for n in notices] == ["1383094", "1390001", "1390002"]
    assert notices[2].category == "services" and notices[2].location == "Cumilla"
    assert source.skipped == ["page 1: expected 6 columns, got 1"]


def test_fetch_stops_at_max_pages():
    calls = []

    def handler(request):
        calls.append(1)
        return httpx.Response(200, text=PAGE_1)

    EgpSource(max_pages=1, delay=0, client=httpx.Client(transport=httpx.MockTransport(handler))).fetch()
    assert len(calls) == 1


def test_a_server_error_is_a_source_error():
    client = httpx.Client(transport=httpx.MockTransport(lambda r: httpx.Response(503)))
    with pytest.raises(SourceError, match="page 1"):
        EgpSource(delay=0, client=client).fetch()


def test_importing_twice_updates_instead_of_copying(db_session):
    notices, _, _ = parse_page(PAGE_1)
    assert import_notices(db_session, notices).created == 2
    again = import_notices(db_session, notices)
    assert (again.created, again.unchanged) == (0, 2)
