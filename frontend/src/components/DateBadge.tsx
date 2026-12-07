// DateBadge: today's day and date in a small badge fixed to the lower
// right corner of the screen. It checks once a minute, so it changes over
// at midnight if the page is left open.
import { CalendarDays } from "lucide-react";
import { useEffect, useState } from "react";

export default function DateBadge() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const day = now.toLocaleDateString("en-GB", { weekday: "long" });
  const date = now.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <div className="no-print pointer-events-none fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-2.5 rounded-lg border border-line bg-surface/95 px-3.5 py-2 shadow-lg backdrop-blur sm:right-6 lg:bottom-6">
      <CalendarDays aria-hidden="true" className="size-5 text-accent" />
      <p className="leading-tight">
        <span className="block text-xs font-semibold text-fg">{day}</span>
        <time dateTime={now.toISOString().slice(0, 10)} className="block text-xs text-fg-4">
          {date}
        </time>
      </p>
    </div>
  );
}
