// NewsFeed: the "News & updates" column on the right of the dashboard.
//
// It shows only things that are true for this firm right now, never made-up
// headlines:
//   - newly published tender notices (from Discover),
//   - saved tenders whose deadline is close,
//   - what's new in TenderSathi, and practical tips.
import { AlarmClock, Lightbulb, Megaphone, Newspaper } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import type { Notice, SavedTender } from "../api";
import { deadlineText, SAVED_STATUS_LABELS } from "../discovery";
import { formatDate } from "../format";

type Kind = "tender" | "deadline" | "update" | "tip";

export type NewsItem = {
  id: string;
  kind: Kind;
  title: string;
  body: string;
  to?: string;
  when?: string;
};

// Each kind has a word and an icon as well as a colour.
const KINDS: Record<Kind, { label: string; Icon: typeof Newspaper; tone: string }> = {
  tender: {
    label: "New tender",
    Icon: Newspaper,
    tone: "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300",
  },
  deadline: {
    label: "Deadline",
    Icon: AlarmClock,
    tone: "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  },
  update: {
    label: "What's new",
    Icon: Megaphone,
    tone: "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  },
  tip: {
    label: "Tip",
    Icon: Lightbulb,
    tone: "bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200",
  },
};

const UPDATES: NewsItem[] = [
  {
    id: "update-discover",
    kind: "update",
    title: "Discover and Saved tenders are here",
    body: "Browse published notices with a fit score for your firm, save the promising ones and track each bid.",
    to: "/discover",
  },
];

const TIPS: NewsItem[] = [
  {
    id: "tip-turnover",
    kind: "tip",
    title: "Keep your turnover current",
    body: "Update the profile after each audit. An old figure gives a wrong fit score and a wrong report.",
    to: "/profile",
  },
  {
    id: "tip-contracts",
    kind: "tip",
    title: "Record every completed contract",
    body: 'Most tenders count "similar works" above a set value. Each contract you add can be counted.',
    to: "/profile#contracts",
  },
  {
    id: "tip-review",
    kind: "tip",
    title: 'Read the "needs review" items yourself',
    body: "They are the clauses the app could not decide alone. A few minutes with the tender settles them.",
  },
];

// Notices closing within this many days are flagged.
const URGENT_DAYS = 3;
const DAY = 24 * 60 * 60 * 1000;

export function buildNews(notices: Notice[], saved: SavedTender[], now: Date = new Date()): NewsItem[] {
  const deadlines: NewsItem[] = saved
    .filter((item) => item.status !== "archived" && item.status !== "not_eligible")
    .filter((item) => {
      const left = new Date(item.notice.deadline).getTime() - now.getTime();
      return left > 0 && left <= URGENT_DAYS * DAY;
    })
    .sort((a, b) => a.notice.deadline.localeCompare(b.notice.deadline))
    .map((item) => ({
      id: `deadline-${item.id}`,
      kind: "deadline",
      title: item.notice.title,
      body: `${deadlineText(item.notice.deadline, now).text} · ${SAVED_STATUS_LABELS[item.status]}`,
      to: `/discover?notice=${item.notice_id}`,
    }));

  const tenders: NewsItem[] = notices.map((notice) => ({
    id: `tender-${notice.id}`,
    kind: "tender",
    title: notice.title,
    body: [notice.procuring_entity, notice.location].filter(Boolean).join(" · "),
    to: `/discover?notice=${notice.id}`,
    when: notice.published_at ?? undefined,
  }));

  // Urgent things first, then news, then the rest.
  return [...deadlines, ...tenders, ...UPDATES, ...TIPS];
}

const FILTERS: { value: "all" | Kind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "tender", label: "Tenders" },
  { value: "deadline", label: "Deadlines" },
  { value: "tip", label: "Tips" },
];

export default function NewsFeed({ items, isLoading }: { items: NewsItem[]; isLoading: boolean }) {
  const [filter, setFilter] = useState<"all" | Kind>("all");
  const shown = filter === "all" ? items : items.filter((item) => item.kind === filter);

  return (
    <section aria-labelledby="news-heading" className="rounded-lg border border-line bg-surface">
      <header className="border-b border-line px-4 py-3.5">
        <h2 id="news-heading" className="text-[0.9375rem] font-semibold text-fg">
          News & updates
        </h2>
        <div role="group" aria-label="Show" className="mt-2.5 flex flex-wrap gap-1.5">
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={
                "rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors " +
                (filter === value ? "bg-brand-700 text-white dark:bg-brand-500" : "bg-surface-subtle text-fg-3 hover:text-fg")
              }
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {isLoading ? (
        <p role="status" className="px-4 py-6 text-sm text-fg-4">
          Loading the latest news…
        </p>
      ) : shown.length === 0 ? (
        <p className="px-4 py-6 text-sm text-fg-4">
          {filter === "deadline"
            ? "No saved tender closes in the next 3 days."
            : "Nothing here right now. Check back soon."}
        </p>
      ) : (
        <ul className="divide-y divide-line-subtle">
          {shown.map((item) => {
            const { label, Icon, tone } = KINDS[item.kind];
            const content = (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[0.6875rem] font-medium ${tone}`}>
                    <Icon aria-hidden="true" className="size-3" />
                    {label}
                  </span>
                  {item.when && <span className="text-[0.6875rem] text-fg-5">{formatDate(item.when)}</span>}
                </div>
                <p className="mt-1.5 text-sm leading-snug font-medium text-fg">{item.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-fg-4">{item.body}</p>
              </>
            );
            return (
              <li key={item.id}>
                {item.to ? (
                  <Link to={item.to} className="block px-4 py-3 hover:bg-surface-muted">
                    {content}
                  </Link>
                ) : (
                  <div className="px-4 py-3">{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
