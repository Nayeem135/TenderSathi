// A pretend backend that lives in the browser, used when the .env file has
// VITE_USE_MOCKS=true. It lets the whole frontend be used and demonstrated
// before the real backend has every endpoint (the analysis and report ones
// in particular). Set VITE_USE_MOCKS=false, or leave it out, to use the
// real backend at VITE_API_URL again.
//
// It answers the same addresses as the backend, with the same status codes
// and the same error shape ({ detail, errors }), so api.ts treats its
// answers exactly like real ones. Nothing else in the app knows it exists.
//
// The data is kept in localStorage, so it survives a page refresh. To start
// again from nothing, run localStorage.removeItem("tendersathi_mock_db") in
// the browser console.

import {
  MAX_NOTE_LENGTH,
  MAX_PAGE_SIZE,
  NOTICE_CATEGORIES,
  SAVED_STATUSES,
  type CompanyProfile,
  type Condition,
  type EligibilityStatus,
  type Notice,
  type NoticeCategory,
  type PastContract,
  type ReportItem,
  type SavedStatus,
  type SavedTender,
  type Tender,
  type User,
} from "./api";
import { fitReasons, fitScore, sampleNotices, type BaseNotice } from "./mockNotices";

// What a pretend request returns: the status code and the JSON body.
export type MockResponse = { status: number; data: unknown };

type MockUser = User & { password: string };

type MockDb = {
  nextId: number;
  users: MockUser[];
  profiles: CompanyProfile[];
  contracts: PastContract[];
  tenders: Tender[];
  conditions: (Condition & { tender_id: number })[];
  results: { condition_id: number; status: EligibilityStatus; reason: string }[];
  // Saved notices. The notices themselves are not stored: they come from
  // sampleNotices() each time, so their dates stay relative to today.
  saved: (Omit<SavedTender, "notice"> & { firm_id: number })[];
};

// ---- storage -----------------------------------------------------------------

const DB_KEY = "tendersathi_mock_db";

function emptyDb(): MockDb {
  return {
    nextId: 1,
    users: [],
    profiles: [],
    contracts: [],
    tenders: [],
    conditions: [],
    results: [],
    saved: [],
  };
}

function loadDb(): MockDb {
  try {
    const saved = localStorage.getItem(DB_KEY);
    // Spread over an empty db so data saved by an older version of this
    // file (without the newer lists) still loads.
    return saved ? { ...emptyDb(), ...(JSON.parse(saved) as Partial<MockDb>) } : emptyDb();
  } catch {
    return emptyDb();
  }
}

function saveDb(db: MockDb): void {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // Storage full or blocked: the data just won't survive a refresh.
  }
}

// ---- the sample analysis -----------------------------------------------------

// What "Analyze" finds in every uploaded tender, with the verdict the report
// gives for each. Taken from the backend's sample_conditions.json so the
// demo looks like the backend's own offline mode.
const SAMPLE: {
  category: string;
  text: string;
  page: number;
  clause: string;
  status: EligibilityStatus;
  reason: string;
}[] = [
  {
    category: "required_document",
    text: "The bidder must hold a valid trade licence, renewed for the current financial year.",
    page: 3,
    clause: "4.1(a)",
    status: "met",
    reason: "A trade licence number is recorded in the company profile.",
  },
  {
    category: "required_document",
    text: "The bidder must have a valid tax identification number and VAT registration certificate.",
    page: 3,
    clause: "4.1(b)",
    status: "met",
    reason: "Both a TIN and a VAT registration are recorded in the company profile.",
  },
  {
    category: "experience",
    text: "The bidder must have at least 5 years of general experience in construction works.",
    page: 4,
    clause: "4.2(a)",
    status: "met",
    reason: "The profile shows 8 years of experience, which is at least 5.",
  },
  {
    category: "similar_contracts",
    text: "The bidder must have successfully completed at least 2 works of similar nature, each valued at not less than 150 lakh, within the last 5 years.",
    page: 4,
    clause: "4.2(b)",
    status: "not_met",
    reason: "Only 1 past contract in the last 5 years is worth at least 150 lakh; 2 are needed.",
  },
  {
    category: "turnover",
    text: "The bidder's average annual construction turnover over the last 3 years must be at least 300 lakh.",
    page: 5,
    clause: "4.3(a)",
    status: "met",
    reason: "The annual turnover in the profile is 350 lakh, which is at least 300 lakh.",
  },
  {
    category: "liquid_assets",
    text: "The bidder must show liquid assets or available credit facilities of at least 75 lakh.",
    page: 5,
    clause: "4.3(b)",
    status: "met",
    reason: "The liquid assets in the profile are 90 lakh, which is at least 75 lakh.",
  },
  {
    category: "other",
    text: "The bidder must have key personnel including a site engineer with a B.Sc. in Civil Engineering.",
    page: 6,
    clause: "4.4(a)",
    status: "needs_review",
    reason: "The company profile does not list staff qualifications, so this needs checking by hand.",
  },
];

