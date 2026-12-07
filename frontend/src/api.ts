// The one place that talks to the backend. Pages never call fetch()
// themselves; they call the functions exported from this file.
//
// It does three jobs:
// 1. reads the backend address from .env (VITE_API_URL),
// 2. adds the login token (JWT) to every request,
// 3. sends the user to the login page when the backend answers 401
//    ("you are not logged in", for example because the token has expired).

import { mockRequest } from "./mocks";
import { apiBaseUrl } from "./native";

// import.meta.env holds the values from the .env file. If VITE_API_URL is
// not set, fall back to the usual local backend address. In the Android app
// the address is the one entered on the sign-in screen (see native.ts).

// With VITE_USE_MOCKS=true in .env, no request reaches the backend; the
// pretend backend in mocks.ts answers instead. See that file.
export const USE_MOCKS: boolean = import.meta.env.VITE_USE_MOCKS === "true";

// ---- the token ---------------------------------------------------------------
// The token is kept in the browser's localStorage so the user stays logged
// in after refreshing the page.

const TOKEN_KEY = "tendersathi_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

// ---- errors ------------------------------------------------------------------

// The backend reports problems as { detail: "...", errors: { field: "..." } }.
// ApiError carries both parts, so a page can show the general message at the
// top of a form and each field's message under that field.
export class ApiError extends Error {
  status: number;
  fieldErrors: Record<string, string>;

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

// Turns anything that was thrown into a message that can be shown to the user.
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

// ---- the request helper ------------------------------------------------------

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  // A plain object is sent as JSON. A FormData (used for file upload) is
  // sent as it is.
  body?: object | FormData;
  // false for login and register, which are used before there is a token.
  auth?: boolean;
};

// Sends one request and returns the JSON answer.
// <T> is the type of the answer, for example request<Tender[]>("/api/tenders").
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = true } = options;
  const headers: Record<string, string> = {};

  // Job 2: attach the token.
  const token = auth ? getToken() : null;
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // For a file upload the browser sets the Content-Type itself.
  const isForm = body instanceof FormData;
  if (body && !isForm) {
    headers["Content-Type"] = "application/json";
  }

  // The status code and the JSON answer, from the real backend or the mock.
  let status: number;
  let data: any;

  if (USE_MOCKS) {
    ({ status, data } = await mockRequest(method, path, body, token));
  } else {
    let response: Response;
    try {
      response = await fetch(apiBaseUrl() + path, {
        method,
        headers,
        body: isForm ? body : body ? JSON.stringify(body) : undefined,
      });
    } catch {
      // fetch() itself fails when the backend is not running or there is no network.
      throw new ApiError(0, "Cannot reach the server. Check that the backend is running.");
    }
    status = response.status;
    // Read the JSON answer. If the body is empty or not JSON, use null.
    data = await response.json().catch(() => null);
  }

  // Job 3: the token was refused, so log out and go to the login page.
  if (status === 401 && token) {
    clearToken();
    window.location.assign("/login");
    throw new ApiError(401, "Your session has ended. Please log in again.");
  }

  // 204 means "done, nothing to send back" (used by delete).
  if (status === 204) {
    return undefined as T;
  }

  if (status < 200 || status >= 300) {
    const message = typeof data?.detail === "string" ? data.detail : "Something went wrong.";
    throw new ApiError(status, message, data?.errors ?? {});
  }
  return data as T;
}

// ---- auth (FR-01) ------------------------------------------------------------

export type Firm = { id: number; name: string };

export type User = {
  id: number;
  email: string;
  role: string;
  firm_id: number | null;
  firm: Firm | null;
  created_at: string;
};

// Creates the user and their firm. Does not log them in.
export function register(email: string, password: string, firmName: string): Promise<User> {
  return request<User>("/api/auth/register", {
    method: "POST",
    body: { email, password, firm_name: firmName },
    auth: false,
  });
}

