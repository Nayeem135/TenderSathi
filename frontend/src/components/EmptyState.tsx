// EmptyState: what a list shows when it has nothing in it yet: why it is
// empty and what to do next.
import type { ReactNode } from "react";

type EmptyStateProps = {
  icon?: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
};

export default function EmptyState({ title, children, action }: EmptyStateProps) {
  return (
    <div className="px-5 py-8">
      <h3 className="text-sm font-medium text-fg">{title}</h3>
      {children && <p className="mt-1 max-w-md text-sm text-fg-4">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
