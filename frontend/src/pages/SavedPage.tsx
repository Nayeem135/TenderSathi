// SavedPage: every notice the firm has saved, with its bid status and a
// note, filtered by status and sorted by deadline or date saved.
import { AlarmClock, ArrowRight, FileBarChart, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import {
  deleteSavedTender,
  errorMessage,
  listSavedTenders,
  SAVED_STATUSES,
  updateSavedTender,
  type SavedSort,
  type SavedStatus,
  type SavedTender,
} from "../api";
import Button from "../components/Button";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import FitBadge from "../components/FitBadge";
import Message from "../components/Message";
import NoteEditor from "../components/NoteEditor";
import { RailScene } from "../components/authIllustrations";
import PageHeader from "../components/PageHeader";
import ReminderSettings from "../components/ReminderSettings";
import { SkeletonRows } from "../components/Skeleton";
import {
  deadlineText,
  formatDeadline,
  isUpcoming,
  readSavedView,
  SAVED_STATUS_LABELS,
  UPCOMING_DAYS,
  writeSavedView,
} from "../discovery";
import { formatDate } from "../format";

function DaysLeft({ deadline }: { deadline: string }) {
  const due = deadlineText(deadline);
  return (
    <span
      className={
        "text-xs font-medium " +
        (due.closed ? "text-fg-5" : due.urgent ? "text-red-700 dark:text-red-400" : "text-fg-4")
      }
    >
      {due.text}
    </span>
  );
}

// The saved tenders closing within the next week, soonest first.
function UpcomingDeadlines({ items }: { items: SavedTender[] }) {
  const soon = items
    .filter((item) => item.status !== "archived" && item.status !== "not_eligible")
    .filter((item) => isUpcoming(item.notice.deadline))
    .sort((a, b) => a.notice.deadline.localeCompare(b.notice.deadline));
  if (soon.length === 0) return null;

  return (
    <section
      aria-labelledby="upcoming-heading"
      className="rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/30 dark:bg-amber-500/10"
    >
      <h2 id="upcoming-heading" className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
        <AlarmClock aria-hidden="true" className="size-4" />
        Closing in the next {UPCOMING_DAYS} days
      </h2>
      <ul className="mt-2 space-y-1.5">
        {soon.map((item) => (
          <li key={item.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 text-sm">
            <Link
              to={`/discover?notice=${item.notice_id}`}
              className="min-w-0 truncate font-medium text-amber-950 hover:underline dark:text-amber-100"
            >
              {item.notice.title}
            </Link>
            <span className="text-amber-900 dark:text-amber-200">
              {formatDeadline(item.notice.deadline)} · <DaysLeft deadline={item.notice.deadline} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function SavedPage() {
  const [params, setParams] = useSearchParams();
  const view = readSavedView(params);

  const [items, setItems] = useState<SavedTender[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [toRemove, setToRemove] = useState<SavedTender | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  // Everything is loaded at once (a firm saves tens, not thousands), so
  // the tab counts are exact and switching tabs needs no request.
  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");
    listSavedTenders({ sort: view.sort })
      .then((loaded) => active && setItems(loaded))
      .catch((problem) => active && setError(errorMessage(problem)))
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, [view.sort]);

  function setView(changes: Partial<typeof view>) {
    setParams(writeSavedView({ ...view, ...changes }), { replace: true });
  }

  function replaceItem(updated: SavedTender) {
    setItems((current) => current.map((item) => (item.id === updated.id ? updated : item)));
  }

  // Optimistic, like the Save button on Discover: the dropdown shows the
  // new status at once and goes back if the server refuses.
  async function changeStatus(item: SavedTender, status: SavedStatus) {
    replaceItem({ ...item, status });
    try {
      replaceItem(await updateSavedTender(item.id, { status }));
      toast.success(`Moved to "${SAVED_STATUS_LABELS[status]}"`, { description: item.notice.title });
    } catch (problem) {
      replaceItem(item);
      toast.error("Couldn't change the status", { description: errorMessage(problem) });
    }
  }

  async function saveNote(item: SavedTender, note: string | null) {
    try {
      replaceItem(await updateSavedTender(item.id, { note }));
    } catch (problem) {
      toast.error("Couldn't save the note", { description: errorMessage(problem) });
      throw problem; // so the editor puts the old note back
    }
  }

  async function remove(item: SavedTender) {
    setIsRemoving(true);
    try {
      await deleteSavedTender(item.id);
      setItems((current) => current.filter((other) => other.id !== item.id));
      toast("Removed from saved", { description: item.notice.title });
    } catch (problem) {
      toast.error("Couldn't remove it", { description: errorMessage(problem) });
    } finally {
      setIsRemoving(false);
      setToRemove(null);
    }
  }

  const count = (status: SavedStatus | "") =>
    status === "" ? items.length : items.filter((item) => item.status === status).length;
  const shown = view.status ? items.filter((item) => item.status === view.status) : items;
  const tabs: (SavedStatus | "")[] = ["", ...SAVED_STATUSES];

  return (
    <>
      <PageHeader
        picture={RailScene}
        title="Saved tenders"
        description="Track the notices you're considering: move each one along as your bid progresses and keep notes for your team."
        actions={
          <Link
            to="/discover"
            className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-2 text-sm font-medium text-fg hover:bg-surface-subtle"
          >
            Find more tenders
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        }
      />

      <div className="space-y-4">
        <Message kind="error">{error}</Message>

        <ReminderSettings />

        {!isLoading && <UpcomingDeadlines items={items} />}

        <div className="flex flex-wrap items-end justify-between gap-3">
          {/* Status tabs. aria-pressed says which one is showing. */}
          <div role="group" aria-label="Show status" className="flex max-w-full flex-wrap gap-1.5">
            {tabs.map((status) => {
              const isOn = view.status === status;
              return (
                <button
                  key={status || "all"}
                  type="button"
                  aria-pressed={isOn}
                  onClick={() => setView({ status })}
                  className={
                    "rounded-md border px-3 py-1.5 text-sm transition-colors " +
                    (isOn
                      ? "border-brand-600 bg-accent-soft font-medium text-accent"
                      : "border-line-strong bg-surface text-fg-3 hover:text-fg")
                  }
                >
                  {status ? SAVED_STATUS_LABELS[status] : "All"}{" "}
                  <span className="figures text-fg-5">{count(status)}</span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="saved-sort" className="text-sm text-fg-3">
              Sort by
            </label>
            <select
              id="saved-sort"
              value={view.sort}
              onChange={(event) => setView({ sort: event.target.value as SavedSort })}
              className="rounded-md border border-line-strong bg-surface px-3 py-1.5 text-sm text-fg focus:border-brand-600 focus:ring-1 focus:ring-brand-600 focus:outline-none"
            >
              <option value="deadline">Deadline</option>
              <option value="saved_at">Date saved</option>
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          {isLoading ? (
            <SkeletonRows rows={3} label="Loading saved tenders…" />
          ) : items.length === 0 ? (
            <EmptyState
              title="You haven't saved any tenders yet"
              action={
                <Link
                  to="/discover"
                  className="inline-flex items-center rounded-md bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-800"
                >
                  Browse tenders
                </Link>
              }
            >
              Press Save on any notice in Discover and it will appear here, ready to track.
            </EmptyState>
          ) : shown.length === 0 ? (
            <EmptyState title={`Nothing in "${SAVED_STATUS_LABELS[view.status as SavedStatus]}"`}>
              Change a tender's status to move it here.
            </EmptyState>
          ) : (
            <>
              {/* Column headings, on wide screens only. */}
              <div
                aria-hidden="true"
                className="hidden border-b border-line bg-surface-muted px-5 py-2.5 text-xs text-fg-4 lg:grid lg:grid-cols-[minmax(0,2.4fr)_9.5rem_10rem_minmax(0,1.8fr)_6.5rem_5.5rem] lg:gap-4"
              >
                <span>Tender</span>
                <span>Deadline</span>
                <span>Status</span>
                <span>Note</span>
                <span>Saved</span>
                <span className="text-right">Actions</span>
              </div>
              <ul className="divide-y divide-line">
                {shown.map((item) => (
                  <li
                    key={item.id}
                    className="grid gap-3 px-5 py-4 lg:grid-cols-[minmax(0,2.4fr)_9.5rem_10rem_minmax(0,1.8fr)_6.5rem_5.5rem] lg:items-start lg:gap-4"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/discover?notice=${item.notice_id}`}
                        className="font-medium text-fg hover:text-accent hover:underline"
                      >
                        {item.notice.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-fg-4">
                        <FitBadge score={item.notice.fit_score} />
                        <span className="truncate">{item.notice.procuring_entity}</span>
                      </div>
                    </div>

                    <div className="text-sm text-fg-2">
                      <span className="text-xs text-fg-4 lg:hidden">Deadline: </span>
                      {formatDate(item.notice.deadline)}
                      <div>
                        <DaysLeft deadline={item.notice.deadline} />
                      </div>
                    </div>

                    <div>
                      <select
                        value={item.status}
                        aria-label={`Status of ${item.notice.title}`}
                        onChange={(event) => changeStatus(item, event.target.value as SavedStatus)}
                        className="w-full rounded-md border border-line-strong bg-surface px-2.5 py-1.5 text-sm text-fg focus:border-brand-600 focus:ring-1 focus:ring-brand-600 focus:outline-none"
                      >
                        {SAVED_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {SAVED_STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <NoteEditor
                      note={item.note}
                      label={`Note for ${item.notice.title}`}
                      onSave={(note) => saveNote(item, note)}
                    />

                    <p className="text-sm text-fg-4">
                      <span className="lg:hidden">Saved </span>
                      {formatDate(item.saved_at)}
                    </p>

                    <div className="flex items-center gap-1 lg:justify-end">
                      {item.tender_id !== null && (
                        <Link
                          to={`/tenders/${item.tender_id}/report`}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-sm font-medium text-accent hover:bg-accent-soft"
                          aria-label={`Eligibility report for ${item.notice.title}`}
                        >
                          <FileBarChart aria-hidden="true" className="size-4" />
                          <span className="lg:sr-only">Report</span>
                        </Link>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Trash2 aria-hidden="true" className="size-4" />}
                        onClick={() => setToRemove(item)}
                        aria-label={`Remove ${item.notice.title}`}
                        className="text-fg-4 hover:text-red-600 dark:hover:text-red-400"
                      >
                        <span className="lg:hidden">Remove</span>
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={toRemove !== null}
        title="Remove this saved tender?"
        message={`"${toRemove?.notice.title ?? ""}" and its note will be removed from your list. The notice itself stays on Discover, and any report you made is kept.`}
        confirmLabel="Remove"
        isWorking={isRemoving}
        onConfirm={() => toRemove && remove(toRemove)}
        onCancel={() => setToRemove(null)}
      />
    </>
  );
}
