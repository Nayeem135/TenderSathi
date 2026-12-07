// DashboardPage: the first page after signing in. It shows the open tenders
// in Bangladesh, one card each with the parts that matter for a bid, and on
// the right a list of tender websites in other countries.
import { ArrowRight, ExternalLink, Globe2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";

import {
  errorMessage,
  getMe,
  listNotices,
  NOTICE_CATEGORIES,
  type Notice,
  type NoticeCategory,
} from "../api";
import { CityScene } from "../components/authIllustrations";
import EmptyState from "../components/EmptyState";
import Message from "../components/Message";
import { PageBanner } from "../components/PageHeader";
import Skeleton from "../components/Skeleton";
import { CATEGORY_LABELS, deadlineText, formatDeadline } from "../discovery";
import { formatDate, formatLakhCrore } from "../format";

// How many tenders the dashboard shows; the rest are on Discover.
const TENDERS_SHOWN = 12;

function greeting(): string {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

// Each kind of tender has one colour: the line on top of its card and the
// dot by its name.
const CATEGORY_COLORS: Record<NoticeCategory, { line: string; dot: string }> = {
  works: { line: "bg-orange-500", dot: "bg-orange-500" },
  goods: { line: "bg-emerald-500", dot: "bg-emerald-500" },
  services: { line: "bg-violet-500", dot: "bg-violet-500" },
};

// "35000000" -> "৳ 3.5 crore"; "Not stated" when the notice leaves it out.
function taka(value: string | null): string {
  const text = formatLakhCrore(value);
  return text ? `৳ ${text}` : "Not stated";
}

// One line of the details list: the label on the left, the value on the right.
function Detail({ label, value }: { label: string; value: ReactNode }) {
  const missing = value === "Not stated";
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-sm text-fg-4">{label}</dt>
      <dd
        className={`min-w-0 truncate text-right text-sm ${missing ? "text-fg-5" : "font-medium text-fg"}`}
      >
        {value}
      </dd>
    </div>
  );
}

// How long is left: red in the last days, green otherwise, grey once closed.
function TimeLeft({ deadline }: { deadline: string }) {
  const left = deadlineText(deadline);
  const color = left.closed
    ? "bg-surface-muted text-fg-4"
    : left.urgent
      ? "bg-red-50 text-red-700 ring-1 ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30"
      : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30";
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${color}`}>
      {left.text}
    </span>
  );
}

function TenderCard({ notice }: { notice: Notice }) {
  const color = CATEGORY_COLORS[notice.category];
  const years = notice.required_experience_years;
  return (
    <article className="flex flex-col overflow-hidden rounded-xl bg-surface shadow-sm shadow-brand-900/5 ring-1 ring-brand-100 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-brand-900/10 hover:ring-brand-300 dark:ring-line dark:hover:ring-brand-500/50">
      <div className={`h-1 ${color.line}`} aria-hidden="true" />
      {/* The name of the tender on a pale blue band, the details on white. */}
      <div className="border-b border-brand-100 bg-gradient-to-b from-brand-50 to-brand-50/30 px-5 pt-4 pb-4 dark:border-line dark:from-brand-500/10 dark:to-transparent">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="flex items-center gap-1.5 font-semibold tracking-wide text-fg-3 uppercase">
            <span aria-hidden="true" className={`size-2 rounded-full ${color.dot}`} />
            {CATEGORY_LABELS[notice.category]}
            {notice.source === "egp" && (
              <span className="ml-1 font-medium tracking-normal text-accent normal-case">· e-GP</span>
            )}
          </span>
          <span className="figures truncate text-fg-5">{notice.source_ref}</span>
        </div>

        <h2 className="mt-3 line-clamp-2 min-h-[2.75rem] leading-snug font-semibold text-fg">
          <Link to={`/discover?notice=${notice.id}`} className="hover:text-accent">
            {notice.title}
          </Link>
        </h2>
        <p className="mt-1 truncate text-sm text-fg-3" title={notice.procuring_entity}>
          {notice.procuring_entity}
        </p>
      </div>

      <div className="flex flex-1 flex-col px-5 pt-1 pb-5">
        <dl className="divide-y divide-line-subtle border-b border-line-subtle">
          <Detail label="Estimated value" value={taka(notice.estimated_value)} />
          <Detail label="Tender security" value={taka(notice.tender_security)} />
          <Detail label="Turnover" value={taka(notice.required_turnover)} />
          <Detail
            label="Experience"
            value={years === null ? "Not stated" : `${years} year${years === 1 ? "" : "s"}`}
          />
          <Detail label="Location" value={notice.location ?? "Not stated"} />
          <Detail
            label="Published"
            value={notice.published_at ? formatDate(notice.published_at) : "Not stated"}
          />
        </dl>

        <div className="mt-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-fg-4">Deadline</p>
            <TimeLeft deadline={notice.deadline} />
          </div>
          <p className="mt-1 text-sm font-medium text-fg">{formatDeadline(notice.deadline)}</p>
        </div>

        <div className="mt-auto flex gap-2 pt-5">
          <Link
            to={`/discover?notice=${notice.id}`}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-brand-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-brand-800 dark:bg-brand-500 dark:hover:bg-brand-400"
          >
            View details
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
          {notice.document_url && (
            <a
              href={notice.document_url}
              target="_blank"
              rel="noreferrer"
              title={notice.source === "egp" ? "Open on e-GP" : "Open the tender document"}
              className="inline-flex items-center justify-center rounded-md px-3 text-fg-3 ring-1 ring-line hover:bg-surface-muted hover:text-accent"
            >
              <ExternalLink aria-hidden="true" className="size-4" />
              <span className="sr-only">
                {notice.source === "egp" ? "Open on e-GP" : "Open the tender document"} (opens in a new tab)
              </span>
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

// Official public tender websites of other countries, and of the big
// international lenders that fund projects in Bangladesh.
type Portal = { name: string; site: string; url: string };

const PORTAL_GROUPS: { title: string; portals: Portal[] }[] = [
  {
    title: "Neighbouring countries",
    portals: [
      { name: "India", site: "Central Public Procurement Portal", url: "https://eprocure.gov.in/cppp/" },
      { name: "Nepal", site: "Bolpatra e-GP", url: "https://www.bolpatra.gov.np/egp/" },
      { name: "Bhutan", site: "Bhutan e-GP", url: "https://www.egp.gov.bt/" },
      { name: "Sri Lanka", site: "PROMISE e-GP", url: "https://www.promise.lk/" },
      { name: "Pakistan", site: "Public Procurement Regulatory Authority", url: "https://www.ppra.org.pk/" },
    ],
  },
  {
    title: "Asia and Pacific",
    portals: [
      { name: "Singapore", site: "GeBIZ", url: "https://www.gebiz.gov.sg/" },
      { name: "Malaysia", site: "ePerolehan", url: "https://www.eperolehan.gov.my/" },
      { name: "Australia", site: "AusTender", url: "https://www.tenders.gov.au/" },
    ],
  },
  {
    title: "Europe and America",
    portals: [
      { name: "United Kingdom", site: "Contracts Finder", url: "https://www.contractsfinder.service.gov.uk/" },
      { name: "European Union", site: "Tenders Electronic Daily", url: "https://ted.europa.eu/" },
      { name: "United States", site: "SAM.gov", url: "https://sam.gov/" },
      { name: "Canada", site: "CanadaBuys", url: "https://canadabuys.canada.ca/" },
    ],
  },
  {
    title: "International lenders",
    portals: [
      { name: "World Bank", site: "Project procurement notices", url: "https://projects.worldbank.org/en/projects-operations/procurement" },
      { name: "Asian Development Bank", site: "ADB tenders", url: "https://www.adb.org/projects/tenders" },
      { name: "United Nations", site: "UN Global Marketplace", url: "https://www.ungm.org/Public/Notice" },
    ],
  },
];

function OtherCountriesBox() {
  return (
    <section
      aria-labelledby="other-countries"
      className="overflow-hidden rounded-xl bg-surface shadow-sm shadow-brand-900/5 ring-1 ring-brand-100 dark:ring-line"
    >
      <div className="bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 px-5 py-5 text-white">
        <h2 id="other-countries" className="flex items-center gap-2 font-semibold">
          <Globe2 aria-hidden="true" className="size-4 text-brand-200" />
          Tenders in other countries
        </h2>
        <p className="mt-1 text-sm text-brand-100">Official tender websites outside Bangladesh.</p>
      </div>
      {PORTAL_GROUPS.map((group) => (
        <div key={group.title} className="border-t border-line-subtle py-2 first-of-type:border-t-0">
          <h3 className="px-5 pt-2 pb-1 text-[0.7rem] font-semibold tracking-wider text-brand-700 uppercase dark:text-brand-300">
            {group.title}
          </h3>
          <ul>
            {group.portals.map((portal) => (
              <li key={portal.name}>
                <a
                  href={portal.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center gap-3 px-5 py-1.5 hover:bg-brand-50 dark:hover:bg-brand-500/10"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-fg group-hover:text-accent">{portal.name}</span>
                    <span className="block truncate text-xs text-fg-4">{portal.site}</span>
                  </span>
                  <ExternalLink aria-hidden="true" className="size-3.5 shrink-0 text-fg-5 group-hover:text-accent" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

export default function DashboardPage() {
  const [firmName, setFirmName] = useState("");
  const [category, setCategory] = useState<NoticeCategory | "">("");
  const [notices, setNotices] = useState<Notice[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getMe()
      .then((me) => setFirmName(me.firm?.name ?? ""))
      .catch(() => setFirmName(""));
  }, []);

  // Open tenders, closing soonest first, of the chosen kind.
  useEffect(() => {
    let current = true;
    setIsLoading(true);
    setError("");
    listNotices({ sort: "deadline", category, page_size: TENDERS_SHOWN })
      .then((page) => {
        if (!current) return;
        setNotices(page.items);
        setTotal(page.total);
      })
      .catch((problem) => current && setError(errorMessage(problem)))
      .finally(() => current && setIsLoading(false));
    return () => {
      current = false;
    };
  }, [category]);

  const allLink = category ? `/discover?category=${category}` : "/discover";

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_18rem] xl:gap-12 2xl:gap-16">
      <div className="min-w-0 space-y-6">
        {/* The banner: the website's navy and blue, with a picture behind. */}
        <PageBanner picture={CityScene} narrow>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-brand-200">
                {greeting()}
                {firmName && `, ${firmName}`}
              </p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white">Tenders in Bangladesh</h1>
              <p className="mt-1.5 text-brand-100">
                {isLoading
                  ? "Finding open tenders…"
                  : `${total} open tender${total === 1 ? "" : "s"}, closing soonest first.`}
              </p>
            </div>
            <Link
              to={allLink}
              className="inline-flex items-center gap-1.5 rounded-md bg-white px-4 py-2 text-sm font-medium text-brand-800 shadow-sm hover:bg-brand-50"
            >
              Search all tenders
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>

          <div role="group" aria-label="Kind of tender" className="mt-6 flex flex-wrap gap-2">
            {(["", ...NOTICE_CATEGORIES] as const).map((value) => {
              const active = category === value;
              return (
                <button
                  key={value || "all"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(value)}
                  className={
                    "rounded-full px-4 py-1.5 text-sm font-medium transition " +
                    (active
                      ? "bg-white text-brand-800 shadow-sm"
                      : "bg-white/10 text-white ring-1 ring-white/25 hover:bg-white/20")
                  }
                >
                  {value ? CATEGORY_LABELS[value] : "All"}
                </button>
              );
            })}
          </div>
        </PageBanner>

        <Message kind="error">{error}</Message>

        {isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-[27rem] rounded-xl" />
            ))}
          </div>
        ) : notices.length === 0 && !error ? (
          <div className="rounded-xl bg-surface ring-1 ring-line">
            <EmptyState title="No open tenders right now">
              New notices from e-GP are added every few hours. Check back soon.
            </EmptyState>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {notices.map((notice) => (
              <TenderCard key={notice.id} notice={notice} />
            ))}
          </div>
        )}

        {!isLoading && total > notices.length && (
          <div className="text-center">
            <Link
              to={allLink}
              className="inline-flex items-center gap-2 rounded-md bg-brand-700 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-brand-800 dark:bg-brand-500 dark:hover:bg-brand-400"
            >
              See all {total} tenders
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        )}
      </div>

      {/* On the right on wide screens; under the tenders on narrower ones. */}
      <aside className="xl:sticky xl:top-20 xl:self-start">
        <OtherCountriesBox />
      </aside>
    </div>
  );
}
