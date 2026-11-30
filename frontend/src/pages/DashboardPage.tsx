// DashboardPage: the first page after signing in. It shows the firm's
// numbers, what is left to set up, the latest result and recent tenders.
import { ArrowRight, Check, Upload } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

import {
  errorMessage,
  getMe,
  getProfile,
  getReport,
  listContracts,
  listNotices,
  listSavedTenders,
  listTenders,
  type CompanyProfile,
  type EligibilityReport,
  type Notice,
  type PastContract,
  type SavedTender,
  type Tender,
} from "../api";
import Card from "../components/Card";
import DateBadge from "../components/DateBadge";
import DonutChart, { VERDICT_COLORS } from "../components/DonutChart";
import EmptyState from "../components/EmptyState";
import Message from "../components/Message";
import NewsFeed, { buildNews } from "../components/NewsFeed";
import Skeleton, { SkeletonRows } from "../components/Skeleton";
import StatusLabel from "../components/StatusLabel";
import TenderStatusBadge from "../components/TenderStatusBadge";
import {
  deadlineText,
  formatDeadline,
  SAVED_STATUS_LABELS,
} from "../discovery";
import { formatDate } from "../format";
import { profileCompleteness } from "../profileCompleteness";

function greeting(): string {
  const hour = new Date().getHours();
  return hour < 12
    ? "Good morning"
    : hour < 17
      ? "Good afternoon"
      : "Good evening";
}

// One figure in the strip under the heading.
function Figure({
  label,
  value,
  note,
}: {
  label: string;
  value: ReactNode;
  note: string;
}) {
  return (
    <div className="px-5 py-4">
      <p className="text-sm text-fg-4">{label}</p>
      <p className="figures mt-1 text-2xl font-medium text-fg">{value}</p>
      <p className="mt-1 text-xs text-fg-4">{note}</p>
    </div>
  );
}

type Step = {
  done: boolean;
  title: string;
  text: string;
  to: string;
  action: string;
};