// ---- helpers -----------------------------------------------------------------

function ok(data: unknown, status = 200): MockResponse {
  return { status, data };
}

function fail(status: number, detail: string, errors?: Record<string, string>): MockResponse {
  return { status, data: errors ? { detail, errors } : { detail } };
}

const NOT_LOGGED_IN = fail(401, "Not authenticated");
const NOT_FOUND = fail(404, "Not found");

// The pretend token is just "mock-token-<user id>".
function userFromToken(db: MockDb, token: string | null): MockUser | undefined {
  const id = Number(token?.replace("mock-token-", ""));
  return db.users.find((user) => user.id === id);
}

function withoutPassword(user: MockUser): User {
  const { password: _password, ...rest } = user;
  return rest;
}

function profileFor(db: MockDb, firmId: number): CompanyProfile {
  let profile = db.profiles.find((item) => item.firm_id === firmId);
  if (!profile) {
    // Like the backend, an empty profile is created on first use.
    profile = {
      id: db.nextId++,
      firm_id: firmId,
      business_type: null,
      trade_licence_no: null,
      tin: null,
      vat_reg: null,
      annual_turnover: null,
      liquid_assets: null,
      years_of_experience: null,
      updated_at: new Date().toISOString(),
    };
    db.profiles.push(profile);
  }
  return profile;
}

// Waits a little, so loading states can be seen as they would be for real.
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Replaces any earlier analysis of the tender with the sample one.
function runSampleAnalysis(db: MockDb, tender: Tender): void {
  const old = new Set(db.conditions.filter((c) => c.tender_id === tender.id).map((c) => c.id));
  db.conditions = db.conditions.filter((c) => !old.has(c.id));
  db.results = db.results.filter((r) => !old.has(r.condition_id));

  for (const sample of SAMPLE) {
    const id = db.nextId++;
    const { status, reason, ...condition } = sample;
    db.conditions.push({ ...condition, id, tender_id: tender.id });
    db.results.push({ condition_id: id, status, reason });
  }
  tender.status = "analyzed";
}

// A notice as one firm sees it: with its fit score and whether it is saved.
function noticeFor(db: MockDb, firmId: number, notice: BaseNotice): Notice {
  const reasons = fitReasons(
    notice,
    db.profiles.find((item) => item.firm_id === firmId),
    db.contracts.filter((item) => item.firm_id === firmId),
  );
  const saved = db.saved.find((item) => item.firm_id === firmId && item.notice_id === notice.id);
  return {
    ...notice,
    fit_score: fitScore(reasons),
    fit_reasons: reasons,
    is_saved: saved !== undefined,
    saved_tender_id: saved?.id ?? null,
  };
}

function savedFor(db: MockDb, firmId: number, saved: MockDb["saved"][number]): SavedTender {
  const notice = sampleNotices().find((item) => item.id === saved.notice_id)!;
  const { firm_id: _firmId, ...rest } = saved;
  return { ...rest, notice: noticeFor(db, firmId, notice) };
}

// Checks a note the same way the backend does. Returns an error or null.
function noteProblem(note: unknown): MockResponse | null {
  if (note === undefined || note === null) return null;
  if (typeof note !== "string") return fail(422, "Invalid note", { note: "The note must be text." });
  if (note.length > MAX_NOTE_LENGTH) {
    return fail(422, "Note too long", { note: `Keep the note under ${MAX_NOTE_LENGTH} characters.` });
  }
  return null;
}

