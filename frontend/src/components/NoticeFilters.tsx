// NoticeFilters: the search box, filters and sort above the Discover list.
// It does not keep the filters itself: it shows the query it is given and
// reports changes through onChange, and the page writes them to the URL.
import { Search, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { NOTICE_CATEGORIES, type NoticeQuery, type NoticeSort } from "../api";
import { CATEGORY_LABELS, DISTRICTS, hasFilters, lakhToTaka, takaToLakh } from "../discovery";

// How long to wait after the last key press before searching, so typing
// "road works" sends one request rather than ten.
const TYPING_DELAY_MS = 400;

// A text box whose value is sent `TYPING_DELAY_MS` after typing stops.
// It also picks up outside changes, such as "Clear filters".
function useDelayedInput(committed: string, commit: (value: string) => void) {
  const [draft, setDraft] = useState(committed);
  const [lastCommitted, setLastCommitted] = useState(committed);
  if (committed !== lastCommitted) {
    setLastCommitted(committed);
    setDraft(committed);
  }

  // Keep the latest commit function without restarting the timer.
  const commitRef = useRef(commit);
  useEffect(() => {
    commitRef.current = commit;
  });

  useEffect(() => {
    if (draft === committed) return;
    const timer = setTimeout(() => commitRef.current(draft), TYPING_DELAY_MS);
    return () => clearTimeout(timer);
  }, [draft, committed]);

  return [draft, setDraft] as const;
}

const CONTROL =
  "block w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm text-fg " +
  "placeholder:text-fg-5 focus:border-brand-600 focus:ring-1 focus:ring-brand-600 focus:outline-none";

function Labelled({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-xs font-medium text-fg-3">
        {label}
      </label>
      {children}
    </div>
  );
}

type NoticeFiltersProps = {
  query: NoticeQuery;
  onChange: (changes: Partial<NoticeQuery>) => void;
  onClear: () => void;
};

export default function NoticeFilters({ query, onChange, onClear }: NoticeFiltersProps) {
  const [search, setSearch] = useDelayedInput(query.q ?? "", (q) => onChange({ q }));
  const [minLakh, setMinLakh] = useDelayedInput(takaToLakh(query.min_value), (lakh) =>
    onChange({ min_value: lakhToTaka(lakh) }),
  );
  const [maxLakh, setMaxLakh] = useDelayedInput(takaToLakh(query.max_value), (lakh) =>
    onChange({ max_value: lakhToTaka(lakh) }),
  );

  return (
    <section aria-label="Filters" className="rounded-lg border border-line bg-surface p-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-5"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by title or procuring entity, e.g. bridge or LGED"
            aria-label="Search notices"
            className={`${CONTROL} pl-9`}
          />
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="notice-sort" className="text-sm whitespace-nowrap text-fg-3">
            Sort by
          </label>
          <select
            id="notice-sort"
            value={query.sort ?? "deadline"}
            onChange={(event) => onChange({ sort: event.target.value as NoticeSort })}
            className={`${CONTROL} w-auto`}
          >
            <option value="deadline">Closing soonest</option>
            <option value="fit">Best fit</option>
            <option value="newest">Newest</option>
          </select>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Labelled label="Category" htmlFor="notice-category">
          <select
            id="notice-category"
            value={query.category ?? ""}
            onChange={(event) => onChange({ category: event.target.value as NoticeQuery["category"] })}
            className={CONTROL}
          >
            <option value="">Any</option>
            {NOTICE_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </Labelled>

        <Labelled label="District" htmlFor="notice-location">
          <select
            id="notice-location"
            value={query.location ?? ""}
            onChange={(event) => onChange({ location: event.target.value })}
            className={CONTROL}
          >
            <option value="">Anywhere</option>
            {DISTRICTS.map((district) => (
              <option key={district} value={district}>
                {district}
              </option>
            ))}
          </select>
        </Labelled>

        <Labelled label="Value from (lakh)" htmlFor="notice-min">
          <input
            id="notice-min"
            type="number"
            min={0}
            inputMode="decimal"
            value={minLakh}
            onChange={(event) => setMinLakh(event.target.value)}
            placeholder="0"
            className={CONTROL}
          />
        </Labelled>

        <Labelled label="Value to (lakh)" htmlFor="notice-max">
          <input
            id="notice-max"
            type="number"
            min={0}
            inputMode="decimal"
            value={maxLakh}
            onChange={(event) => setMaxLakh(event.target.value)}
            placeholder="Any"
            className={CONTROL}
          />
        </Labelled>

        <Labelled label="Closing from" htmlFor="notice-from">
          <input
            id="notice-from"
            type="date"
            value={query.deadline_from ?? ""}
            onChange={(event) => onChange({ deadline_from: event.target.value })}
            className={CONTROL}
          />
        </Labelled>

        <Labelled label="Closing by" htmlFor="notice-to">
          <input
            id="notice-to"
            type="date"
            value={query.deadline_to ?? ""}
            onChange={(event) => onChange({ deadline_to: event.target.value })}
            className={CONTROL}
          />
        </Labelled>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-fg-2">
          <input
            type="checkbox"
            checked={query.include_closed ?? false}
            onChange={(event) => onChange({ include_closed: event.target.checked })}
            className="size-4 rounded border-line-strong accent-brand-700"
          />
          Show closed notices too
        </label>
        {hasFilters(query) && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
          >
            <X aria-hidden="true" className="size-4" />
            Clear filters
          </button>
        )}
      </div>
    </section>
  );
}
