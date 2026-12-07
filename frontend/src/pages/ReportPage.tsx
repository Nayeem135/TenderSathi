// ReportPage: the eligibility report for one tender (FR-12 to FR-14).
// A summary card on top, then every condition with its verdict and reason,
// which can be filtered by verdict and printed.
import { Download, Printer } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";

import {
  errorMessage,
  getReport,
  type EligibilityStatus,
  type ReportItem,
  type Tender,
} from "../api";
import Button from "../components/Button";
import Card from "../components/Card";
import DonutChart, { VERDICT_COLORS } from "../components/DonutChart";
import EmptyState from "../components/EmptyState";
import Message from "../components/Message";
import { ChecklistScene } from "../components/authIllustrations";
import PageHeader from "../components/PageHeader";
import Skeleton from "../components/Skeleton";
import StatusLabel, { STATUS_LOOKS } from "../components/StatusLabel";
import { csvFileName, reportToCsv, saveCsv } from "../exportCsv";
import { IS_NATIVE } from "../native";
import { formatCategory, formatDate } from "../format";

type Filter = "all" | EligibilityStatus;

// The order verdicts are listed in: problems first.
const ORDER: EligibilityStatus[] = ["not_met", "needs_review", "met"];

function SummaryCard({ results }: { results: ReportItem[] }) {
  const total = results.length;
  const count = (status: EligibilityStatus) => results.filter((item) => item.status === status).length;
  const met = count("met");
  const notMet = count("not_met");
  const verdict =
    notMet > 0
      ? { text: `${notMet} condition${notMet === 1 ? " is" : "s are"} not met. The firm does not qualify as things stand.`, tone: "text-red-700 dark:text-red-400" }
      : met === total
        ? { text: "Every condition is met.", tone: "text-green-700 dark:text-green-400" }
        : { text: "Nothing fails outright, but some items need checking by hand.", tone: "text-amber-700 dark:text-amber-300" };

  return (
    <Card>
      <div className="flex flex-col gap-6 md:flex-row md:items-center">
        {/* The chart is decorative; the written counts beside it carry the
            same information for anyone who cannot see colour. */}
        <DonutChart
          segments={(["met", "not_met", "needs_review"] as const).map((status) => ({
            value: count(status),
            color: VERDICT_COLORS[status],
          }))}
          centerValue={`${Math.round((met / Math.max(total, 1)) * 100)}%`}
          centerLabel="met"
          size={156}
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-fg-4">Summary</p>
          <p className="mt-1 text-2xl font-semibold text-fg">
            {met} of {total} conditions met
          </p>
          <p className={`mt-1 font-medium ${verdict.tone}`}>{verdict.text}</p>

          <ul className="mt-5 grid gap-3 sm:grid-cols-3">
            {(["met", "not_met", "needs_review"] as const).map((status) => (
              <li
                key={status}
                className="flex items-center justify-between rounded-md border border-line px-3 py-2"
              >
                <StatusLabel status={status} />
                <span className="figures text-lg text-fg">{count(status)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}

// Plain advice on what to do about each kind of result.
function NextSteps({ results }: { results: ReportItem[] }) {
  const notMet = results.filter((item) => item.status === "not_met").length;
  const review = results.filter((item) => item.status === "needs_review").length;
  const tips: { title: string; text: string }[] = [];
  if (notMet > 0) {
    tips.push({
      title: `Fix the ${notMet} "not met" item${notMet === 1 ? "" : "s"} first`,
      text: "These decide whether your bid is accepted. Check that your profile figures are current; if they are, a joint venture or a bank credit line can often close the gap.",
    });
  }
  if (review > 0) {
    tips.push({
      title: `Look over the ${review} item${review === 1 ? "" : "s"} marked "needs review"`,
      text: "We couldn't decide these on our own. Open the tender at the page shown and confirm each one by hand. It usually takes a few minutes.",
    });
  }
  tips.push({
    title: "Keep a copy",
    text: "Print the report or download the CSV to share with your bid team or accountant.",
  });

  return (
    <Card title="What to do next">
      <ol className="space-y-3">
        {tips.map((tip, index) => (
          <li key={tip.title} className="flex gap-3">
            <span className="figures flex size-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs text-accent">
              {index + 1}
            </span>
            <div>
              <p className="text-sm font-medium text-fg">{tip.title}</p>
              <p className="mt-0.5 text-sm text-fg-4">{tip.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

export default function ReportPage() {
  // The tender id comes from the address: /tenders/7/report -> "7".
  const { tenderId } = useParams();

  const [tender, setTender] = useState<Tender | null>(null);
  const [results, setResults] = useState<ReportItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  // Load the report when the page opens, and again if the id in the
  // address changes.
  useEffect(() => {
    setIsLoading(true);
    setError("");
    getReport(Number(tenderId))
      .then((report) => {
        setTender(report.tender ?? null);
        setResults(report.results);
      })
      .catch((problem) => setError(errorMessage(problem)))
      .finally(() => setIsLoading(false));
  }, [tenderId]);

  // Problems first, then in document order within each verdict.
  const sorted = [...results].sort(
    (a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || a.id - b.id,
  );
  const shown = filter === "all" ? sorted : sorted.filter((item) => item.status === filter);
  const filters: { value: Filter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "not_met", label: "Not met" },
    { value: "needs_review", label: "Needs review" },
    { value: "met", label: "Met" },
  ];

  return (
    <>
      <PageHeader
        picture={ChecklistScene}
        title="Eligibility report"
        description={
          tender ? (
            <>
              <span className="font-medium text-white print:text-black">{tender.title}</span>
              <span className="text-brand-300"> · </span>uploaded {formatDate(tender.uploaded_at)}
            </>
          ) : undefined
        }
        actions={
          results.length > 0 && (
            <>
              <Button
                variant="secondary"
                icon={<Download aria-hidden="true" className="size-4" />}
                onClick={async () => {
                  // In document order, like the tender itself.
                  const inOrder = [...results].sort((a, b) => a.id - b.id);
                  try {
                    const how = await saveCsv(csvFileName(tender?.title ?? ""), reportToCsv(inOrder));
                    if (how === "downloaded") toast.success("CSV downloaded");
                  } catch {
                    toast.error("The CSV could not be shared.");
                  }
                }}
              >
                {IS_NATIVE ? "Share CSV" : "Download CSV"}
              </Button>
              {/* The Android app cannot print; sharing the CSV covers it. */}
              {!IS_NATIVE && (
                <Button
                  variant="secondary"
                  icon={<Printer aria-hidden="true" className="size-4" />}
                  onClick={() => window.print()}
                >
                  Print
                </Button>
              )}
            </>
          )
        }
      />

      <Message kind="error">{error}</Message>

      {isLoading ? (
        <div role="status" className="space-y-4">
          <span className="sr-only">Loading report…</span>
          <Skeleton className="h-48 rounded-lg" />
          <Skeleton className="h-32 rounded-lg" />
          <Skeleton className="h-32 rounded-lg" />
        </div>
      ) : error ? null : results.length === 0 ? (
        <Card>
          <EmptyState
            title="This tender has not been checked yet"
            action={
              <Link
                to="/tenders"
                className="inline-flex items-center rounded-md bg-brand-700 px-4 py-2 text-sm font-medium text-white hover:bg-brand-800 dark:bg-brand-500"
              >
                Back to tenders
              </Link>
            }
          >
            Run the check from the Tenders page and the report will appear here.
          </EmptyState>
        </Card>
      ) : (
        <div className="space-y-6">
          <SummaryCard results={results} />
          <NextSteps results={results} />

          <section aria-labelledby="conditions-heading">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 id="conditions-heading" className="text-lg font-semibold text-fg">
                Conditions
              </h2>
              {/* Filter buttons. aria-pressed tells screen readers which is on. */}
              <div
                className="no-print flex max-w-full overflow-x-auto rounded-md border border-line-strong whitespace-nowrap"
                role="group"
                aria-label="Show"
              >
                {filters.map(({ value, label }) => {
                  const number = value === "all" ? results.length : results.filter((r) => r.status === value).length;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={filter === value}
                      onClick={() => setFilter(value)}
                      className={
                        "border-l border-line-strong px-3 py-1.5 text-sm transition-colors first:border-l-0 " +
                        (filter === value
                          ? "bg-surface-subtle font-medium text-fg"
                          : "bg-surface text-fg-3 hover:text-fg")
                      }
                    >
                      {label} <span className="figures text-fg-5">{number}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {shown.length === 0 ? (
              <Card>
                <p className="text-sm text-fg-4">No conditions with this result. Good news, or try another filter.</p>
              </Card>
            ) : (
              <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
                {shown.map((item) => (
                  <li
                    key={item.id}
                    className={`border-l-[3px] px-5 py-4 break-inside-avoid ${STATUS_LOOKS[item.status]?.accent ?? ""}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 text-sm text-fg-4">
                        <span className="font-medium text-fg-2">{formatCategory(item.category)}</span>
                        {item.clause && <span className="figures text-xs">Cl. {item.clause}</span>}
                        {item.page !== null && <span className="figures text-xs">p. {item.page}</span>}
                      </div>
                      <StatusLabel status={item.status} />
                    </div>
                    <p className="mt-2 text-fg">{item.text}</p>
                    <p className="mt-2 text-sm text-fg-3">
                      <span className="text-fg-4">Reason: </span>
                      {item.reason}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </>
  );
}
