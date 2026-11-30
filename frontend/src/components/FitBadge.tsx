// FitBadge: how well a notice suits the firm, as "Good fit 85%". The words
// and an icon carry the meaning, so it is clear without colour, in a
// black-and-white print and to screen readers.
import { CircleAlert, CircleCheck, CircleMinus } from "lucide-react";

import { fitLevel } from "../discovery";

const LOOKS = {
  good: {
    Icon: CircleCheck,
    className: "border-green-200 dark:border-green-500/30 bg-green-50 dark:bg-green-500/10 text-green-800 dark:text-green-300",
  },
  fair: {
    Icon: CircleMinus,
    className: "border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 text-amber-900 dark:text-amber-200",
  },
  poor: {
    Icon: CircleAlert,
    className: "border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 text-red-800 dark:text-red-300",
  },
};

export default function FitBadge({ score }: { score: number }) {
  const { level, label } = fitLevel(score);
  const { Icon, className } = LOOKS[level];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${className}`}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {label}
      <span className="figures">{score}%</span>
    </span>
  );
}
