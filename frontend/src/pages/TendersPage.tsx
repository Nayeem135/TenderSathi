// TendersPage: upload tenders, list them, analyze one, and see its
// conditions (FR-09 to FR-11).
import { ArrowRight, Play, Search, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import {
  analyzeTender,
  deleteTender,
  errorMessage,
  getConditions,
  listTenders,
  type Condition,
  type Tender,
} from "../api";
import Button from "../components/Button";
import Card from "../components/Card";
import ConditionsTable from "../components/ConditionsTable";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import Message from "../components/Message";
import { BlueprintScene } from "../components/authIllustrations";
import PageHeader from "../components/PageHeader";
import { SkeletonRows } from "../components/Skeleton";
import Spinner from "../components/Spinner";
import TenderStatusBadge from "../components/TenderStatusBadge";
import UploadTenderForm from "../components/UploadTenderForm";
import { formatDate } from "../format";

export default function TendersPage() {
  const [tenders, setTenders] = useState<Tender[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  // The tender waiting for "Delete" to be confirmed, and whether it is being deleted.
  const [toDelete, setToDelete] = useState<Tender | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  // The text typed in the search box above the list.
  const [search, setSearch] = useState("");

  // The tender whose conditions are shown under the list, if any.
  const [selected, setSelected] = useState<Tender | null>(null);
  const [conditions, setConditions] = useState<Condition[]>([]);
  // The id of the tender that is busy, and what it is busy with. Only one
  // tender is worked on at a time, so the other buttons are disabled.
  const [busy, setBusy] = useState<{ id: number; doing: "analyzing" | "loading" } | null>(null);

  async function loadTenders() {
    try {
      setTenders(await listTenders());
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadTenders();
  }, []);

  // Show the conditions already saved for a tender.
  async function handleView(tender: Tender) {
    setError("");
    setBusy({ id: tender.id, doing: "loading" });
    try {
      setConditions(await getConditions(tender.id));
      setSelected(tender);
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      setBusy(null);
    }
  }

  // Run the analysis, then show the conditions it found.
  async function handleAnalyze(tender: Tender) {
    setError("");
    setBusy({ id: tender.id, doing: "analyzing" });
    try {
      await analyzeTender(tender.id);
      const found = await getConditions(tender.id);
      setConditions(found);
      setSelected(tender);
      toast.success("Check finished", {
        description: `${found.length} conditions listed for ${tender.title}.`,
      });
      await loadTenders(); // the tender's status has changed
    } catch (problem) {
      setError(errorMessage(problem));
      await loadTenders(); // it may now say "Analysis failed"
    } finally {
      setBusy(null);
    }
  }

  // Runs when "Delete" is confirmed in the dialog.
  async function handleDelete(tender: Tender) {
    setError("");
    setIsDeleting(true);
    try {
      await deleteTender(tender.id);
      setTenders(tenders.filter((item) => item.id !== tender.id));
      if (selected?.id === tender.id) setSelected(null);
      toast.success("Tender removed", { description: tender.title });
    } catch (problem) {
      setError(errorMessage(problem));
    } finally {
      setIsDeleting(false);
      setToDelete(null);
    }
  }

  const shownTenders = tenders.filter((tender) =>
    tender.title.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <>
      <PageHeader
        picture={BlueprintScene}
        title="Tenders"
        description="Upload the tender document, run the check, then read the report clause by clause."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card
          className="lg:col-span-1 lg:self-start"
          title="Upload tender document"
        >
          {/* The new tender goes to the top of the list. */}
          <UploadTenderForm
            onUploaded={(tender) => {
              setTenders([tender, ...tenders]);
              setError("");
              toast.success("Uploaded", { description: `${tender.title}. Press "Run check" when you're ready.` });
            }}
          />
          <div className="mt-5 space-y-2 border-t border-line pt-4 text-sm text-fg-4">
            <p>
              <span className="font-medium text-fg-2">Where do I get the PDF?</span> Download the
              tender document from e-GP, or use the copy the procuring entity sent you.
            </p>
            <p>
              <span className="font-medium text-fg-2">Is it private?</span> Yes. Only people in your
              firm's account can see your uploads and reports.
            </p>
          </div>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <Message kind="error">{error}</Message>

          {/* aria-live makes screen readers announce the text when it appears. */}
          {/* empty:hidden: takes no space while there is nothing to say. */}
          <div aria-live="polite" className="empty:hidden">
            {busy?.doing === "analyzing" && (
              <div className="flex items-center gap-3 rounded-md border border-accent-line bg-accent-soft px-4 py-3 text-sm text-accent-strong dark:text-accent">
                <Spinner className="size-4 text-accent" />
                <span>Reading the document and comparing it with your profile. Long tenders can take a minute, so feel free to grab a cup of tea.</span>
              </div>
            )}
          </div>

          <Card
            title="Uploaded tenders"
            description={tenders.length > 0 ? `${tenders.length} in total` : undefined}
            actions={
              tenders.length > 1 && (
                <div className="relative w-full sm:w-56">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-5"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search by title"
                    aria-label="Search tenders"
                    className="w-full rounded-md bg-surface py-1.5 pr-3 pl-9 text-sm ring-1 ring-line-strong placeholder:text-fg-5 focus:ring-brand-600 focus:outline-none"
                  />
                </div>
              )
            }
            padded={false}
          >
            {isLoading ? (
              <SkeletonRows rows={3} label="Loading tenders…" />
            ) : tenders.length === 0 ? (
              <EmptyState title="No tenders uploaded">
                Upload a tender PDF using the form, then press "Run check". We'll list every
                condition and tell you which ones your firm meets.
              </EmptyState>
            ) : shownTenders.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-fg-4">Nothing matches "{search}". Try a shorter word.</p>
            ) : (
              <ul className="divide-y divide-line-subtle">
                {shownTenders.map((tender) => {
                  const isBusy = busy?.id === tender.id;
                  return (
                    <li
                      key={tender.id}
                      className={
                        "flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between " +
                        (selected?.id === tender.id ? "bg-accent-soft/40" : "")
                      }
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-fg">{tender.title}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-fg-4">
                          <TenderStatusBadge status={tender.status} />
                          <span>Uploaded {formatDate(tender.uploaded_at)}</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                        {tender.status === "analyzed" && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={busy !== null}
                              isLoading={isBusy && busy.doing === "loading"}
                              onClick={() => handleView(tender)}
                            >
                              Conditions
                            </Button>
                            <Link
                              to={`/tenders/${tender.id}/report`}
                              className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-1.5 text-sm font-medium text-fg hover:bg-surface-subtle"
                            >
                              Report
                              <ArrowRight aria-hidden="true" className="size-4" />
                            </Link>
                          </>
                        )}
                        <Button
                          size="sm"
                          variant={tender.status === "analyzed" ? "secondary" : "primary"}
                          disabled={busy !== null}
                          isLoading={isBusy && busy.doing === "analyzing"}
                          icon={<Play aria-hidden="true" className="size-3.5" />}
                          onClick={() => handleAnalyze(tender)}
                        >
                          {isBusy && busy.doing === "analyzing"
                            ? "Checking…"
                            : tender.status === "analyzed"
                              ? "Run again"
                              : "Run check"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy !== null}
                          icon={<Trash2 aria-hidden="true" className="size-4" />}
                          onClick={() => setToDelete(tender)}
                          aria-label={`Remove ${tender.title}`}
                          className="text-fg-4 hover:text-red-600 dark:hover:text-red-400"
                        />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {selected && (
            <Card
              title={selected.title}
              description={`${conditions.length} conditions, in document order`}
              actions={
                <Link
                  to={`/tenders/${selected.id}/report`}
                  className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:underline"
                >
                  Open report
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              }
              padded={false}
            >
              <ConditionsTable conditions={conditions} />
            </Card>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={toDelete !== null}
        title="Remove this tender?"
        message={`"${toDelete?.title ?? ""}" will be removed along with its conditions and report. This can't be undone.`}
        confirmLabel="Remove"
        isWorking={isDeleting}
        onConfirm={() => toDelete && handleDelete(toDelete)}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}
