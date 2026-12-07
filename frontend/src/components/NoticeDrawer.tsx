// NoticeDrawer: a panel that slides in from the right with everything about
// one notice: its details, why it got its fit score, a link to the original
// document, and the Save and "Analyze eligibility" buttons.
//
// It only shows what it is given. The Discover page loads the notice, saves
// it and runs the analysis, so the card in the list and this panel always
// agree on whether the notice is saved.
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  FileSearch,
  HelpCircle,
  RotateCw,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";

import type { FitReason, FitRule, Notice } from "../api";
import { CATEGORY_LABELS, deadlineText, formatDeadline } from "../discovery";
import { formatDate, formatLakhCrore } from "../format";
import Button from "./Button";
import FitBadge from "./FitBadge";
import Message from "./Message";
import Skeleton from "./Skeleton";

const RULE_LABELS: Record<FitRule, string> = {
  turnover: "Annual turnover",
  experience: "Years of experience",
  similar_contracts: "Similar past contracts",
  deadline: "Deadline",
};

// Each result has a word and an icon as well as a colour.
const REASON_LOOKS = {
  met: { word: "Met", Icon: CheckCircle2, tone: "text-green-700 dark:text-green-400" },
  not_met: { word: "Not met", Icon: XCircle, tone: "text-red-700 dark:text-red-400" },
  unknown: { word: "Unknown", Icon: HelpCircle, tone: "text-fg-4" },
};

function money(value: string | null): string {
  const words = formatLakhCrore(value);
  return words ? `Tk ${words}` : "Not stated";
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="py-2.5 sm:grid sm:grid-cols-5 sm:gap-4">
      <dt className="text-sm text-fg-4 sm:col-span-2">{label}</dt>
      <dd className="mt-0.5 text-sm text-fg sm:col-span-3 sm:mt-0">{children}</dd>
    </div>
  );
}

