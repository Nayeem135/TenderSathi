// AuthShell: the frame around the login and register forms: one white box
// in the middle of the page. The pictures and what the app does are on the
// website (LandingPage), one click away through "Back to website".
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import Logo from "./Logo";

type AuthShellProps = {
  title: ReactNode;
  subtitle: ReactNode;
  children: ReactNode;
  footer: ReactNode;
};

// The page behind the box: plain light grey (deep navy in dark mode).
const BACKDROP = "min-h-screen bg-gray-200 dark:bg-slate-950";

function FormSide({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <div className="flex flex-col px-6 py-7 sm:px-10 lg:px-14">
      {/* No theme switch here: it appears after sign-in, in the top bar. */}
      <div className="flex items-center justify-between gap-3">
        {/* Back to the website (the landing page). */}
        <Link to="/" aria-label="TenderSathi home">
          <Logo />
        </Link>
        {/* A small light blue box, easy to spot without outshining the logo. */}
        <Link
          to="/"
          className="rounded-md bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-200 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-200 dark:ring-brand-400/30 dark:hover:bg-brand-500/25"
        >
          ← Back to website
        </Link>
      </div>

      <main className="flex flex-1 items-center py-8">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="text-[1.75rem] leading-tight font-semibold tracking-tight text-fg">{title}</h1>
          <p className="mt-2 leading-relaxed text-fg-3">{subtitle}</p>
          <div className="mt-7">{children}</div>
          <p className="mt-7 text-center text-sm text-fg-3">{footer}</p>
        </div>
      </main>

      <p className="text-xs text-fg-5">Final year capstone project, 2026</p>
    </div>
  );
}

// The form sits in one rounded box in the middle of the page.
export default function AuthShell(form: AuthShellProps) {
  return (
    <div className={`${BACKDROP} flex items-center justify-center p-3 sm:p-6 lg:p-8`}>
      <div
        className={
          "grid w-full overflow-hidden rounded-2xl bg-surface shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/5 " +
          "max-w-xl dark:shadow-black/50 dark:ring-white/10"
        }
      >
        <FormSide {...form} />
      </div>
    </div>
  );
}
