// LandingPage: the public website, the first thing a visitor sees at "/".
//
// Laid out like a tender platform's home page: a sticky top bar, a hero
// with a sign-up card, the four steps from notice to bid, four feature
// blocks with pictures, the newest live tenders, a before/after comparison,
// the sectors covered, the phone app, questions and answers, a closing
// call to action and the footer.
//
// The pictures are the public-works illustrations (authIllustrations.tsx),
// each used once on the page. The page is always white and blue, like the
// logo, even when the app is in dark mode (the .light-scope class).
import {
  ArrowRight,
  BellRing,
  Bookmark,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Compass,
  FileSearch,
  ListChecks,
  MapPin,
  Menu,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useRef, useState, type ComponentType, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";

import { getPublicSummary, type PublicSummary } from "../api";
import { useAuth } from "../auth";
import {
  BridgeScene,
  BuildingScene,
  ContractScene,
  DocumentsScene,
  EmbankmentScene,
  HospitalScene,
  MapScene,
  OfficeScene,
  OnlineBidScene,
  PowerScene,
  RoadScene,
  SchoolScene,
  WarehouseScene,
  WaterScene,
} from "../components/authIllustrations";
import Logo from "../components/Logo";
import { CATEGORY_LABELS, deadlineText } from "../discovery";

const EGP_URL = "https://www.eprocure.gov.bd/";

const NAV = [
  { href: "#journey", label: "How it works" },
  { href: "#features", label: "Features" },
  { href: "#tenders", label: "Live tenders" },
  { href: "#sectors", label: "Sectors" },
  { href: "#faq", label: "FAQ" },
];

// ---- small building blocks ---------------------------------------------------

// A picture from the sign-in page in a rounded frame.
function Picture({ Scene, className = "" }: { Scene: ComponentType; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-2xl shadow-xl ring-1 ring-brand-900/10 ${className}`}>
      <div className="aspect-[3/2] w-full">
        <Scene />
      </div>
    </div>
  );
}

function SectionHeading({ eyebrow, title, text }: { eyebrow: string; title: ReactNode; text: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold tracking-[0.14em] text-brand-600 uppercase">{eyebrow}</p>
      <h2 className="mt-2 text-3xl leading-tight font-semibold tracking-tight text-slate-900 sm:text-4xl">{title}</h2>
      <p className="mt-3 text-lg leading-relaxed text-slate-600">{text}</p>
    </div>
  );
}

// The "firm name + email" card. Sends both on to the register form.
function SignUpCard({ compact = false }: { compact?: boolean }) {
  const navigate = useNavigate();
  const [firmName, setFirmName] = useState("");
  const [email, setEmail] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    navigate("/register", { state: { firmName: firmName.trim(), email: email.trim() } });
  }

  const input =
    "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[0.9375rem] text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-200 focus:outline-none";

  return (
    <form
      onSubmit={submit}
      className={`rounded-2xl bg-white text-left shadow-2xl ring-1 ring-black/5 ${compact ? "p-6" : "p-7"}`}
    >
      {!compact && (
        <>
          <p className="text-xl font-semibold text-slate-900">Start for free</p>
          <p className="mt-1 text-sm text-slate-500">No payment · Ready in two minutes</p>
        </>
      )}
      <div className={`space-y-3 ${compact ? "" : "mt-5"}`}>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Firm name</span>
          <input
            className={`${input} mt-1`}
            value={firmName}
            onChange={(event) => setFirmName(event.target.value)}
            placeholder="e.g. Rahman Builders Ltd."
            autoComplete="organization"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Work email</span>
          <input
            className={`${input} mt-1`}
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@yourfirm.com"
            autoComplete="email"
          />
        </label>
      </div>
      <button
        type="submit"
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-4 py-3 font-semibold text-white shadow-sm transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      >
        Create my free account
        <ArrowRight aria-hidden="true" className="size-4" />
      </button>
      <p className="mt-4 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-brand-700 hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
}

// ---- top bar -------------------------------------------------------------------

function TopBar({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const actions = signedIn ? (
    <Link
      to="/dashboard"
      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
    >
      Go to dashboard
      <ArrowRight aria-hidden="true" className="size-4" />
    </Link>
  ) : (
    <>
      <Link to="/login" className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:text-brand-700">
        Log in
      </Link>
      <Link
        to="/register"
        className="rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-800"
      >
        Start free
      </Link>
    </>
  );

  return (
    <header
      className={`sticky top-0 z-40 border-b bg-white/95 backdrop-blur transition-shadow ${scrolled ? "border-slate-200 shadow-sm" : "border-transparent"}`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
        <Link to="/" aria-label="TenderSathi home" onClick={() => window.scrollTo({ top: 0 })}>
          <Logo />
        </Link>
        <nav aria-label="Website" className="hidden flex-1 items-center justify-center gap-1 lg:flex">
          {NAV.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-brand-50 hover:text-brand-700"
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2 lg:flex">{actions}</div>
        <button
          type="button"
          className="ml-auto rounded-md p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? <X aria-hidden="true" className="size-6" /> : <Menu aria-hidden="true" className="size-6" />}
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        </button>
      </div>
      {open && (
        <div id="site-menu" className="border-t border-slate-200 bg-white px-4 pt-2 pb-4 lg:hidden">
          <nav aria-label="Website" className="flex flex-col">
            {NAV.map(({ href, label }) => (
              <a
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2.5 font-medium text-slate-700 hover:bg-brand-50"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3">{actions}</div>
        </div>
      )}
    </header>
  );
}

// ---- hero ------------------------------------------------------------------------

const HERO_SCENES = [BridgeScene, EmbankmentScene, PowerScene];

function Hero({ summary, signedIn }: { summary: PublicSummary | null; signedIn: boolean }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setShown((index) => (index + 1) % HERO_SCENES.length), 7000);
    return () => clearInterval(timer);
  }, []);

  const stats = [
    { value: summary ? summary.open_notices.toLocaleString("en-IN") : "Live", label: "open tenders right now" },
    { value: summary ? String(summary.districts) : "64", label: "districts covered" },
    { value: "7 · 3 · 1", label: "day deadline reminders" },
  ];

  return (
    <section className="relative isolate overflow-hidden bg-brand-950">
      {/* The pictures, slowly changing, behind a blue wash. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        {HERO_SCENES.map((Scene, index) => (
          <div
            key={index}
            className={`absolute inset-0 transition-opacity duration-[1500ms] ${index === shown ? "opacity-100" : "opacity-0"}`}
          >
            <Scene />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950 via-brand-950/90 to-brand-900/60" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_10%,rgb(147_197_253/0.25),transparent_55%)]" />
      </div>

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1fr_24rem] lg:px-8 lg:py-28">
        <div className="text-white">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-brand-100 ring-1 ring-white/20">
            <Sparkles aria-hidden="true" className="size-4 text-brand-300" />
            For contractors, suppliers and consultants in Bangladesh
          </p>
          <h1 className="mt-6 max-w-3xl text-4xl leading-[1.1] font-semibold tracking-tight sm:text-5xl lg:text-6xl">
            Win the public tenders you're{" "}
            <span className="font-display font-normal text-brand-300 italic">qualified</span> for.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-brand-100">
            TenderSathi finds live e-GP tenders that suit your firm, reads the tender document for you, and checks
            every condition against your records, before you spend a single taka on the bid.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to={signedIn ? "/dashboard" : "/register"}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 font-semibold text-brand-800 shadow-lg hover:bg-brand-50"
            >
              {signedIn ? "Open my dashboard" : "Create a free account"}
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
            <a
              href="#tenders"
              className="inline-flex items-center gap-2 rounded-lg px-5 py-3 font-semibold text-white ring-1 ring-white/40 hover:bg-white/10"
            >
              See live tenders
            </a>
          </div>
          <dl className="mt-12 grid max-w-xl grid-cols-3 gap-4 border-t border-white/15 pt-6">
            {stats.map(({ value, label }) => (
              <div key={label}>
                <dt className="sr-only">{label}</dt>
                <dd className="figures text-xl font-semibold whitespace-nowrap text-white sm:text-3xl">{value}</dd>
                <dd className="mt-1 text-sm text-brand-200">{label}</dd>
              </div>
            ))}
          </dl>
        </div>

        {signedIn ? (
          <div className="rounded-2xl bg-white p-7 shadow-2xl">
            <p className="text-xl font-semibold text-slate-900">Welcome back</p>
            <p className="mt-1 text-sm text-slate-500">Your tenders, reports and reminders are waiting.</p>
            <Link
              to="/dashboard"
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-4 py-3 font-semibold text-white hover:bg-brand-800"
            >
              Go to dashboard
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        ) : (
          <SignUpCard />
        )}
      </div>
    </section>
  );
}

// ---- the four steps ----------------------------------------------------------------

const STEPS = [
  { Icon: Compass, title: "Discover", text: "Live tenders from e-GP, each scored for how well it fits your firm." },
  { Icon: ListChecks, title: "Check eligibility", text: "Upload the tender PDF. Every condition is found and checked against your profile." },
  { Icon: Bookmark, title: "Track your bids", text: "Save tenders, move them from interested to submitted, and keep notes." },
  { Icon: Trophy, title: "Bid with confidence", text: "Get reminded before deadlines, and submit knowing you qualify." },
];

function Journey() {
  return (
    <section id="journey" className="scroll-mt-20 bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="How it works"
          title="Your path to a winning bid"
          text="Four steps from a published notice to a confident submission."
        />
        <ol className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ Icon, title, text }, index) => (
            <li
              key={title}
              className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-lg"
            >
              <span className="flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-800 text-white shadow-md">
                <Icon aria-hidden="true" className="size-6" />
              </span>
              <span className="figures absolute top-6 right-6 text-sm font-semibold text-brand-300">0{index + 1}</span>
              <h3 className="mt-5 text-lg font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// ---- the four feature blocks ---------------------------------------------------------

type Feature = {
  Scene: ComponentType;
  title: string;
  intro: string;
  parts: { Icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>; title: string; text: string }[];
  benefits: string[];
  cta: string;
};

const FEATURES: Feature[] = [
  {
    Scene: MapScene,
    title: "Discover tenders that fit your firm",
    intro: "Stop scrolling through hundreds of notices. See the ones that make sense for you first.",
    parts: [
      {
        Icon: Compass,
        title: "Live e-GP notices",
        text: "New notices from the national e-GP portal several times a day, with district, category and closing time.",
      },
      {
        Icon: Sparkles,
        title: "A fit score for every notice",
        text: "Turnover, experience, similar works and deadline: four clear rules score each notice out of 100, with the reason for each.",
      },
    ],
    benefits: [
      "Filter by district, category, value and deadline",
      "Sort by best fit, newest or closing soon",
      "Open the original notice on e-GP in one tap",
    ],
    cta: "Start discovering",
  },
  {
    Scene: DocumentsScene,
    title: "Read every clause in seconds",
    intro: "A sixty-page tender document no longer takes an afternoon.",
    parts: [
      {
        Icon: FileSearch,
        title: "AI condition finder",
        text: "Google Gemini reads the document and lists every requirement: turnover, liquid assets, experience, licences and tender security.",
      },
      {
        Icon: ListChecks,
        title: "A verdict for each condition",
        text: "Every condition is marked met, not met or needs review, with the page and clause it came from.",
      },
    ],
    benefits: [
      "Numbers are checked with exact rules, never guessed",
      "Understands lakh and crore as tenders write them",
      "Share the report as a CSV or print it",
    ],
    cta: "Check a tender",
  },
  {
    Scene: ContractScene,
    title: "Never miss a deadline again",
    intro: "Keep every bid moving, and always know what closes next.",
    parts: [
      {
        Icon: Bookmark,
        title: "Saved tenders board",
        text: "Move each tender from interested to preparing, submitted or not eligible, with notes for your team.",
      },
      {
        Icon: BellRing,
        title: "Email reminders",
        text: "An email 7, 3 and 1 day before a saved tender closes, so nothing slips through.",
      },
    ],
    benefits: [
      "Upcoming deadlines right on your dashboard",
      "One switch to turn reminders on or off",
      "Works on your phone as an app",
    ],
    cta: "Start tracking",
  },
  {
    Scene: OfficeScene,
    title: "Your firm, ready for every bid",
    intro: "Enter your records once and use them on every tender.",
    parts: [
      {
        Icon: Building2,
        title: "Company profile",
        text: "Turnover, liquid assets, years of experience, trade licence, TIN and VAT registration in one place.",
      },
      {
        Icon: CheckCircle2,
        title: "Past contracts",
        text: "Completed works count toward similar-works clauses automatically.",
      },
    ],
    benefits: [
      "See at a glance how complete your profile is",
      "Your data is visible only to your own firm",
      "Update once, and every report uses the new figures",
    ],
    cta: "Set up my firm",
  },
];

// The line beside the feature blocks: it fills downward as the page is
// scrolled, following a point 60% of the way down the screen. Each feature
// has a numbered dot on the line; once the fill passes it, the dot lights
// up and that feature slides in.
function useScrollLine() {
  const box = useRef<HTMLDivElement>(null);
  const markers = useRef<(HTMLSpanElement | null)[]>([]);
  const [fill, setFill] = useState(0);
  const [reached, setReached] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const element = box.current;
      if (!element) return;
      const anchor = window.innerHeight * 0.6;
      const rect = element.getBoundingClientRect();
      setFill(Math.min(Math.max(anchor - rect.top, 0), rect.height));
      let count = 0;
      for (const marker of markers.current) {
        if (marker && marker.getBoundingClientRect().top + marker.offsetHeight / 2 <= anchor) count += 1;
      }
      setReached(count);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return { box, markers, fill, reached };
}

function Features() {
  const { box, markers, fill, reached } = useScrollLine();
  return (
    <section id="features" className="scroll-mt-20 bg-slate-50 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Features"
          title="Everything a bid team needs, in one place"
          text="From the first look at a notice to the day you submit."
        />
        <div ref={box} className="relative mt-16 space-y-20 lg:space-y-28">
          {/* The track, and the blue fill that grows down it as you scroll. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-4 w-1 -translate-x-1/2 rounded-full bg-brand-100 lg:left-1/2">
            <div
              className="absolute inset-x-0 top-0 rounded-full bg-gradient-to-b from-brand-300 via-brand-500 to-brand-700 transition-[height] duration-150 ease-out"
              style={{ height: fill }}
            />
            {/* A glowing tip at the end of the fill. */}
            <span
              className="absolute left-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-600 shadow-[0_0_0_6px_rgb(59_130_246/0.25),0_0_18px_4px_rgb(59_130_246/0.55)] transition-[top] duration-150 ease-out"
              style={{ top: fill, opacity: fill > 0 ? 1 : 0 }}
            />
          </div>

          {FEATURES.map((feature, index) => {
            const isOn = index < reached;
            return (
            <article
              key={feature.title}
              className={`relative grid items-center gap-10 pl-12 transition-all duration-700 ease-out lg:grid-cols-2 lg:gap-28 lg:pl-0 ${isOn ? "translate-y-0 opacity-100" : "translate-y-6 opacity-40"}`}
            >
              {/* This feature's dot on the line. */}
              <span
                ref={(element) => {
                  markers.current[index] = element;
                }}
                aria-hidden="true"
                className={`figures absolute top-0 left-4 z-10 flex size-9 -translate-x-1/2 items-center justify-center rounded-full text-sm font-semibold ring-4 ring-slate-50 transition-all duration-500 lg:top-1/2 lg:left-1/2 lg:size-11 lg:-translate-y-1/2 ${isOn ? "scale-110 bg-brand-700 text-white shadow-lg shadow-brand-700/30" : "scale-100 border-2 border-brand-200 bg-white text-brand-400"}`}
              >
                {index + 1}
              </span>
              <div className={index % 2 === 1 ? "lg:order-2" : ""}>
                <Picture Scene={feature.Scene} />
              </div>
              <div>
                <span className="figures text-sm font-semibold text-brand-600">0{index + 1}</span>
                <h3 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{feature.title}</h3>
                <p className="mt-3 text-lg text-slate-600">{feature.intro}</p>
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  {feature.parts.map(({ Icon, title, text }) => (
                    <div key={title}>
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
                          <Icon aria-hidden={true} className="size-4" />
                        </span>
                        <h4 className="font-semibold text-slate-900">{title}</h4>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p>
                    </div>
                  ))}
                </div>
                <ul className="mt-6 space-y-2">
                  {feature.benefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-2 text-slate-700">
                      <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-600" />
                      {benefit}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register"
                  className="mt-7 inline-flex items-center gap-2 rounded-lg bg-brand-700 px-5 py-2.5 font-semibold text-white hover:bg-brand-800"
                >
                  {feature.cta}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
            </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ---- live tenders ---------------------------------------------------------------------

function LiveTenders({ summary, failed }: { summary: PublicSummary | null; failed: boolean }) {
  if (failed) return null;
  return (
    <section id="tenders" className="scroll-mt-20 bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Live tenders"
          title="Fresh from e-GP right now"
          text="The newest open notices. Sign in to see how well each one fits your firm."
        />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(summary?.latest ?? Array.from({ length: 6 }, () => null)).map((notice, index) => {
            if (!notice) {
              return <li key={index} className="h-48 animate-pulse rounded-2xl bg-slate-100" />;
            }
            const due = deadlineText(notice.deadline);
            return (
              <li
                key={notice.id}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-300 hover:shadow-lg"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-md bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">
                    {CATEGORY_LABELS[notice.category] ?? notice.category}
                  </span>
                  {notice.source === "egp" && (
                    <span className="rounded-md bg-green-50 px-2 py-0.5 font-semibold text-green-700">e-GP live</span>
                  )}
                  <span className="figures text-slate-400">{notice.source_ref}</span>
                </div>
                <h3 className="mt-3 line-clamp-2 font-semibold text-slate-900">{notice.title}</h3>
                <p className="mt-1 line-clamp-1 text-sm text-slate-500">{notice.procuring_entity}</p>
                <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-sm">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <MapPin aria-hidden="true" className="size-4 text-slate-400" />
                    {notice.location ?? "Bangladesh"}
                  </span>
                  <span className={`flex items-center gap-1.5 font-medium ${due.urgent ? "text-red-600" : "text-brand-700"}`}>
                    <CalendarClock aria-hidden="true" className="size-4" />
                    {due.text}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-10 text-center">
          <Link
            to="/discover"
            className="inline-flex items-center gap-2 rounded-lg border border-brand-200 bg-brand-50 px-5 py-3 font-semibold text-brand-800 hover:bg-brand-100"
          >
            {summary ? `Browse all ${summary.open_notices.toLocaleString("en-IN")} open tenders` : "Browse all tenders"}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

// ---- before and after ---------------------------------------------------------------------

const WITHOUT = [
  "Hours lost checking e-GP and newspapers every day",
  "Sixty-page documents read line by line",
  "Finding out you don't qualify after buying the schedule",
  "Tender security lost on a bid that was never eligible",
  "Deadlines kept on paper, or in someone's head",
  "Firm records scattered across files and emails",
];
const WITH = [
  "Matching tenders in one list, each with a fit score",
  "Every condition found in seconds, with its page",
  "Know you qualify before you spend anything",
  "Gaps spotted early, while there is time to fix them",
  "Reminders 7, 3 and 1 day before each deadline",
  "One profile, used for every bid",
];

function Comparison() {
  return (
    <section className="bg-gradient-to-b from-brand-50 to-white py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Why TenderSathi"
          title="Bidding, before and after"
          text="What changes when the checking is done for you."
        />
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-7">
            <h3 className="text-lg font-semibold text-slate-500">Without TenderSathi</h3>
            <ul className="mt-5 space-y-3.5">
              {WITHOUT.map((item) => (
                <li key={item} className="flex items-start gap-3 text-slate-600">
                  <XCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-red-400" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-brand-700 to-brand-900 p-7 text-white shadow-xl">
            <h3 className="flex items-center gap-2 text-lg font-semibold">
              With
              <Logo inverted />
            </h3>
            <ul className="mt-5 space-y-3.5">
              {WITH.map((item) => (
                <li key={item} className="flex items-start gap-3 text-brand-50">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-green-300" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---- sectors ---------------------------------------------------------------------------------

const SECTORS = [
  { Scene: RoadScene, label: "Roads & highways" },
  { Scene: BuildingScene, label: "Buildings" },
  { Scene: WaterScene, label: "Water & sanitation" },
  { Scene: SchoolScene, label: "Schools & colleges" },
  { Scene: HospitalScene, label: "Health facilities" },
  { Scene: WarehouseScene, label: "Goods & supplies" },
];

function Sectors() {
  return (
    <section id="sectors" className="scroll-mt-20 bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Sectors"
          title="Built for the work you do"
          text="Works, goods and services tenders from every ministry and district."
        />
        <ul className="mt-12 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
          {SECTORS.map(({ Scene, label }) => (
            <li key={label} className="group relative overflow-hidden rounded-2xl shadow-md ring-1 ring-brand-900/10">
              <div className="aspect-[3/2] transition-transform duration-500 group-hover:scale-105">
                <Scene />
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-brand-950/90 to-transparent px-4 pt-10 pb-3">
                <p className="font-semibold text-white sm:text-lg">{label}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// ---- phone app -------------------------------------------------------------------------------

function PhoneApp() {
  return (
    <section className="bg-slate-50 py-20 sm:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div>
          <p className="text-sm font-semibold tracking-[0.14em] text-brand-600 uppercase">On your phone</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Take TenderSathi to site
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-slate-600">
            Check a notice between meetings, move a bid along from the site office, and get your deadline reminders
            wherever you are.
          </p>
          <ul className="mt-6 space-y-3">
            {[
              "An Android app, with the same account as the website",
              "Or install the website straight to your home screen",
              "Share eligibility reports by WhatsApp or email",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3 text-slate-700">
                <Smartphone aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand-600" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <Picture Scene={OnlineBidScene} />
      </div>
    </section>
  );
}

// ---- questions ------------------------------------------------------------------------------

const FAQ = [
  {
    q: "Is TenderSathi free?",
    a: "Yes. TenderSathi is a final-year capstone project and is free to use.",
  },
  {
    q: "Where do the tenders come from?",
    a: "Live notices are read from the public tender list on Bangladesh's national e-GP portal. Each one links back to the original notice on e-GP.",
  },
  {
    q: "How does the eligibility check work?",
    a: "Google Gemini reads the tender document and lists its conditions. Numbers such as turnover, liquid assets and years of experience are then compared with your profile using exact rules, so the arithmetic is never left to the AI.",
  },
  {
    q: "Does it replace reading the tender?",
    a: "No. It is a fast first check that shows where you stand and what needs attention. Always read the tender document itself before you submit a bid.",
  },
  {
    q: "Who can see my firm's data?",
    a: "Only the users of your own firm. Your profile, uploaded tenders, reports and notes are never shown to anyone else.",
  },
  {
    q: "Can I use it on my phone?",
    a: "Yes: use the Android app, or open the website on your phone and add it to your home screen.",
  },
];

function Questions() {
  return (
    <section id="faq" className="scroll-mt-20 bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <SectionHeading eyebrow="FAQ" title="Questions, answered" text="The things firms ask most before they start." />
        <div className="mt-12 divide-y divide-slate-200 rounded-2xl border border-slate-200">
          {FAQ.map(({ q, a }) => (
            <details key={q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-slate-900">
                {q}
                <ChevronDown
                  aria-hidden="true"
                  className="size-5 shrink-0 text-brand-600 transition-transform group-open:rotate-180"
                />
              </summary>
              <p className="mt-3 leading-relaxed text-slate-600">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---- closing call to action -------------------------------------------------------------------

function ClosingCta({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="relative isolate overflow-hidden bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 py-20 sm:py-24">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_15%_0%,rgb(147_197_253/0.3),transparent_50%)]"
      />
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_24rem] lg:px-8">
        <div className="text-white">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Start winning the tenders you qualify for
          </h2>
          <ul className="mt-8 space-y-4">
            {[
              { Icon: Compass, text: "Find tenders that match your firm, every day" },
              { Icon: ShieldCheck, text: "Know you qualify before you spend on a bid" },
              { Icon: BellRing, text: "Get reminded before every deadline" },
            ].map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-lg text-brand-50">
                <span className="flex size-10 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/20">
                  <Icon aria-hidden="true" className="size-5 text-brand-200" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        {signedIn ? (
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 font-semibold text-brand-800 shadow-lg hover:bg-brand-50"
          >
            Go to dashboard
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        ) : (
          <SignUpCard compact />
        )}
      </div>
    </section>
  );
}

// ---- footer --------------------------------------------------------------------------------

function Footer() {
  const columns = [
    {
      title: "Product",
      links: [
        { label: "How it works", href: "#journey" },
        { label: "Features", href: "#features" },
        { label: "Live tenders", href: "#tenders" },
        { label: "Sectors", href: "#sectors" },
      ],
    },
    {
      title: "Resources",
      links: [
        { label: "FAQ", href: "#faq" },
        { label: "e-GP portal", href: EGP_URL, external: true },
        { label: "About TenderSathi", to: "/about" },
      ],
    },
    {
      title: "Account",
      links: [
        { label: "Log in", to: "/login" },
        { label: "Create an account", to: "/register" },
      ],
    },
  ];

  return (
    <footer className="bg-brand-950 text-brand-100">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)] lg:px-8">
        <div>
          <Logo inverted />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-brand-200">
            Tender eligibility, clause by clause. Helping firms in Bangladesh bid on the public tenders they can win.
          </p>
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <h3 className="text-sm font-semibold tracking-wide text-white uppercase">{column.title}</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {column.links.map((link) => (
                <li key={link.label}>
                  {"to" in link && link.to ? (
                    <Link to={link.to} className="text-brand-200 hover:text-white">
                      {link.label}
                    </Link>
                  ) : (
                    <a
                      href={link.href}
                      className="text-brand-200 hover:text-white"
                      {...("external" in link && link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    >
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-brand-300 sm:px-6 lg:px-8">
          <p>© 2026 TenderSathi. Final year capstone project.</p>
          <p>Results are a first check, not legal advice.</p>
        </div>
      </div>
    </footer>
  );
}

// ---- the page ---------------------------------------------------------------------------------

export default function LandingPage() {
  const { token } = useAuth();
  const signedIn = Boolean(token);
  const [summary, setSummary] = useState<PublicSummary | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    document.title = "TenderSathi: win the public tenders you qualify for";
    // Menu links glide to their section instead of jumping.
    const html = document.documentElement;
    const before = html.style.scrollBehavior;
    html.style.scrollBehavior = "smooth";
    getPublicSummary()
      .then(setSummary)
      .catch(() => setFailed(true));
    return () => {
      html.style.scrollBehavior = before;
      document.title = "TenderSathi";
    };
  }, []);

  return (
    <div className="light-scope min-h-screen bg-white text-slate-900">
      <TopBar signedIn={signedIn} />
      <main>
        <Hero summary={summary} signedIn={signedIn} />
        <Journey />
        <Features />
        <LiveTenders summary={summary} failed={failed} />
        <Comparison />
        <Sectors />
        <PhoneApp />
        <Questions />
        <ClosingCta signedIn={signedIn} />
      </main>
      <Footer />
    </div>
  );
}
