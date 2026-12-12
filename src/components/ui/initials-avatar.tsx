import { cn } from "@/lib/utils";

export const InitialsAvatar = ({ name, inverse = false }: { name?: string; inverse?: boolean }) => (
  <span aria-hidden="true" className={cn(
    "grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold",
    inverse ? "bg-sidebar-accent text-sidebar-ink" : "border border-line bg-surface-muted text-primary",
  )}>
    {name?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toLocaleUpperCase("es") || "US"}
  </span>
);
