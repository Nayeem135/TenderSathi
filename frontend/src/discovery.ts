// Helpers for the Discover page: reading and writing the filters in the
// address bar, the fit-score wording and "X days left".

import {
  NOTICE_CATEGORIES,
  SAVED_STATUSES,
  type NoticeCategory,
  type NoticeQuery,
  type NoticeSort,
  type SavedSort,
  type SavedStatus,
} from "./api";

// How many notices one page of results shows.
export const NOTICES_PER_PAGE = 10;

const SORTS: NoticeSort[] = ["deadline", "fit", "newest"];

// ---- filters in the address bar ----------------------------------------------
//
// The filters live in the URL (/discover?q=road&category=works&page=2), not
// only in React state. Refreshing keeps them, the back button undoes them,
// and a link copied from the address bar opens the same filtered list for
// a colleague. The parameter names are the API's, so the URL and the
// request say the same thing.

function dateOrEmpty(value: string | null): string {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
}

function amountOrEmpty(value: string | null): string {
  return value && Number.isFinite(Number(value)) && Number(value) >= 0 ? value : "";
}

// Reads the filters from the URL. Anything invalid (a typo, an old link) is
// ignored rather than breaking the page.
export function readNoticeQuery(params: URLSearchParams): NoticeQuery {
  const category = params.get("category") ?? "";
  const sort = params.get("sort") ?? "";
  const page = Number(params.get("page"));
  return {
    q: params.get("q")?.trim() ?? "",
    category: NOTICE_CATEGORIES.includes(category as NoticeCategory) ? (category as NoticeCategory) : "",
    location: params.get("location") ?? "",
    min_value: amountOrEmpty(params.get("min_value")),
    max_value: amountOrEmpty(params.get("max_value")),
    deadline_from: dateOrEmpty(params.get("deadline_from")),
    deadline_to: dateOrEmpty(params.get("deadline_to")),
    include_closed: params.get("include_closed") === "true",
    sort: SORTS.includes(sort as NoticeSort) ? (sort as NoticeSort) : "deadline",
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

// The notice open in the details drawer, from "?notice=12". Not a filter:
// writeNoticeQuery leaves it out, so changing a filter closes the drawer.
export function readOpenNotice(params: URLSearchParams): number | null {
  const id = Number(params.get("notice"));
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Writes the filters back, leaving out defaults so the URL stays short.
export function writeNoticeQuery(query: NoticeQuery): URLSearchParams {
  const params = new URLSearchParams();
  const set = (key: string, value: string | undefined) => {
    if (value) params.set(key, value);
  };
  set("q", query.q?.trim());
  set("category", query.category);
  set("location", query.location);
  set("min_value", query.min_value);
  set("max_value", query.max_value);
  set("deadline_from", query.deadline_from);
  set("deadline_to", query.deadline_to);
  if (query.include_closed) params.set("include_closed", "true");
  if (query.sort && query.sort !== "deadline") params.set("sort", query.sort);
  if (query.page && query.page > 1) params.set("page", String(query.page));
  return params;
}

// True when any filter (not the sort or page) is set.
export function hasFilters(query: NoticeQuery): boolean {
  return Boolean(
    query.q ||
      query.category ||
      query.location ||
      query.min_value ||
      query.max_value ||
      query.deadline_from ||
      query.deadline_to ||
      query.include_closed,
  );
}

// The value inputs are in lakh, which is how tenders state amounts; the
// URL and the API use plain taka.
export function lakhToTaka(lakh: string): string {
  const amount = Number(lakh);
  return lakh.trim() === "" || !Number.isFinite(amount) || amount < 0 ? "" : String(Math.round(amount * 100_000));
}

export function takaToLakh(taka: string | undefined): string {
  return taka ? String(Number(taka) / 100_000) : "";
}

// ---- fit score ---------------------------------------------------------------

export type FitLevel = "good" | "fair" | "poor";

// Words for a fit score, so the badge never relies on colour alone.
export function fitLevel(score: number): { level: FitLevel; label: string } {
  if (score >= 75) return { level: "good", label: "Good fit" };
  if (score >= 50) return { level: "fair", label: "Fair fit" };
  return { level: "poor", label: "Weak fit" };
}

// ---- deadlines ---------------------------------------------------------------

const DAY = 24 * 60 * 60 * 1000;

// "5 days left", "Closes today", "Closed". `urgent` is true for under three
// days, when the deadline is shown in red.
export function deadlineText(deadline: string, now: Date = new Date()): { text: string; urgent: boolean; closed: boolean } {
  const left = new Date(deadline).getTime() - now.getTime();
  if (left <= 0) return { text: "Closed", urgent: false, closed: true };
  const days = Math.floor(left / DAY);
  if (days === 0) {
    // Under a day left can still be tomorrow, e.g. noon tomorrow seen at 2 pm.
    const today = new Date(deadline).toDateString() === now.toDateString();
    return { text: today ? "Closes today" : "Closes tomorrow", urgent: true, closed: false };
  }
  return { text: `${days} day${days === 1 ? "" : "s"} left`, urgent: days < 3, closed: false };
}

// "15 Dec 2026, 12:00"
export function formatDeadline(deadline: string): string {
  return new Date(deadline).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ---- districts ---------------------------------------------------------------

// The 64 districts of Bangladesh, for the location filter.
export const DISTRICTS = [
  "Bagerhat", "Bandarban", "Barguna", "Barishal", "Bhola", "Bogura", "Brahmanbaria", "Chandpur",
  "Chapai Nawabganj", "Chattogram", "Chuadanga", "Cox's Bazar", "Cumilla", "Dhaka", "Dinajpur",
  "Faridpur", "Feni", "Gaibandha", "Gazipur", "Gopalganj", "Habiganj", "Jamalpur", "Jashore",
  "Jhalokati", "Jhenaidah", "Joypurhat", "Khagrachhari", "Khulna", "Kishoreganj", "Kurigram",
  "Kushtia", "Lakshmipur", "Lalmonirhat", "Madaripur", "Magura", "Manikganj", "Meherpur",
  "Moulvibazar", "Munshiganj", "Mymensingh", "Naogaon", "Narail", "Narayanganj", "Narsingdi",
  "Natore", "Netrokona", "Nilphamari", "Noakhali", "Pabna", "Panchagarh", "Patuakhali",
  "Pirojpur", "Rajbari", "Rajshahi", "Rangamati", "Rangpur", "Satkhira", "Shariatpur", "Sherpur",
  "Sirajganj", "Sunamganj", "Sylhet", "Tangail", "Thakurgaon",
];

export const CATEGORY_LABELS: Record<NoticeCategory, string> = {
  works: "Works",
  goods: "Goods",
  services: "Services",
};

// ---- saved tenders -------------------------------------------------------------

export const SAVED_STATUS_LABELS: Record<SavedStatus, string> = {
  interested: "Interested",
  preparing: "Preparing bid",
  submitted: "Submitted",
  not_eligible: "Not eligible",
  archived: "Archived",
};

// Saved tenders still open whose deadline is within this many days.
export const UPCOMING_DAYS = 7;

export function isUpcoming(deadline: string, now: Date = new Date()): boolean {
  const left = new Date(deadline).getTime() - now.getTime();
  return left > 0 && left <= UPCOMING_DAYS * DAY;
}

// The Saved page keeps its tab and sort in the URL too: ?status=preparing&sort=saved_at
export function readSavedView(params: URLSearchParams): { status: SavedStatus | ""; sort: SavedSort } {
  const status = params.get("status") ?? "";
  return {
    status: SAVED_STATUSES.includes(status as SavedStatus) ? (status as SavedStatus) : "",
    sort: params.get("sort") === "saved_at" ? "saved_at" : "deadline",
  };
}

export function writeSavedView(view: { status: SavedStatus | ""; sort: SavedSort }): URLSearchParams {
  const params = new URLSearchParams();
  if (view.status) params.set("status", view.status);
  if (view.sort !== "deadline") params.set("sort", view.sort);
  return params;
}
