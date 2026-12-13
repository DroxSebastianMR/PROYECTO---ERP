import type { ReactNode } from "react";

export function RecordCode({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex whitespace-nowrap rounded-md border border-line bg-surface-muted px-2 py-1 font-numeric text-xs text-ink">
      {children}
    </span>
  );
}