function StepItem({ step, number }: { step: Step; number: number }) {
  return (
    <li className="flex items-start gap-3.5 px-5 py-3.5">
      <span
        className={
          "figures mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs " +
          (step.done
            ? "bg-brand-700 text-white dark:bg-brand-500"
            : "border border-line-strong text-fg-4")
        }
      >
        {step.done ? (
          <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
        ) : (
          number
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={`text-sm font-medium ${step.done ? "text-fg-4" : "text-fg"}`}
        >
          <span className="sr-only">{step.done ? "Done: " : "To do: "}</span>
          {step.title}
        </p>
        <p className="mt-0.5 text-sm text-fg-4">{step.text}</p>
      </div>
      {!step.done && (
        <Link
          to={step.to}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-accent hover:underline"
        >
          {step.action}
          <ArrowRight aria-hidden="true" className="size-3.5" />
        </Link>
      )}
    </li>
  );
}

// The result of the most recent check, as a ring chart and counts.
function LatestReportCard({ report }: { report: EligibilityReport | null }) {
  if (!report || report.results.length === 0) {
    return (
      <Card title="Latest result" padded={false}>
        <EmptyState title="Nothing checked yet">
          Once you check a tender, you'll see at a glance how many conditions
          you meet.
        </EmptyState>
      </Card>
    );
  }
  const count = (status: string) =>
    report.results.filter((item) => item.status === status).length;
  const met = count("met");
  const rows = [
    { status: "met" as const, value: met },
    { status: "not_met" as const, value: count("not_met") },
    { status: "needs_review" as const, value: count("needs_review") },
  ];
  return (
    <Card
      title="Latest result"
      description={report.tender.title}
      actions={
        <Link
          to={`/tenders/${report.tender.id}/report`}
          className="text-sm font-medium text-accent hover:underline"
        >
          Open report
        </Link>
      }
    >
      <div className="flex flex-col items-center gap-6 sm:flex-row">
        <DonutChart
          segments={rows.map((row) => ({
            value: row.value,
            color: VERDICT_COLORS[row.status],
          }))}
          centerValue={`${met}/${report.results.length}`}
          centerLabel="met"
        />
        <ul className="w-full divide-y divide-line-subtle">
          {rows.map((row) => (
            <li
              key={row.status}
              className="flex items-center justify-between py-2"
            >
              <StatusLabel status={row.status} />
              <span className="figures text-fg">{row.value}</span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

// The firm's saved tenders at a glance: how many are at each stage, and
// which open one closes next.
function SavedTendersCard({ saved }: { saved: SavedTender[] | null }) {
  if (saved === null) return null; // could not be loaded; the rest of the page still works
  const active = saved.filter(
    (item) => item.status !== "archived" && item.status !== "not_eligible",
  );
  const next = active
    .filter((item) => new Date(item.notice.deadline).getTime() > Date.now())
    .sort((a, b) => a.notice.deadline.localeCompare(b.notice.deadline))[0];
  const stages = (["interested", "preparing", "submitted"] as const).map(
    (status) => ({
      status,
      count: saved.filter((item) => item.status === status).length,
    }),
  );

  return (
    <Card
      title="Saved tenders"
      actions={
        <Link
          to="/saved"
          className="text-sm font-medium text-accent hover:underline"
        >
          Open saved
        </Link>
      }
      padded={false}
    >
      {saved.length === 0 ? (
        <EmptyState title="Nothing saved yet">
          Bookmark promising notices on{" "}
          <Link to="/discover" className="text-accent hover:underline">
            Discover
          </Link>{" "}
          to keep track of them here.
        </EmptyState>
      ) : (
        <>
          <dl className="grid grid-cols-3 divide-x divide-line-subtle border-b border-line-subtle">
            {stages.map(({ status, count }) => (
              <div key={status} className="px-4 py-3">
                <dt className="text-xs text-fg-4">
                  {SAVED_STATUS_LABELS[status]}
                </dt>
                <dd className="figures mt-0.5 text-xl text-fg">{count}</dd>
              </div>
            ))}
          </dl>
          <div className="px-5 py-3.5">
            <p className="text-xs text-fg-4">Next deadline</p>
            {next ? (
              <>
                <Link
                  to={`/discover?notice=${next.notice_id}`}
                  className="mt-0.5 block truncate text-sm font-medium text-fg hover:text-accent hover:underline"
                >
                  {next.notice.title}
                </Link>
                <p className="text-sm text-fg-3">
                  {formatDeadline(next.notice.deadline)}{" "}
                  <span
                    className={
                      "text-xs font-medium " +
                      (deadlineText(next.notice.deadline).urgent
                        ? "text-red-700 dark:text-red-400"
                        : "text-fg-4")
                    }
                  >
                    {deadlineText(next.notice.deadline).text}
                  </span>
                </p>
              </>
            ) : (
              <p className="mt-0.5 text-sm text-fg-3">
                No open deadlines among your saved tenders.
              </p>
            )}
          </div>
        </>
      )}
    </Card>
  );
}

export default function DashboardPage() {
  const [firmName, setFirmName] = useState("");
  const [profile, setProfile] = useState<CompanyProfile | null>(null);
  const [contracts, setContracts] = useState<PastContract[]>([]);
  const [tenders, setTenders] = useState<Tender[]>([]);
  const [latestReport, setLatestReport] = useState<EligibilityReport | null>(
    null,
  );
  // null until loaded, and stays null if it fails, so the card hides
  // itself instead of breaking the dashboard.
  const [saved, setSaved] = useState<SavedTender[] | null>(null);
  // The newest published notices, for the news column.
  const [newNotices, setNewNotices] = useState<Notice[]>([]);
  const [isNewsLoading, setIsNewsLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // Load everything at once, then the report of the newest checked tender.
  useEffect(() => {
    Promise.all([getMe(), getProfile(), listContracts(), listTenders()])
      .then(async ([me, loadedProfile, loadedContracts, loadedTenders]) => {
        setFirmName(me.firm?.name ?? "");
        setProfile(loadedProfile);
        setContracts(loadedContracts);
        setTenders(loadedTenders);
        const newest = loadedTenders.find(
          (tender) => tender.status === "analyzed",
        );
        if (newest) setLatestReport(await getReport(newest.id));
      })
      .catch((problem) => setError(errorMessage(problem)))
      .finally(() => setIsLoading(false));
    listSavedTenders({ sort: "deadline" })
      .then(setSaved)
      .catch(() => setSaved(null));
    // If notices cannot be loaded, the news still shows tips and updates.
    listNotices({ sort: "newest", page_size: 4 })
      .then((page) => setNewNotices(page.items))
      .catch(() => setNewNotices([]))
      .finally(() => setIsNewsLoading(false));
  }, []);

  const completeness = profileCompleteness(profile);
  const analyzed = tenders.filter((tender) => tender.status === "analyzed");
  const waiting = tenders.length - analyzed.length;

  const steps: Step[] = [
    {
      done: completeness === 100,
      title: "Fill in the company profile",
      text: `Turnover, liquid assets, years in business, trade licence, TIN and BIN. ${completeness}% filled in.`,
      to: "/profile",
      action: "Profile",
    },
    {
      done: contracts.length > 0,
      title: "Record past contracts",
      text: 'Needed for the "similar works" clause in most tenders.',
      to: "/profile#contracts",
      action: "Add",
    },
    {
      done: tenders.length > 0,
      title: "Upload a tender document",
      text: "The PDF downloaded from e-GP or the procuring entity.",
      to: "/tenders",
      action: "Upload",
    },
    {
      done: analyzed.length > 0,
      title: "Run the check",
      text: "Each qualification criterion is marked met, not met or to check by hand.",
      to: "/tenders",
      action: "Tenders",
    },
  ];
  const stepsDone = steps.filter((step) => step.done).length;

  // One friendly sentence about where the firm stands right now.
  const notMet =
    latestReport?.results.filter((item) => item.status === "not_met").length ??
    0;
  const status =
    tenders.length === 0
      ? "Let's get your first tender checked. It only takes a few minutes."
      : waiting > 0
        ? `You have ${waiting} tender${waiting === 1 ? "" : "s"} waiting to be checked.`
        : notMet > 0
          ? `Your latest tender has ${notMet} condition${notMet === 1 ? "" : "s"} to sort out before you bid.`
          : "You're all caught up. Nice work.";

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-fg-4">{greeting()}</p>
            {isLoading ? (
              <Skeleton className="mt-2 h-8 w-56" />
            ) : (
              <h1 className="mt-1 text-2xl font-semibold text-fg">
                {firmName || "Overview"}
              </h1>
            )}
            {!isLoading && <p className="mt-1 text-fg-3">{status}</p>}
          </div>
          <Link
            to="/tenders"
            className="inline-flex items-center gap-2 rounded-md bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-800 dark:bg-brand-500 dark:hover:bg-brand-400"
          >
            <Upload aria-hidden="true" className="size-4" />
            Upload tender
          </Link>
        </div>

        <Message kind="error">{error}</Message>

        {isLoading ? (
          <Skeleton className="h-28 rounded-lg" />
        ) : (
          <div className="grid divide-y divide-line rounded-lg border border-line bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <Figure
              label="Tenders uploaded"
              value={tenders.length}
              note={
                tenders.length
                  ? `Last on ${formatDate(tenders[0].uploaded_at)}`
                  : "None yet"
              }
            />
            <Figure
              label="Checked"
              value={analyzed.length}
              note={waiting ? `${waiting} not checked yet` : "All up to date"}
            />
            <Figure
              label="Profile filled in"
              value={`${completeness}%`}
              note={`${contracts.length} past contract${contracts.length === 1 ? "" : "s"} on record`}
            />
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <Card
              title={stepsDone === steps.length ? "Setup complete" : "Setup"}
              description={
                stepsDone === steps.length
                  ? "Everything is in place. Keep your profile up to date after each audit."
                  : `${stepsDone} of ${steps.length} done. Finish these and your reports will be far more accurate.`
              }
              padded={false}
            >
              <ol className="divide-y divide-line-subtle">
                {steps.map((step, index) => (
                  <StepItem key={step.title} step={step} number={index + 1} />
                ))}
              </ol>
            </Card>
          </div>

          <div className="space-y-6">
            {isLoading ? (
              <Skeleton className="h-64 rounded-lg" />
            ) : (
              <LatestReportCard report={latestReport} />
            )}

            {!isLoading && <SavedTendersCard saved={saved} />}

            <Card
              title="Recent tenders"
              actions={
                tenders.length > 0 && (
                  <Link
                    to="/tenders"
                    className="text-sm font-medium text-accent hover:underline"
                  >
                    All tenders
                  </Link>
                )
              }
              padded={false}
            >
              {isLoading ? (
                <SkeletonRows rows={2} label="Loading tenders…" />
              ) : tenders.length === 0 ? (
                <EmptyState title="No tenders uploaded">
                  Got a tender you're thinking of bidding on? Upload it and
                  we'll go through it with you.
                </EmptyState>
              ) : (
                <ul className="divide-y divide-line-subtle">
                  {tenders.slice(0, 5).map((tender) => (
                    <li key={tender.id}>
                      <Link
                        to={
                          tender.status === "analyzed"
                            ? `/tenders/${tender.id}/report`
                            : "/tenders"
                        }
                        className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-surface-muted"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-fg">
                            {tender.title}
                          </p>
                          <p className="text-xs text-fg-4">
                            {formatDate(tender.uploaded_at)}
                          </p>
                        </div>
                        <TenderStatusBadge status={tender.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      </div>

      {/* News on the right; under everything else on narrower screens. */}
      <aside className="xl:sticky xl:top-20 xl:self-start">
        <NewsFeed
          items={buildNews(newNotices, saved ?? [])}
          isLoading={isNewsLoading}
        />
      </aside>

      <DateBadge />
    </div>
  );
}
