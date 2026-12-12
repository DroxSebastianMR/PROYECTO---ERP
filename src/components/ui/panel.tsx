import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const Panel = ({ children, className }: { children: ReactNode; className?: string }) => (
  <section className={cn("min-w-0 overflow-hidden rounded-xl border border-line bg-surface shadow-sm", className)}>
    {children}
  </section>
);

export const PanelHeader = ({ children, className }: { children: ReactNode; className?: string }) => (
  <header className={cn("flex flex-wrap items-center gap-2 border-b border-line bg-surface-muted px-4 py-3", className)}>
    {children}
  </header>
);

export const MetricCard = ({ title, icon, value, detail, badge, alert }: {
  title: string;
  icon: ReactNode;
  value: ReactNode;
  detail?: string;
  badge?: ReactNode;
  alert?: boolean;
}) => (
  <Panel className="flex h-full flex-col">
    <div className="flex-1 p-4">
      <div className="flex min-h-6 items-center justify-between gap-2">
        <h2 className="text-sm text-muted">{title}</h2>
        {badge}
      </div>
      <p className={cn("mt-2 flex flex-wrap items-center gap-x-2 text-2xl font-semibold tabular-nums", alert && "text-danger")}>
        <span className={alert ? "text-danger" : "text-primary"} aria-hidden="true">{icon}</span>
        {value}
      </p>
    </div>
    {detail && <p className="truncate border-t border-line bg-surface-muted px-4 py-3 text-sm text-muted" title={detail}>{detail}</p>}
  </Panel>
);