// GET /api/notices: filter, sort and page, like the backend.
function listNoticesFor(db: MockDb, firmId: number, params: URLSearchParams): MockResponse {
  const category = params.get("category") ?? "";
  if (category && !NOTICE_CATEGORIES.includes(category as NoticeCategory)) {
    return fail(422, "Invalid category", { category: "Choose works, goods or services." });
  }
  const sort = params.get("sort") ?? "deadline";
  if (!["deadline", "fit", "newest"].includes(sort)) {
    return fail(422, "Invalid sort", { sort: "Sort by deadline, fit or newest." });
  }
  const page = Math.max(1, Number(params.get("page") ?? 1) || 1);
  const pageSize = Number(params.get("page_size") ?? 20) || 20;
  if (pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
    return fail(422, "Invalid page size", { page_size: `Between 1 and ${MAX_PAGE_SIZE}.` });
  }

  const q = (params.get("q") ?? "").trim().toLowerCase();
  const location = (params.get("location") ?? "").trim().toLowerCase();
  const minValue = params.get("min_value");
  const maxValue = params.get("max_value");
  const from = params.get("deadline_from");
  const to = params.get("deadline_to");
  const includeClosed = params.get("include_closed") === "true";
  const now = Date.now();

  let notices = sampleNotices().filter((notice) => {
    const deadline = new Date(notice.deadline).getTime();
    const day = notice.deadline.slice(0, 10);
    const value = notice.estimated_value === null ? null : Number(notice.estimated_value);
    if (!includeClosed && deadline <= now) return false;
    if (q && !`${notice.title} ${notice.procuring_entity}`.toLowerCase().includes(q)) return false;
    if (category && notice.category !== category) return false;
    if (location && (notice.location ?? "").toLowerCase() !== location) return false;
    // A notice with no stated value cannot be inside a value range.
    if (minValue && (value === null || value < Number(minValue))) return false;
    if (maxValue && (value === null || value > Number(maxValue))) return false;
    if (from && day < from) return false;
    if (to && day > to) return false;
    return true;
  }).map((notice) => noticeFor(db, firmId, notice));

  const byDeadline = (a: Notice, b: Notice) => a.deadline.localeCompare(b.deadline);
  if (sort === "deadline") notices.sort(byDeadline);
  if (sort === "fit") notices.sort((a, b) => b.fit_score - a.fit_score || byDeadline(a, b));
  if (sort === "newest") notices.sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""));

  const total = notices.length;
  notices = notices.slice((page - 1) * pageSize, page * pageSize);
  return ok({ items: notices, total, page, page_size: pageSize });
}

// ---- the pretend endpoints ---------------------------------------------------

export async function mockRequest(
  method: string,
  path: string,
  body: object | FormData | undefined,
  token: string | null,
): Promise<MockResponse> {
  // Analysis is slow in real life; make it slow here too.
  await wait(path.endsWith("/analyze") ? 1500 : 300);

  const db = loadDb();
  const response = route(db, method, path, body, token);
  saveDb(db);
  return response;
}