function Breakdown({ reasons }: { reasons: FitReason[] }) {
  const hasUnknown = reasons.some((reason) => reason.status === "unknown");
  return (
    <>
      <ul className="divide-y divide-line-subtle rounded-md border border-line">
        {reasons.map((reason) => {
          const look = REASON_LOOKS[reason.status];
          return (
            <li key={reason.rule} className="flex items-start gap-3 px-3.5 py-3">
              <look.Icon aria-hidden="true" className={`mt-0.5 size-4 shrink-0 ${look.tone}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-fg">
                  {RULE_LABELS[reason.rule]}
                  <span className={`ml-2 text-xs font-medium ${look.tone}`}>{look.word}</span>
                </p>
                <p className="mt-0.5 text-sm text-fg-4">{reason.message}</p>
              </div>
            </li>
          );
        })}
      </ul>
      {hasUnknown && (
        <p className="mt-2 text-xs text-fg-4">
          "Unknown" means the notice or your profile doesn't give the figure, so it isn't counted
          as a pass. Filling in your{" "}
          <Link to="/profile" className="text-accent hover:underline">
            company profile
          </Link>{" "}
          makes the score more reliable.
        </p>
      )}
    </>
  );
}

type NoticeDrawerProps = {
  open: boolean;
  notice: Notice | null;
  isLoading: boolean;
  loadError: string;
  onRetry: () => void;
  onClose: () => void;
  onToggleSave: (notice: Notice) => void;
  onAnalyze: (notice: Notice) => void;
  isAnalyzing: boolean;
  analyzeError: string;
};

export default function NoticeDrawer({
  open,
  notice,
  isLoading,
  loadError,
  onRetry,
  onClose,
  onToggleSave,
  onAnalyze,
  isAnalyzing,
  analyzeError,
}: NoticeDrawerProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  // The latest onClose, read by the Escape handler. Kept in a ref so the
  // effect below runs only when the panel opens or closes, not on every
  // render (which would keep pulling the focus back to the close button).
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // On open: move the keyboard focus into the panel, let Escape close it,
  // and stop the page behind from scrolling. On close: give the focus back
  // to whatever had it before (the card the user opened it from).
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [open]);

  if (!open) return null;

  const due = notice ? deadlineText(notice.deadline) : null;

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="notice-title"
        className="absolute inset-y-0 right-0 flex w-full max-w-xl flex-col bg-surface shadow-2xl ring-1 ring-line-strong"
      >
        <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            {notice ? (
              <>
                <div className="flex flex-wrap items-center gap-2 text-xs text-fg-4">
                  <span className="rounded bg-surface-subtle px-1.5 py-0.5 font-medium text-fg-3">
                    {CATEGORY_LABELS[notice.category]}
                  </span>
                  <span className="figures">{notice.source_ref}</span>
                </div>
                <h2 id="notice-title" className="mt-1.5 text-lg leading-snug font-semibold text-fg">
                  {notice.title}
                </h2>
                <p className="mt-0.5 text-sm text-fg-3">{notice.procuring_entity}</p>
              </>
            ) : (
              <h2 id="notice-title" className="text-lg font-semibold text-fg">
                Tender notice
              </h2>
            )}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-fg-4 hover:bg-surface-subtle hover:text-fg"
          >
            <X aria-hidden="true" className="size-5" />
            <span className="sr-only">Close</span>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {loadError ? (
            <div className="space-y-3">
              <Message kind="error">{loadError}</Message>
              <Button variant="secondary" icon={<RotateCw aria-hidden="true" className="size-4" />} onClick={onRetry}>
                Try again
              </Button>
            </div>
          ) : isLoading || !notice ? (
            <div role="status" className="space-y-4">
              <span className="sr-only">Loading notice…</span>
              <Skeleton className="h-24" />
              <Skeleton className="h-48" />
            </div>
          ) : (
            <div className="space-y-6">
              <section aria-labelledby="fit-heading">
                <div className="flex items-center justify-between gap-3">
                  <h3 id="fit-heading" className="text-sm font-semibold text-fg">
                    How well it fits your firm
                  </h3>
                  <FitBadge score={notice.fit_score} />
                </div>
                <div className="mt-3">
                  <Breakdown reasons={notice.fit_reasons} />
                </div>
              </section>

              <section aria-labelledby="details-heading">
                <h3 id="details-heading" className="text-sm font-semibold text-fg">
                  Notice details
                </h3>
                <dl className="mt-1 divide-y divide-line-subtle">
                  <Fact label="Deadline">
                    {formatDeadline(notice.deadline)}
                    {due && (
                      <span
                        className={
                          "ml-2 text-xs font-medium " +
                          (due.closed ? "text-fg-5" : due.urgent ? "text-red-700 dark:text-red-400" : "text-fg-4")
                        }
                      >
                        {due.text}
                      </span>
                    )}
                  </Fact>
                  <Fact label="Published">{notice.published_at ? formatDate(notice.published_at) : "Not stated"}</Fact>
                  <Fact label="District">{notice.location ?? "Not stated"}</Fact>
                  <Fact label="Estimated value">{money(notice.estimated_value)}</Fact>
                  <Fact label="Tender security">{money(notice.tender_security)}</Fact>
                  <Fact label="Turnover required">{money(notice.required_turnover)}</Fact>
                  <Fact label="Experience required">
                    {notice.required_experience_years === null
                      ? "Not stated"
                      : `${notice.required_experience_years} years`}
                  </Fact>
                  <Fact label="Source">
                    {notice.source === "egp" ? "e-GP (live)" : <span className="capitalize">{notice.source}</span>}
                  </Fact>
                </dl>
              </section>

            </div>
          )}
        </div>

        {notice && !isLoading && !loadError && (
          <footer className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-4">
            {/* Shown here, beside the button that caused it, so it is never
                hidden below the fold of a long notice. */}
            {analyzeError && (
              <div className="mb-2 w-full space-y-2">
                <Message kind="error">{analyzeError}</Message>
                <Link to="/tenders" className="inline-block text-sm font-medium text-accent hover:underline">
                  Go to the Tenders page to upload the PDF
                </Link>
              </div>
            )}
            <Button
              onClick={() => onAnalyze(notice)}
              isLoading={isAnalyzing}
              icon={<FileSearch aria-hidden="true" className="size-4" />}
            >
              {isAnalyzing ? "Analysing…" : "Analyze eligibility"}
            </Button>
            <Button
              variant="secondary"
              onClick={() => onToggleSave(notice)}
              aria-pressed={notice.is_saved}
              disabled={isAnalyzing}
              icon={
                <Bookmark aria-hidden="true" className="size-4" fill={notice.is_saved ? "currentColor" : "none"} />
              }
            >
              {notice.is_saved ? "Saved" : "Save"}
            </Button>
            {notice.document_url ? (
              <a
                href={notice.document_url}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline"
              >
                {notice.source === "egp" ? "View on e-GP" : "Original document"}
                <ExternalLink aria-hidden="true" className="size-3.5" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ) : (
              <span className="ml-auto text-sm text-fg-4">No document link</span>
            )}
          </footer>
        )}
      </aside>
    </div>
  );
}
