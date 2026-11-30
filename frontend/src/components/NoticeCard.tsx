// NoticeCard: one published tender notice in the Discover list, with its
// fit badge, deadline and a Save button. The title opens the details.
import { Banknote, Bookmark, Building2, CalendarClock, MapPin } from "lucide-react";

import type { Notice } from "../api";
import { CATEGORY_LABELS, deadlineText, formatDeadline } from "../discovery";
import { formatLakhCrore } from "../format";
import FitBadge from "./FitBadge";

type NoticeCardProps = {
  notice: Notice;
  onToggleSave: (notice: Notice) => void;
  onOpen: (notice: Notice) => void;
};

export default function NoticeCard({ notice, onToggleSave, onOpen }: NoticeCardProps) {
  const due = deadlineText(notice.deadline);
  const value = formatLakhCrore(notice.estimated_value);

  return (
    <li className="rounded-lg border border-line bg-surface p-4 transition-colors hover:border-line-strong sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-fg-4">
            <FitBadge score={notice.fit_score} />
            <span className="rounded bg-surface-subtle px-1.5 py-0.5 font-medium text-fg-3">
              {CATEGORY_LABELS[notice.category]}
            </span>
            <span className="figures">{notice.source_ref}</span>
          </div>
          <h3 className="mt-2 font-medium text-fg">
            <button
              type="button"
              onClick={() => onOpen(notice)}
              className="text-left hover:text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              {notice.title}
            </button>
          </h3>
        </div>

        <button
          type="button"
          onClick={() => onToggleSave(notice)}
          aria-pressed={notice.is_saved}
          aria-label={notice.is_saved ? `Remove ${notice.title} from saved` : `Save ${notice.title}`}
          className={
            "inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm font-medium transition-colors " +
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 " +
            (notice.is_saved
              ? "border-accent-line bg-accent-soft text-accent"
              : "border-line-strong bg-surface text-fg-2 hover:bg-surface-subtle")
          }
        >
          <Bookmark aria-hidden="true" className="size-4" fill={notice.is_saved ? "currentColor" : "none"} />
          <span className="hidden sm:inline">{notice.is_saved ? "Saved" : "Save"}</span>
        </button>
      </div>

      <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm text-fg-3 sm:grid-cols-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <dt className="sr-only">Procuring entity</dt>
          <Building2 aria-hidden="true" className="size-4 shrink-0 text-fg-5" />
          <dd className="truncate">{notice.procuring_entity}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Location</dt>
          <MapPin aria-hidden="true" className="size-4 shrink-0 text-fg-5" />
          <dd>{notice.location ?? "Not stated"}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Estimated value</dt>
          <Banknote aria-hidden="true" className="size-4 shrink-0 text-fg-5" />
          <dd>{value ? <span className="text-fg-2">Tk {value}</span> : "Value not stated"}</dd>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <dt className="sr-only">Deadline</dt>
          <CalendarClock aria-hidden="true" className="size-4 shrink-0 text-fg-5" />
          <dd>
            {formatDeadline(notice.deadline)}
            <span
              className={
                "ml-2 text-xs font-medium " +
                (due.closed ? "text-fg-5" : due.urgent ? "text-red-700 dark:text-red-400" : "text-fg-4")
              }
            >
              {due.text}
            </span>
          </dd>
        </div>
      </dl>
    </li>
  );
}
