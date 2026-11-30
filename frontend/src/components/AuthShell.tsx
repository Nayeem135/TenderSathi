// AuthShell: the frame around the login and register forms, in one box.
//
// Two halves on a wide screen: the form on a plain white left half, and a
// slideshow of tender pictures with motivational captions on the right. On
// a phone only the form is shown. What the app does is on the About page.
import type { ReactNode } from "react";

import AuthSlideshow from "./AuthSlideshow";
import Logo from "./Logo";

type AuthShellProps = {
  title: ReactNode;
  subtitle: ReactNode;
  children: ReactNode;
  footer: ReactNode;
  // false for a form on its own (Register), without the blue panel.
  showcase?: boolean;
};

// The page behind the box: plain light grey (deep navy in dark mode).
const BACKDROP = "min-h-screen bg-gray-200 dark:bg-slate-950";

function FormSide({ title, subtitle, children, footer }: Omit<AuthShellProps, "showcase">) {
  return (
    <div className="flex flex-col px-6 py-7 sm:px-10 lg:px-14">
      {/* No theme switch here: it appears after sign-in, in the top bar. */}
      <div className="flex items-center">
        <Logo />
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

// The right half: the picture slideshow and nothing else.
function Showcase() {
  return (
    <aside className="relative hidden min-h-[44rem] overflow-hidden bg-brand-950 lg:block">
      <AuthSlideshow />
    </aside>
  );
}

// Everything sits in one rounded box in the middle of the page: the form on
// the left and the blue panel on the right, or the form alone.
export default function AuthShell({ showcase = true, ...form }: AuthShellProps) {
  return (
    <div className={`${BACKDROP} flex items-center justify-center p-3 sm:p-6 lg:p-8`}>
      <div
        className={
          "grid w-full overflow-hidden rounded-2xl bg-surface shadow-xl shadow-slate-900/10 ring-1 ring-slate-900/5 " +
          "dark:shadow-black/50 dark:ring-white/10 " +
          (showcase ? "max-w-[84rem] lg:min-h-[44rem] lg:grid-cols-2" : "max-w-xl")
        }
      >
        <FormSide {...form} />
        {showcase && <Showcase />}
      </div>
    </div>
  );
}
