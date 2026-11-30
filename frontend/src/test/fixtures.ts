// Sample data shared by the discovery tests.
import type { Notice, SavedTender } from "../api";

const DAY = 24 * 60 * 60 * 1000;

export function makeNotice(overrides: Partial<Notice> = {}): Notice {
  return {
    id: 1,
    source: "sample",
    source_ref: "eGP-1042337",
    title: "Improvement of Ullapara–Salanga road",
    procuring_entity: "LGED, Sirajganj",
    category: "works",
    location: "Sirajganj",
    estimated_value: "45000000.00",
    required_turnover: "30000000.00",
    required_experience_years: 5,
    tender_security: "900000.00",
    published_at: new Date(Date.now() - 5 * DAY).toISOString(),
    deadline: new Date(Date.now() + 14 * DAY).toISOString(),
    document_url: "https://tenders.example.org/eGP-1042337.pdf",
    fit_score: 75,
    fit_reasons: [
      { rule: "turnover", status: "met", message: "Turnover Tk 4.2 crore against Tk 3 crore required." },
      { rule: "experience", status: "unknown", message: "Add your years of experience to the profile to check this." },
      { rule: "similar_contracts", status: "met", message: "1 past works contract on record." },
      { rule: "deadline", status: "met", message: "Still open for bids." },
    ],
    is_saved: false,
    saved_tender_id: null,
    ...overrides,
  };
}

export function makeSaved(overrides: Partial<SavedTender> = {}): SavedTender {
  const notice = overrides.notice ?? makeNotice({ is_saved: true, saved_tender_id: 10 });
  return {
    id: 10,
    notice_id: notice.id,
    status: "interested",
    note: null,
    tender_id: null,
    saved_at: new Date(Date.now() - DAY).toISOString(),
    updated_at: new Date(Date.now() - DAY).toISOString(),
    ...overrides,
    notice,
  };
}

// A promise whose result the test decides later, to look at the screen
// while a request is still "on its way".
export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