// Returns the token for a correct email and password.
export function login(email: string, password: string): Promise<{ access_token: string }> {
  return request<{ access_token: string }>("/api/auth/login", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
}

// The logged-in user and their firm.
export function getMe(): Promise<User> {
  return request<User>("/api/auth/me");
}

// ---- the public website ------------------------------------------------------

// A published notice as the website shows it, before anyone signs in.
export type PublicNotice = {
  id: number;
  source: string;
  source_ref: string;
  title: string;
  procuring_entity: string;
  category: NoticeCategory;
  location: string | null;
  deadline: string;
  published_at: string | null;
};

export type PublicSummary = {
  open_notices: number;
  live_egp_notices: number;
  districts: number;
  latest: PublicNotice[];
};

export function getPublicSummary(): Promise<PublicSummary> {
  return request<PublicSummary>("/api/public/summary", { auth: false });
}

// ---- sign in with Google / Apple --------------------------------------------

// Which providers the server has set up. null means that button is off.
export type AuthProviders = {
  google_client_id: string | null;
  apple_client_id: string | null;
  apple_redirect_uri: string | null;
};

export function getAuthProviders(): Promise<AuthProviders> {
  return request<AuthProviders>("/api/auth/providers", { auth: false });
}

// Sends the ID token from Google or Apple. For a new account the server
// answers 422 with a firm_name field error; send again with firmName.
export function socialSignIn(
  provider: "google" | "apple",
  idToken: string,
  firmName?: string,
): Promise<{ access_token: string }> {
  const body =
    provider === "google" ? { credential: idToken, firm_name: firmName } : { id_token: idToken, firm_name: firmName };
  return request<{ access_token: string }>(`/api/auth/${provider}`, { method: "POST", body, auth: false });
}

// ---- deadline reminder emails -------------------------------------------------

export type ReminderSettings = {
  email: string;
  email_reminders: boolean;
  // Days before a deadline when a reminder goes out, e.g. [1, 3, 7].
  reminder_days: number[];
  // "smtp": real emails. "outbox": saved as files on the server.
  delivery: "smtp" | "outbox";
  server_enabled: boolean;
};

export function getReminderSettings(): Promise<ReminderSettings> {
  return request<ReminderSettings>("/api/notifications/settings");
}

export function updateReminderSettings(emailReminders: boolean): Promise<ReminderSettings> {
  return request<ReminderSettings>("/api/notifications/settings", {
    method: "PUT",
    body: { email_reminders: emailReminders },
  });
}

export function sendTestReminder(): Promise<{ delivery: string; detail: string; tenders: number }> {
  return request("/api/notifications/test", { method: "POST" });
}

// ---- company profile (FR-02) -------------------------------------------------

// What the user can edit. Money amounts travel as text ("30000000.00") so
// that no precision is lost; null means "not filled in".
export type CompanyProfileInput = {
  business_type: string | null;
  trade_licence_no: string | null;
  tin: string | null;
  vat_reg: string | null;
  annual_turnover: string | null;
  liquid_assets: string | null;
  years_of_experience: number | null;
};

// What the server sends back: the same fields plus the ones it fills in.
export type CompanyProfile = CompanyProfileInput & {
  id: number;
  firm_id: number;
  updated_at: string;
};

export type PastContractInput = {
  title: string;
  client: string | null;
  value: string;
  type: string | null;
  year: number;
};

export type PastContract = PastContractInput & { id: number; firm_id: number };

export function getProfile(): Promise<CompanyProfile> {
  return request<CompanyProfile>("/api/profile");
}

// Replaces the whole profile, so every field must be sent.
export function saveProfile(profile: CompanyProfileInput): Promise<CompanyProfile> {
  return request<CompanyProfile>("/api/profile", { method: "PUT", body: profile });
}

export function listContracts(): Promise<PastContract[]> {
  return request<PastContract[]>("/api/profile/contracts");
}

export function addContract(contract: PastContractInput): Promise<PastContract> {
  return request<PastContract>("/api/profile/contracts", { method: "POST", body: contract });
}

export function deleteContract(id: number): Promise<void> {
  return request<void>(`/api/profile/contracts/${id}`, { method: "DELETE" });
}

// ---- tenders (FR-09 to FR-11) ------------------------------------------------

// The largest PDF the backend accepts (its MAX_UPLOAD_SIZE_MB setting).
// Checked in the browser too, so the user is told before a long upload.
export const MAX_UPLOAD_MB = 20;

export type Tender = {
  id: number;
  firm_id: number;
  title: string;
  status: string;
  uploaded_at: string;
};

// One requirement found in a tender document.
export type Condition = {
  id: number;
  category: string;
  text: string;
  page: number | null;
  clause: string | null;
};

export function listTenders(): Promise<Tender[]> {
  return request<Tender[]>("/api/tenders");
}

// A file cannot be sent as JSON, so it goes in a FormData, the same
// format an HTML form uses for uploads.
export function uploadTender(file: File, title: string): Promise<Tender> {
  const form = new FormData();
  form.append("file", file);
  if (title.trim() !== "") {
    form.append("title", title.trim());
  }
  return request<Tender>("/api/tenders", { method: "POST", body: form });
}

// Deletes the tender, its analysis and its PDF. Cannot be undone.
export function deleteTender(tenderId: number): Promise<void> {
  return request<void>(`/api/tenders/${tenderId}`, { method: "DELETE" });
}

// Asks the backend to read the PDF, work out its conditions, and check each
// one against the company profile. This can take a while for a long
// document. Run it again after changing the profile to update the report.
export function analyzeTender(tenderId: number): Promise<unknown> {
  return request<unknown>(`/api/tenders/${tenderId}/analyze`, { method: "POST" });
}

// The conditions found by the last analysis of this tender.
export function getConditions(tenderId: number): Promise<Condition[]> {
  return request<Condition[]>(`/api/tenders/${tenderId}/conditions`);
}

// ---- eligibility report (FR-12 to FR-14) -------------------------------------

export type EligibilityStatus = "met" | "not_met" | "needs_review";

// One condition together with the verdict on whether the firm meets it.
export type ReportItem = Condition & {
  status: EligibilityStatus;
  reason: string;
};

export type EligibilityReport = {
  tender: Tender;
  results: ReportItem[];
};

// The verdict for every condition of a tender, and the tender itself. The
// backend also sends the counts; the report page works them out itself.
export function getReport(tenderId: number): Promise<EligibilityReport> {
  return request<EligibilityReport>(`/api/tenders/${tenderId}/report`);
}

// ---- tender discovery --------------------------------------------------------

// Published tender notices that every firm can browse, before any PDF is
// uploaded. Each one comes with a "fit score" for the logged-in firm.

export type NoticeCategory = "works" | "goods" | "services";
export const NOTICE_CATEGORIES: NoticeCategory[] = ["works", "goods", "services"];

// One rule of the fit score. "unknown" means the notice or the firm's
// profile is missing the figure needed, so the rule was not guessed.
export type FitRule = "turnover" | "experience" | "similar_contracts" | "deadline";
export type FitStatus = "met" | "not_met" | "unknown";
export type FitReason = { rule: FitRule; status: FitStatus; message: string };

export type Notice = {
  id: number;
  source: string;
  source_ref: string;
  title: string;
  procuring_entity: string;
  category: NoticeCategory;
  location: string | null;
  // Money travels as text, like the profile; null means "not stated".
  estimated_value: string | null;
  required_turnover: string | null;
  required_experience_years: number | null;
  tender_security: string | null;
  published_at: string | null;
  deadline: string;
  document_url: string | null;
  // 0 to 100, with one reason per rule.
  fit_score: number;
  fit_reasons: FitReason[];
  // Whether this firm has saved the notice, and the saved tender's id
  // (needed to remove it again from the Discover page).
  is_saved: boolean;
  saved_tender_id: number | null;
};

export type NoticeSort = "deadline" | "fit" | "newest";

// Every filter is optional; an empty value means "any".
export type NoticeQuery = {
  q?: string;
  category?: NoticeCategory | "";
  location?: string;
  min_value?: string;
  max_value?: string;
  // Dates as YYYY-MM-DD, both ends included.
  deadline_from?: string;
  deadline_to?: string;
  include_closed?: boolean;
  sort?: NoticeSort;
  page?: number;
  page_size?: number;
};

// The largest page the backend sends.
export const MAX_PAGE_SIZE = 50;

export type NoticePage = {
  items: Notice[];
  total: number;
  page: number;
  page_size: number;
};

// Turns a query into "?q=road&category=works", leaving out empty values.
export function toQueryString(query: Record<string, string | number | boolean | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === "" || value === false) continue;
    params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : "";
}

