// PageHeader: the blue banner at the top of each page, in the website's
// navy and blue, with the page's title, a sentence saying what the page is
// for, its main buttons, and the page's own picture on the right.
import type { ComponentType, ReactNode } from "react";

type PageBannerProps = {
  // One of the illustrations in authIllustrations.tsx. Each page has its
  // own, and none of them is used on the website, so no picture repeats.
  picture?: ComponentType;
  // A smaller picture, for a banner in a narrower column (the dashboard).
  narrow?: boolean;
  children: ReactNode;
};

// The banner itself, also used by the dashboard for its own heading.
export function PageBanner({ picture: Picture, narrow = false, children }: PageBannerProps) {
  const pictureWidth = narrow ? "sm:w-[18rem]" : "sm:w-[22rem] lg:w-[28rem]";
  const roomForPicture = narrow ? "sm:pr-[16rem]" : "sm:pr-[20rem] lg:pr-[26rem]";
  return (
    <section
      className={
        "relative isolate mb-6 overflow-hidden rounded-2xl bg-brand-950 shadow-lg shadow-brand-900/20 " +
        // Printed (the report) it becomes a plain heading in black on white.
        "print:mb-4 print:rounded-none print:bg-transparent print:shadow-none"
      }
    >
      <div aria-hidden="true" className="absolute inset-0 -z-10 print:hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800" />
        {Picture && (
          // Faint behind the words on a phone; on the right, fading in from
          // the left, on wider screens.
          <div className={`absolute inset-0 opacity-25 sm:left-auto sm:opacity-100 sm:[mask-image:linear-gradient(to_right,transparent,black_45%)] ${pictureWidth}`}>
            <Picture />
          </div>
        )}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_15%_0%,rgb(147_197_253/0.22),transparent_55%)]" />
      </div>
      {/* Tall enough to show most of the picture, with the words centred. */}
      <div
        className={`flex flex-col justify-center px-6 py-7 sm:px-8 print:min-h-0 print:p-0 ${Picture ? `sm:min-h-56 ${roomForPicture}` : ""}`}
      >
        {children}
      </div>
    </section>
  );
}

type PageHeaderProps = {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  // A small link above the title, such as "← Back to tenders".
  back?: ReactNode;
  picture?: ComponentType;
};

export default function PageHeader({ title, description, actions, back, picture }: PageHeaderProps) {
  return (
    <PageBanner picture={picture}>
      {back && (
        <div className="no-print mb-3 text-sm text-brand-200 [&_a]:text-brand-200 [&_a:hover]:text-white">{back}</div>
      )}
      <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl print:text-black">{title}</h1>
      {description && <p className="mt-1.5 max-w-2xl text-brand-100 print:text-gray-700">{description}</p>}
      {actions && <div className="no-print mt-5 flex flex-wrap gap-2">{actions}</div>}
    </PageBanner>
  );
}
