// DiscoverPage: browse published tender notices, filter them, see how well
// each one suits the firm, and save the promising ones.
import { ChevronLeft, ChevronRight, RotateCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import {
  analyzeSavedTender,
  ApiError,
  deleteSavedTender,
  errorMessage,
  getNotice,
  listNotices,
  saveNotice,
  type Notice,
  type NoticePage,
  type NoticeQuery,
} from "../api";
import Button from "../components/Button";
import EmptyState from "../components/EmptyState";
import Message from "../components/Message";
import NoticeCard from "../components/NoticeCard";
import NoticeDrawer from "../components/NoticeDrawer";
import NoticeFilters from "../components/NoticeFilters";
import { PortScene } from "../components/authIllustrations";
import PageHeader from "../components/PageHeader";
import Skeleton from "../components/Skeleton";
import { hasFilters, NOTICES_PER_PAGE, readNoticeQuery, readOpenNotice, writeNoticeQuery } from "../discovery";

function LoadingCards() {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Loading notices…</span>
      {[0, 1, 2, 3].map((key) => (
        <div key={key} className="space-y-3 rounded-lg border border-line bg-surface p-5">
          <div className="flex gap-2">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-5 w-14" />
          </div>
          <Skeleton className="h-5 w-3/4" />
          <div className="grid gap-2 sm:grid-cols-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function DiscoverPage() {
  // The filters are read from the address bar on every render, so the URL
  // is the one place they are kept. See discovery.ts for why.
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const query = useMemo(() => readNoticeQuery(params), [params]);
  const queryKey = writeNoticeQuery(query).toString();

  const [result, setResult] = useState<NoticePage | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  // Bumped to load the same filters again (the Retry button).
  const [reloads, setReloads] = useState(0);

  // The details drawer. Its notice id lives in the URL as well, so a link
  // to one notice can be shared, and the back button closes the drawer.
  const openId = readOpenNotice(params);
  const [detail, setDetail] = useState<Notice | null>(null);
  const [detailError, setDetailError] = useState("");
  const [detailReloads, setDetailReloads] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState("");

  // Load the full notice when the drawer opens. Until it arrives, the card's
  // copy from the list is shown, so the drawer is never blank.
  useEffect(() => {
    setDetail(null);
    setDetailError("");
    setAnalyzeError("");
    if (openId === null) return;
    let active = true;
    getNotice(openId)
      .then((notice) => active && setDetail(notice))
      .catch((problem) => active && setDetailError(errorMessage(problem)));
    return () => {
      active = false;
    };
  }, [openId, detailReloads]);

  // Load the notices whenever the filters change. `active` drops the answer
  // to an older request that arrives after a newer one, so a slow response
  // can never overwrite the list for the latest filters.
  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");
    listNotices({ ...readNoticeQuery(new URLSearchParams(queryKey)), page_size: NOTICES_PER_PAGE })
      .then((page) => active && setResult(page))
      .catch((problem) => active && setError(errorMessage(problem)))
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, [queryKey, reloads]);

  // A filter change starts again from page 1. `replace` keeps typing in the
  // search box from filling the browser history with one entry per word.
  const changeFilters = useCallback(
    (changes: Partial<NoticeQuery>) => {
      setParams(writeNoticeQuery({ ...readNoticeQuery(params), ...changes, page: 1 }), { replace: true });
    },
    [params, setParams],
  );

  function goToPage(page: number) {
    setParams(writeNoticeQuery({ ...query, page }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function clearFilters() {
    setParams(writeNoticeQuery({ sort: query.sort }), { replace: true });
  }

  function openNotice(notice: Notice) {
    const next = new URLSearchParams(params);
    next.set("notice", String(notice.id));
    setParams(next);
  }

  const closeNotice = useCallback(() => {
    const next = new URLSearchParams(params);
    next.delete("notice");
    setParams(next);
  }, [params, setParams]);

  // ---- saving, with an optimistic update ------------------------------------
  //
  // The bookmark changes the moment it is clicked, before the server has
  // answered. If the server then refuses, the change is undone and a toast
  // says why. Notices whose request is still on its way are remembered, so
  // a quick double click cannot send two requests for the same notice.

  const inFlight = useRef(new Set<number>());

  // Changes one notice in the list and in the drawer, so both agree.
  function patchNotice(id: number, changes: Partial<Notice>) {
    setResult((current) =>
      current && {
        ...current,
        items: current.items.map((item) => (item.id === id ? { ...item, ...changes } : item)),
      },
    );
    setDetail((current) => (current && current.id === id ? { ...current, ...changes } : current));
  }

  async function toggleSave(notice: Notice) {
    if (inFlight.current.has(notice.id)) return;
    inFlight.current.add(notice.id);

    const before = { is_saved: notice.is_saved, saved_tender_id: notice.saved_tender_id };
    patchNotice(notice.id, { is_saved: !notice.is_saved });

    try {
      if (before.is_saved && before.saved_tender_id !== null) {
        await deleteSavedTender(before.saved_tender_id);
        patchNotice(notice.id, { saved_tender_id: null });
        toast("Removed from saved", { description: notice.title });
      } else {
        const saved = await saveNotice(notice.id);
        patchNotice(notice.id, { saved_tender_id: saved.id });
        toast.success("Saved", { description: notice.title });
      }
    } catch (problem) {
      if (problem instanceof ApiError && problem.status === 409) {
        // Already saved, for example from another tab. Not a failure:
        // reload so the card shows the saved state with its id.
        setReloads((count) => count + 1);
        setDetailReloads((count) => count + 1);
      } else {
        patchNotice(notice.id, before);
        toast.error(before.is_saved ? "Couldn't remove it from saved" : "Couldn't save this notice", {
          description: errorMessage(problem),
        });
      }
    } finally {
      inFlight.current.delete(notice.id);
    }
  }

  // ---- analysing a notice ------------------------------------------------------
  //
  // Analysis works on a saved tender, so an unsaved notice is saved first.
  // When it finishes, the usual eligibility report opens.

  async function analyze(notice: Notice) {
    setIsAnalyzing(true);
    setAnalyzeError("");
    try {
      let savedId = notice.is_saved ? notice.saved_tender_id : null;
      if (savedId === null) {
        try {
          const saved = await saveNotice(notice.id);
          savedId = saved.id;
        } catch (problem) {
          if (!(problem instanceof ApiError && problem.status === 409)) throw problem;
          // Saved meanwhile somewhere else: look up its id.
          savedId = (await getNotice(notice.id)).saved_tender_id;
        }
        patchNotice(notice.id, { is_saved: true, saved_tender_id: savedId });
      }
      if (savedId === null) throw new Error("Could not save this notice. Please try again.");

      const analysed = await analyzeSavedTender(savedId);
      toast.success("Analysis finished", { description: notice.title });
      navigate(`/tenders/${analysed.tender_id}/report`);
    } catch (problem) {
      setAnalyzeError(errorMessage(problem));
    } finally {
      setIsAnalyzing(false);
    }
  }

  const total = result?.total ?? 0;
  const page = query.page ?? 1;
  const pages = Math.max(1, Math.ceil(total / NOTICES_PER_PAGE));
  const first = total === 0 ? 0 : (page - 1) * NOTICES_PER_PAGE + 1;
  const last = Math.min(page * NOTICES_PER_PAGE, total);

  return (
    <>
      <PageHeader
        picture={PortScene}
        title="Discover tenders"
        description="Published notices from procuring entities across Bangladesh, scored against your company profile. Save the ones worth a closer look."
      />

      <div className="space-y-4">
        <NoticeFilters query={query} onChange={changeFilters} onClear={clearFilters} />

        {error ? (
          <div className="space-y-3">
            <Message kind="error">{error}</Message>
            <Button
              variant="secondary"
              icon={<RotateCw aria-hidden="true" className="size-4" />}
              onClick={() => setReloads((count) => count + 1)}
            >
              Try again
            </Button>
          </div>
        ) : isLoading && !result ? (
          <LoadingCards />
        ) : total === 0 ? (
          <div className="rounded-lg border border-line bg-surface">
            {hasFilters(query) ? (
              <EmptyState
                title="No notices match these filters"
                action={
                  <Button variant="secondary" onClick={clearFilters}>
                    Clear filters
                  </Button>
                }
              >
                Try a wider value range, another district, or tick "Show closed notices too".
              </EmptyState>
            ) : (
              <EmptyState title="No open notices right now">
                New notices are added as they are published. Check back soon, or upload a tender PDF
                you already have on the <Link to="/tenders" className="text-accent hover:underline">Tenders page</Link>.
              </EmptyState>
            )}
          </div>
        ) : result && result.items.length === 0 && !isLoading ? (
          // An old link can point past the last page.
          <div className="rounded-lg border border-line bg-surface">
            <EmptyState
              title="There's nothing on this page"
              action={
                <Button variant="secondary" onClick={() => goToPage(1)}>
                  Back to page 1
                </Button>
              }
            >
              The list is shorter now than when this link was made.
            </EmptyState>
          </div>
        ) : (
          <>
            <p aria-live="polite" className="text-sm text-fg-4">
              {isLoading ? (
                "Updating…"
              ) : (
                <>
                  Showing <span className="figures text-fg-2">{first}–{last}</span> of{" "}
                  <span className="figures text-fg-2">{total}</span> notice{total === 1 ? "" : "s"}
                </>
              )}
            </p>

            <ul className={`space-y-3 transition-opacity ${isLoading ? "opacity-60" : ""}`}>
              {result?.items.map((notice) => (
                <NoticeCard key={notice.id} notice={notice} onToggleSave={toggleSave} onOpen={openNotice} />
              ))}
            </ul>

            {pages > 1 && (
              <nav aria-label="Pages" className="flex items-center justify-between gap-3 pt-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1 || isLoading}
                  icon={<ChevronLeft aria-hidden="true" className="size-4" />}
                  onClick={() => goToPage(page - 1)}
                >
                  Previous
                </Button>
                <span className="text-sm text-fg-4">
                  Page <span className="figures text-fg-2">{page}</span> of{" "}
                  <span className="figures text-fg-2">{pages}</span>
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= pages || isLoading}
                  onClick={() => goToPage(page + 1)}
                >
                  Next
                  <ChevronRight aria-hidden="true" className="size-4" />
                </Button>
              </nav>
            )}
          </>
        )}
      </div>

      <NoticeDrawer
        open={openId !== null}
        notice={detail ?? result?.items.find((item) => item.id === openId) ?? null}
        isLoading={detail === null && !result?.items.some((item) => item.id === openId)}
        loadError={detailError}
        onRetry={() => setDetailReloads((count) => count + 1)}
        onClose={closeNotice}
        onToggleSave={toggleSave}
        onAnalyze={analyze}
        isAnalyzing={isAnalyzing}
        analyzeError={analyzeError}
      />
    </>
  );
}