function route(
  db: MockDb,
  method: string,
  path: string,
  body: object | FormData | undefined,
  token: string | null,
): MockResponse {
  const json = (body ?? {}) as Record<string, unknown>;

  // ---- auth, no token needed

  if (method === "POST" && path === "/api/auth/register") {
    const email = String(json.email ?? "").trim().toLowerCase();
    if (db.users.some((user) => user.email === email)) {
      return fail(409, "Email already registered", {
        email: "An account with this email already exists",
      });
    }
    const firm = { id: db.nextId++, name: String(json.firm_name ?? "").trim() };
    const user: MockUser = {
      id: db.nextId++,
      email,
      password: String(json.password ?? ""),
      role: "owner",
      firm_id: firm.id,
      firm,
      created_at: new Date().toISOString(),
    };
    db.users.push(user);
    return ok(withoutPassword(user), 201);
  }

  if (method === "POST" && path === "/api/auth/login") {
    const email = String(json.email ?? "").trim().toLowerCase();
    const user = db.users.find((item) => item.email === email);
    if (!user || user.password !== json.password) {
      return fail(401, "Invalid email or password");
    }
    return ok({ access_token: `mock-token-${user.id}`, token_type: "bearer" });
  }

  if (method === "GET" && path === "/api/public/summary") {
    return ok({ open_notices: 0, live_egp_notices: 0, districts: 0, latest: [] });
  }

  // No Google or Apple in the pretend backend: the buttons say they are not set up.
  if (method === "GET" && path === "/api/auth/providers") {
    return ok({ google_client_id: null, apple_client_id: null, apple_redirect_uri: null });
  }

  // ---- everything else needs a logged-in user with a firm

  const user = userFromToken(db, token);
  if (!user || user.firm_id === null) return NOT_LOGGED_IN;
  const firmId = user.firm_id;

  if (method === "GET" && path === "/api/auth/me") {
    return ok(withoutPassword(user));
  }

  // ---- deadline reminders (kept in localStorage like the rest)

  if (path === "/api/notifications/settings") {
    const key = `tendersathi_mock_reminders_${user.id}`;
    if (method === "PUT") localStorage.setItem(key, String(Boolean(json.email_reminders)));
    return ok({
      email: user.email,
      email_reminders: localStorage.getItem(key) !== "false",
      reminder_days: [1, 3, 7],
      delivery: "outbox",
      server_enabled: true,
    });
  }

  if (method === "POST" && path === "/api/notifications/test") {
    return ok({ delivery: "outbox", detail: "Demo data: no email is sent.", tenders: 0 });
  }

  // ---- company profile

  if (path === "/api/profile") {
    const profile = profileFor(db, firmId);
    if (method === "GET") return ok(profile);
    if (method === "PUT") {
      Object.assign(profile, json, { updated_at: new Date().toISOString() });
      return ok(profile);
    }
  }

  if (path === "/api/profile/contracts") {
    if (method === "GET") {
      return ok(db.contracts.filter((item) => item.firm_id === firmId));
    }
    if (method === "POST") {
      const contract = { ...(json as object), id: db.nextId++, firm_id: firmId } as PastContract;
      db.contracts.push(contract);
      return ok(contract, 201);
    }
  }

  const contractMatch = path.match(/^\/api\/profile\/contracts\/(\d+)$/);
  if (method === "DELETE" && contractMatch) {
    const id = Number(contractMatch[1]);
    const index = db.contracts.findIndex((item) => item.id === id && item.firm_id === firmId);
    if (index === -1) return NOT_FOUND;
    db.contracts.splice(index, 1);
    return ok(null, 204);
  }

  // ---- tenders

  if (path === "/api/tenders") {
    if (method === "GET") {
      const mine = db.tenders.filter((item) => item.firm_id === firmId);
      return ok(mine.sort((a, b) => b.uploaded_at.localeCompare(a.uploaded_at)));
    }
    if (method === "POST" && body instanceof FormData) {
      const file = body.get("file");
      if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".pdf")) {
        return fail(415, "Unsupported file type", { file: "Only PDF files are accepted" });
      }
      const title = String(body.get("title") ?? "").trim() || file.name.replace(/\.pdf$/i, "");
      const tender: Tender = {
        id: db.nextId++,
        firm_id: firmId,
        title,
        status: "uploaded",
        uploaded_at: new Date().toISOString(),
      };
      db.tenders.push(tender);
      return ok(tender, 201);
    }
  }

  const deleteMatch = path.match(/^\/api\/tenders\/(\d+)$/);
  if (method === "DELETE" && deleteMatch) {
    const index = db.tenders.findIndex((t) => t.id === Number(deleteMatch[1]) && t.firm_id === firmId);
    if (index === -1) return NOT_FOUND;
    const [removed] = db.tenders.splice(index, 1);
    const gone = new Set(db.conditions.filter((c) => c.tender_id === removed.id).map((c) => c.id));
    db.conditions = db.conditions.filter((c) => !gone.has(c.id));
    db.results = db.results.filter((r) => !gone.has(r.condition_id));
    return ok(null, 204);
  }

  const tenderMatch = path.match(/^\/api\/tenders\/(\d+)\/(analyze|conditions|report)$/);
  if (tenderMatch) {
    const tender = db.tenders.find(
      (item) => item.id === Number(tenderMatch[1]) && item.firm_id === firmId,
    );
    if (!tender) return NOT_FOUND;
    const action = tenderMatch[2];

    if (method === "POST" && action === "analyze") {
      runSampleAnalysis(db, tender);
      return ok({ conditions: SAMPLE.length });
    }

    const conditions = db.conditions.filter((c) => c.tender_id === tender.id);

    if (method === "GET" && action === "conditions") {
      return ok(conditions.map(({ tender_id: _tenderId, ...condition }) => condition));
    }

    if (method === "GET" && action === "report") {
      const results: ReportItem[] = conditions.map(({ tender_id: _tenderId, ...condition }) => {
        const result = db.results.find((r) => r.condition_id === condition.id);
        return {
          ...condition,
          status: result?.status ?? "needs_review",
          reason: result?.reason ?? "No verdict was recorded for this condition.",
        };
      });
      return ok({ tender, results });
    }
  }

  // ---- tender discovery. These addresses can carry a query string.

  const [pathname, queryString = ""] = path.split("?");
  const params = new URLSearchParams(queryString);

  if (method === "GET" && pathname === "/api/notices") {
    return listNoticesFor(db, firmId, params);
  }

  const noticeMatch = pathname.match(/^\/api\/notices\/(\d+)$/);
  if (method === "GET" && noticeMatch) {
    const notice = sampleNotices().find((item) => item.id === Number(noticeMatch[1]));
    return notice ? ok(noticeFor(db, firmId, notice)) : NOT_FOUND;
  }

  // ---- saved tenders. Only ever this firm's.

  if (pathname === "/api/saved-tenders") {
    if (method === "GET") {
      const status = params.get("status") ?? "";
      if (status && !SAVED_STATUSES.includes(status as SavedStatus)) {
        return fail(422, "Invalid status", { status: "Unknown status." });
      }
      const sort = params.get("sort") ?? "deadline";
      const list = db.saved
        .filter((item) => item.firm_id === firmId && (!status || item.status === status))
        .map((item) => savedFor(db, firmId, item));
      list.sort((a, b) =>
        sort === "saved_at" ? b.saved_at.localeCompare(a.saved_at) : a.notice.deadline.localeCompare(b.notice.deadline),
      );
      return ok(list);
    }
    if (method === "POST") {
      const noticeId = Number(json.notice_id);
      if (!sampleNotices().some((item) => item.id === noticeId)) return NOT_FOUND;
      if (db.saved.some((item) => item.firm_id === firmId && item.notice_id === noticeId)) {
        return fail(409, "You have already saved this tender.");
      }
      const problem = noteProblem(json.note);
      if (problem) return problem;
      const now = new Date().toISOString();
      const saved = {
        id: db.nextId++,
        firm_id: firmId,
        notice_id: noticeId,
        status: "interested" as SavedStatus,
        note: (json.note as string | undefined)?.trim() || null,
        tender_id: null,
        saved_at: now,
        updated_at: now,
      };
      db.saved.push(saved);
      return ok(savedFor(db, firmId, saved), 201);
    }
  }

  const savedMatch = pathname.match(/^\/api\/saved-tenders\/(\d+)(\/analyze)?$/);
  if (savedMatch) {
    // Another firm's saved tender answers 404, as if it did not exist.
    const saved = db.saved.find((item) => item.id === Number(savedMatch[1]) && item.firm_id === firmId);
    if (!saved) return NOT_FOUND;

    if (method === "PATCH" && !savedMatch[2]) {
      if (json.status !== undefined && !SAVED_STATUSES.includes(json.status as SavedStatus)) {
        return fail(422, "Invalid status", { status: "Unknown status." });
      }
      const problem = noteProblem(json.note);
      if (problem) return problem;
      if (json.status !== undefined) saved.status = json.status as SavedStatus;
      if (json.note !== undefined) saved.note = (json.note as string | null)?.trim() || null;
      saved.updated_at = new Date().toISOString();
      return ok(savedFor(db, firmId, saved));
    }

    if (method === "DELETE" && !savedMatch[2]) {
      db.saved = db.saved.filter((item) => item !== saved);
      return ok(null, 204);
    }

    if (method === "POST" && savedMatch[2]) {
      const notice = sampleNotices().find((item) => item.id === saved.notice_id)!;
      if (!notice.document_url?.toLowerCase().endsWith(".pdf")) {
        return fail(
          422,
          "This notice has no link to a PDF tender document. Download the document from the " +
            "procuring entity and upload it on the Tenders page to analyse it.",
        );
      }
      // Reuse the tender made last time, so analysing again updates it.
      let tender = db.tenders.find((item) => item.id === saved.tender_id && item.firm_id === firmId);
      if (!tender) {
        tender = {
          id: db.nextId++,
          firm_id: firmId,
          title: notice.title,
          status: "uploaded",
          uploaded_at: new Date().toISOString(),
        };
        db.tenders.push(tender);
      }
      runSampleAnalysis(db, tender);
      saved.tender_id = tender.id;
      saved.updated_at = new Date().toISOString();
      return ok(savedFor(db, firmId, saved));
    }
  }

  return NOT_FOUND;
}
