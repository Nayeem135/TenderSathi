// Checks the pretend discovery and saved-tender endpoints (mocks.ts) and the
// fit-score rules (mockNotices.ts), so demos behave like the real backend.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { toQueryString, type Notice, type NoticePage, type SavedTender } from "./api";
import { contractCategory, fitReasons, fitScore, sampleNotices } from "./mockNotices";
import { mockRequest } from "./mocks";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

async function call(method: string, path: string, body?: object, token: string | null = null) {
  const pending = mockRequest(method, path, body, token);
  await vi.runAllTimersAsync();
  return pending;
}

async function registerAndLogin(email = "owner@example.com") {
  await call("POST", "/api/auth/register", { email, password: "secret123", firm_name: "Rahman Builders" });
  const login = await call("POST", "/api/auth/login", { email, password: "secret123" });
  return (login.data as { access_token: string }).access_token;
}

async function notices(token: string, query = "") {
  const response = await call("GET", `/api/notices${query}`, undefined, token);
  expect(response.status).toBe(200);
  return response.data as NoticePage;
}

describe("sample notices", () => {
  it("has about thirty, some already closed", () => {
    const all = sampleNotices();
    expect(all.length).toBe(30);
    expect(all.some((n) => new Date(n.deadline).getTime() < Date.now())).toBe(true);
    expect(new Set(all.map((n) => n.source_ref)).size).toBe(all.length);
  });
});

describe("fit score rules", () => {
  const notice = sampleNotices()[0]; // works, 300 lakh turnover, 5 years, open
  const profile = {
    id: 1,
    firm_id: 1,
    business_type: null,
    trade_licence_no: null,
    tin: null,
    vat_reg: null,
    annual_turnover: "35000000.00",
    liquid_assets: null,
    years_of_experience: 8,
    updated_at: "",
  };
  const roadContract = { id: 1, firm_id: 1, title: "Road", client: null, value: "1", type: "Road works", year: 2024 };

  it("gives 100 when every rule is met", () => {
    const reasons = fitReasons(notice, profile, [roadContract]);
    expect(reasons.map((r) => r.status)).toEqual(["met", "met", "met", "met"]);
    expect(fitScore(reasons)).toBe(100);
  });

  it("marks missing profile data as unknown, never as a pass", () => {
    const reasons = fitReasons(notice, undefined, []);
    expect(reasons.map((r) => r.status)).toEqual(["unknown", "unknown", "unknown", "met"]);
    expect(fitScore(reasons)).toBe(25);
  });

  it("marks a requirement the notice does not state as unknown", () => {
    const silent = { ...notice, required_turnover: null, required_experience_years: null };
    const reasons = fitReasons(silent, profile, [roadContract]);
    expect(reasons[0].status).toBe("unknown");
    expect(reasons[1].status).toBe("unknown");
  });

  it("fails turnover and experience below the requirement", () => {
    const small = { ...profile, annual_turnover: "1000000.00", years_of_experience: 2 };
    const reasons = fitReasons(notice, small, [roadContract]);
    expect(reasons[0].status).toBe("not_met");
    expect(reasons[1].status).toBe("not_met");
  });

  it("needs a past contract of the same category", () => {
    const supply = { ...roadContract, type: "Supply of computers" };
    expect(contractCategory(supply.type)).toBe("goods");
    expect(fitReasons(notice, profile, [supply])[2].status).toBe("not_met");
  });

  it("fails the deadline rule once the deadline has passed", () => {
    const later = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
    expect(fitReasons(notice, profile, [roadContract], later)[3].status).toBe("not_met");
  });
});

describe("GET /api/notices", () => {
  it("hides closed notices unless include_closed is set", async () => {
    const token = await registerAndLogin();
    const open = await notices(token, "?page_size=50");
    expect(open.items.every((n) => new Date(n.deadline).getTime() > Date.now())).toBe(true);
    const all = await notices(token, "?page_size=50&include_closed=true");
    expect(all.total).toBe(30);
    expect(open.total).toBeLessThan(all.total);
  });

  it("filters by search text, category, location and value", async () => {
    const token = await registerAndLogin();
    const roads = await notices(token, "?q=road&page_size=50");
    expect(roads.items.length).toBeGreaterThan(0);
    expect(roads.items.every((n) => `${n.title} ${n.procuring_entity}`.toLowerCase().includes("road"))).toBe(true);

    const goods = await notices(token, "?category=goods&page_size=50");
    expect(goods.items.every((n) => n.category === "goods")).toBe(true);

    const sirajganj = await notices(token, "?location=sirajganj&page_size=50");
    expect(sirajganj.items.every((n) => n.location === "Sirajganj")).toBe(true);

    const mid = await notices(token, "?min_value=20000000&max_value=50000000&page_size=50");
    expect(
      mid.items.every((n) => Number(n.estimated_value) >= 20000000 && Number(n.estimated_value) <= 50000000),
    ).toBe(true);
  });

  it("sorts by deadline by default and pages the results", async () => {
    const token = await registerAndLogin();
    const first = await notices(token, "?page_size=5");
    expect(first.items).toHaveLength(5);
    const deadlines = first.items.map((n) => n.deadline);
    expect([...deadlines].sort()).toEqual(deadlines);

    const second = await notices(token, "?page_size=5&page=2");
    expect(second.items[0].id).not.toBe(first.items[0].id);
    expect(second.total).toBe(first.total);
  });

  it("refuses a page size over 50 and an unknown category", async () => {
    const token = await registerAndLogin();
    expect((await call("GET", "/api/notices?page_size=51", undefined, token)).status).toBe(422);
    expect((await call("GET", "/api/notices?category=boats", undefined, token)).status).toBe(422);
  });

  it("needs a login", async () => {
    expect((await call("GET", "/api/notices")).status).toBe(401);
  });
});