export function listNotices(query: NoticeQuery = {}): Promise<NoticePage> {
  return request<NoticePage>(`/api/notices${toQueryString(query)}`);
}

export function getNotice(noticeId: number): Promise<Notice> {
  return request<Notice>(`/api/notices/${noticeId}`);
}

// ---- saved tenders -----------------------------------------------------------

export type SavedStatus = "interested" | "preparing" | "submitted" | "not_eligible" | "archived";
export const SAVED_STATUSES: SavedStatus[] = [
  "interested",
  "preparing",
  "submitted",
  "not_eligible",
  "archived",
];

// The longest note the backend accepts.
export const MAX_NOTE_LENGTH = 1000;

export type SavedTender = {
  id: number;
  notice_id: number;
  status: SavedStatus;
  note: string | null;
  // The uploaded tender made from the notice's document, once analysed.
  tender_id: number | null;
  saved_at: string;
  updated_at: string;
  notice: Notice;
};

export type SavedSort = "deadline" | "saved_at";

export function listSavedTenders(
  query: { status?: SavedStatus | ""; sort?: SavedSort } = {},
): Promise<SavedTender[]> {
  return request<SavedTender[]>(`/api/saved-tenders${toQueryString(query)}`);
}

// Fails with 409 if the firm has already saved this notice.
export function saveNotice(noticeId: number, note?: string): Promise<SavedTender> {
  return request<SavedTender>("/api/saved-tenders", {
    method: "POST",
    body: note ? { notice_id: noticeId, note } : { notice_id: noticeId },
  });
}

// Changes only the fields that are given.
export function updateSavedTender(
  savedId: number,
  changes: { status?: SavedStatus; note?: string | null },
): Promise<SavedTender> {
  return request<SavedTender>(`/api/saved-tenders/${savedId}`, { method: "PATCH", body: changes });
}

export function deleteSavedTender(savedId: number): Promise<void> {
  return request<void>(`/api/saved-tenders/${savedId}`, { method: "DELETE" });
}

// Makes a tender from the notice's PDF and runs the usual analysis. The
// answer carries tender_id, so the report can be opened. Fails with a clear
// message when the notice has no PDF link; the user then uploads it.
export function analyzeSavedTender(savedId: number): Promise<SavedTender> {
  return request<SavedTender>(`/api/saved-tenders/${savedId}/analyze`, { method: "POST" });
}
