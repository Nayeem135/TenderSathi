// AboutPage: what TenderSathi does, how to use it, and about this project.
import {
  Bookmark,
  BrainCircuit,
  Building2,
  Compass,
  Download,
  FileSearch,
  Landmark,
  LayoutDashboard,
  ListChecks,
  ShieldCheck,
  Smartphone,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";

import Card from "../components/Card";
import { RiverScene } from "../components/authIllustrations";
import PageHeader from "../components/PageHeader";
import { IS_NATIVE } from "../native";
import { isIos, isStandalone } from "../pwa";

const CAPABILITIES = [
  {
    Icon: FileSearch,
    title: "Reads tender PDFs",
    text: "Upload a tender document and every qualification clause is found, with its page and clause number.",
  },
  {
    Icon: ListChecks,
    title: "Checks each condition",
    text: "Every condition is marked met, not met or needs review, with a one-line reason you can verify.",
  },
  {
    Icon: TrendingUp,
    title: "Turnover & experience",
    text: "Compares the turnover and years of experience a tender asks for with your company profile.",
  },
  {
    Icon: Wallet,
    title: "Liquid assets",
    text: "Checks the liquid assets or credit line requirement, in lakh and crore as tenders write them.",
  },
  {
    Icon: Landmark,
    title: "Licences & TIN",
    text: "Notes the trade licence, TIN and VAT registration a tender asks for, against what you have recorded.",
  },
  {
    Icon: Compass,
    title: "Finds new tenders",
    text: "Browse live notices from e-GP with a fit score for your firm, and filter by district, value and deadline.",
  },
  {
    Icon: Bookmark,
    title: "Tracks your bids",
    text: "Save the promising notices, track each bid, and get an email 7, 3 and 1 day before a deadline.",
  },
  {
    Icon: Download,
    title: "Print or CSV reports",
    text: "Print the eligibility report or download it as a CSV to share with your bid team or accountant.",
  },
];

const STEPS = [
  {
    Icon: Building2,
    title: "Fill in your company profile",
    text: "Turnover, liquid assets, years of experience, licences and your completed contracts.",
    to: "/profile",
  },
  {
    Icon: Compass,
    title: "Find or upload a tender",
    text: "Pick a notice on Discover, or upload a tender PDF you already have.",
    to: "/discover",
  },
  {
    Icon: ListChecks,
    title: "Run the check",
    text: "Each condition in the document is compared with your profile.",
    to: "/tenders",
  },
  {
    Icon: LayoutDashboard,
    title: "Read the report and decide",
    text: "See what is met, fix what is not, and confirm the items that need review.",
    to: "/dashboard",
  },
];

const TEAM = [
  { name: "Nayeem", role: "AI and analysis", text: "Condition extraction with Gemini, the offline fallback, and the eligibility matcher." },
  { name: "Aysha", role: "Backend foundation", text: "Accounts and sign-in, the database models, and the company profile API." },
  { name: "Tonny", role: "Frontend", text: "The web app: every page, the forms, dark mode and the reports." },
];

const STACK = ["React", "TypeScript", "Vite", "Tailwind CSS", "PWA", "FastAPI", "PostgreSQL", "SQLAlchemy", "Google Gemini"];

export default function AboutPage() {
  return (
    <>
      <PageHeader picture={RiverScene} title="About TenderSathi" description="What the app does, how to use it, and the project behind it." />

      <div className="space-y-6">
        {/* Intro */}
        {/* Pale blue, so it does not run into the navy banner above. */}
        <section className="relative overflow-hidden rounded-xl border border-brand-100 bg-gradient-to-br from-brand-50 via-white to-brand-50 p-7 sm:p-9 dark:border-line dark:from-brand-500/10 dark:via-surface dark:to-brand-500/5">
          <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-brand-500 to-brand-800" />
          <div className="relative max-w-3xl">
            <p className="text-xs font-medium tracking-[0.14em] text-brand-700 uppercase dark:text-brand-300">Tender eligibility, clause by clause</p>
            <h2 className="mt-2 text-2xl leading-snug font-semibold text-fg sm:text-3xl">
              TenderSathi helps construction firms in Bangladesh know whether they qualify for a public
              tender, before they spend time and money preparing a bid.
            </h2>
            <p className="mt-4 leading-relaxed text-fg-3">
              A tender document can run to dozens of pages, and missing one qualification clause is
              enough for a bid to be rejected. TenderSathi reads the document, lists every condition,
              and checks each one against your firm's own records, so you can see at a glance where you
              stand and what still needs attention.
            </p>
          </div>
        </section>

        {/* What it does */}
        <Card title="What TenderSathi does" description="Eight things the app takes off your desk.">
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {CAPABILITIES.map(({ Icon, title, text }) => (
              <li key={title} className="rounded-lg border border-line p-4">
                <span className="flex size-9 items-center justify-center rounded-md bg-accent-soft text-accent">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <h3 className="mt-3 text-sm font-semibold text-fg">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-fg-4">{text}</p>
              </li>
            ))}
          </ul>
        </Card>

        {/* How it works */}
        <Card title="How it works" description="Four steps from a tender notice to a decision.">
          <ol className="grid gap-4 md:grid-cols-4">
            {STEPS.map(({ Icon, title, text, to }, index) => (
              <li key={title} className="relative">
                <Link to={to} className="block h-full rounded-lg border border-line p-4 transition-colors hover:border-brand-500 hover:bg-surface-muted">
                  <div className="flex items-center gap-2.5">
                    <span className="figures flex size-7 items-center justify-center rounded-full bg-brand-700 text-xs text-white dark:bg-brand-500">
                      {index + 1}
                    </span>
                    <Icon aria-hidden="true" className="size-5 text-fg-4" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-fg">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-fg-4">{text}</p>
                </Link>
              </li>
            ))}
          </ol>
        </Card>

        <div className="grid gap-6 lg:grid-cols-5">
          {/* About the project */}
          <Card title="About this project" className="lg:col-span-3">
            <div className="space-y-4 text-sm leading-relaxed text-fg-3">
              <p>
                TenderSathi is a <span className="font-medium text-fg">final year capstone project (2026)</span>.
                It started from a simple problem: small and mid-sized contractors read long tender
                documents by hand to find out whether they are even allowed to bid, and a single missed
                requirement can cost them the tender security and weeks of work.
              </p>
              <p>
                The app combines an AI model that reads the tender document with plain, testable rules
                that compare the numbers. When no AI key is available it still works, using sample
                conditions, so it can always be demonstrated.
              </p>
            </div>

            <h3 className="mt-6 text-sm font-semibold text-fg">The team</h3>
            <ul className="mt-3 grid gap-3 sm:grid-cols-3">
              {TEAM.map(({ name, role, text }) => (
                <li key={name} className="rounded-lg border border-line p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-800 text-sm font-semibold text-white">
                      {name[0]}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-fg">{name}</p>
                      <p className="text-xs text-accent">{role}</p>
                    </div>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-fg-4">{text}</p>
                </li>
              ))}
            </ul>
          </Card>

          <div className="space-y-6 lg:col-span-2">
            <Card title="Built with">
              <ul className="flex flex-wrap gap-2">
                {STACK.map((tool) => (
                  <li key={tool} className="rounded-md border border-line bg-surface-muted px-2.5 py-1 text-xs font-medium text-fg-2">
                    {tool}
                  </li>
                ))}
              </ul>
              <p className="mt-4 flex items-start gap-2 text-sm text-fg-4">
                <BrainCircuit aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
                The fit score on Discover uses plain rules, not AI, so it is instant and the same every time.
              </p>
            </Card>

            <Card title="On your phone">
              <p className="flex items-start gap-2 text-sm leading-relaxed text-fg-3">
                <Smartphone aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
                {IS_NATIVE ? (
                  <span>You are using the TenderSathi Android app.</span>
                ) : isStandalone() ? (
                  <span>You are using the installed TenderSathi app.</span>
                ) : isIos() ? (
                  <span>
                    Install TenderSathi as an app: in Safari tap <span className="font-medium text-fg">Share</span>,
                    then <span className="font-medium text-fg">Add to Home Screen</span>.
                  </span>
                ) : (
                  <span>
                    Install TenderSathi as an app: tap <span className="font-medium text-fg">Install app</span> at
                    the top of the page, or choose <span className="font-medium text-fg">Install app</span> /{" "}
                    <span className="font-medium text-fg">Add to Home screen</span> in your browser menu. It opens
                    full screen, like any other app. An Android app (APK) is also available from your team.
                  </span>
                )}
              </p>
            </Card>

            <Card title="Good to know">
              <p className="flex items-start gap-2 text-sm leading-relaxed text-fg-3">
                <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-green-600 dark:text-green-400" />
                Results are a first check, not legal advice. Always read the tender document itself before
                you submit a bid. Your tenders, reports and notes are visible only to your own firm.
              </p>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