describe("saved tenders", () => {
  it("saves, refuses a duplicate, updates and deletes", async () => {
    const token = await registerAndLogin();
    const created = await call("POST", "/api/saved-tenders", { notice_id: 1, note: "Ask the bank" }, token);
    expect(created.status).toBe(201);
    const saved = created.data as SavedTender;
    expect(saved).toMatchObject({ notice_id: 1, status: "interested", note: "Ask the bank", tender_id: null });

    expect((await call("POST", "/api/saved-tenders", { notice_id: 1 }, token)).status).toBe(409);

    const notice = (await call("GET", "/api/notices/1", undefined, token)).data as Notice;
    expect(notice).toMatchObject({ is_saved: true, saved_tender_id: saved.id });

    const patched = await call("PATCH", `/api/saved-tenders/${saved.id}`, { status: "preparing" }, token);
    expect(patched.data).toMatchObject({ status: "preparing", note: "Ask the bank" });

    expect((await call("PATCH", `/api/saved-tenders/${saved.id}`, { status: "won" }, token)).status).toBe(422);
    expect(
      (await call("PATCH", `/api/saved-tenders/${saved.id}`, { note: "x".repeat(1001) }, token)).status,
    ).toBe(422);

    expect((await call("DELETE", `/api/saved-tenders/${saved.id}`, undefined, token)).status).toBe(204);
    expect((await call("GET", "/api/saved-tenders", undefined, token)).data).toEqual([]);
  });

  it("filters the saved list by status", async () => {
    const token = await registerAndLogin();
    const a = (await call("POST", "/api/saved-tenders", { notice_id: 1 }, token)).data as SavedTender;
    await call("POST", "/api/saved-tenders", { notice_id: 2 }, token);
    await call("PATCH", `/api/saved-tenders/${a.id}`, { status: "submitted" }, token);

    const submitted = (await call("GET", "/api/saved-tenders?status=submitted", undefined, token)).data as SavedTender[];
    expect(submitted.map((s) => s.notice_id)).toEqual([1]);
  });

  it("keeps each firm's saved tenders to itself", async () => {
    const first = await registerAndLogin("first@example.com");
    const saved = (await call("POST", "/api/saved-tenders", { notice_id: 1 }, first)).data as SavedTender;

    const second = await registerAndLogin("second@example.com");
    expect((await call("GET", "/api/saved-tenders", undefined, second)).data).toEqual([]);
    expect((await call("PATCH", `/api/saved-tenders/${saved.id}`, { note: "mine" }, second)).status).toBe(404);
    expect((await call("DELETE", `/api/saved-tenders/${saved.id}`, undefined, second)).status).toBe(404);
    // The second firm can still save the same notice for itself.
    expect((await call("POST", "/api/saved-tenders", { notice_id: 1 }, second)).status).toBe(201);
  });

  it("analyses a notice with a PDF link and links the report", async () => {
    const token = await registerAndLogin();
    // Notice 1 has a PDF link.
    const saved = (await call("POST", "/api/saved-tenders", { notice_id: 1 }, token)).data as SavedTender;
    const analysed = (await call("POST", `/api/saved-tenders/${saved.id}/analyze`, undefined, token)).data as SavedTender;
    expect(analysed.tender_id).not.toBeNull();

    const report = await call("GET", `/api/tenders/${analysed.tender_id}/report`, undefined, token);
    expect(report.status).toBe(200);
  });

  it("asks for an upload when the notice has no PDF link", async () => {
    const token = await registerAndLogin();
    // Notice 3 has no PDF link.
    const saved = (await call("POST", "/api/saved-tenders", { notice_id: 3 }, token)).data as SavedTender;
    const response = await call("POST", `/api/saved-tenders/${saved.id}/analyze`, undefined, token);
    expect(response.status).toBe(422);
    expect((response.data as { detail: string }).detail).toMatch(/upload it on the Tenders page/);
  });
});

describe("toQueryString", () => {
  it("leaves out empty values", () => {
    expect(toQueryString({ q: "road", category: "", include_closed: false, page: 2 })).toBe("?q=road&page=2");
    expect(toQueryString({})).toBe("");
  });
});
