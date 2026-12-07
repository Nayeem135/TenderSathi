// Card: a white box with a light blue border, used to group each part of a page.
// An optional title, description and actions appear in a header row.
// `icon` is accepted but no longer drawn; headings read better without it.
import type { ReactNode } from "react";

type CardProps = {
  title?: string;
  description?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  // false for content that sets its own padding, such as a full-width table.
  padded?: boolean;
};

export default function Card({
  title,
  description,
  actions,
  children,
  className = "",
  padded = true,
}: CardProps) {
  return (
    <section
      className={`rounded-xl border border-brand-100 bg-surface shadow-sm shadow-brand-900/5 dark:border-line ${className}`}
    >
      {title && (
        // The heading on a pale blue band, like the tender cards.
        <header className="flex flex-wrap items-start justify-between gap-3 rounded-t-xl border-b border-brand-100 bg-gradient-to-b from-brand-50 to-brand-50/40 px-5 py-3.5 dark:border-line dark:from-brand-500/10 dark:to-transparent">
          <div>
            <h2 className="text-[0.9375rem] font-semibold text-fg">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-fg-4">{description}</p>}
          </div>
          {actions}
        </header>
      )}
      <div className={padded ? "p-5" : ""}>{children}</div>
    </section>
  );
}
