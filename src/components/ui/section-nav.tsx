import type { LucideIcon } from "lucide-react";

export const SectionNav = <Id extends string,>({ label, items, active, onChange }: {
  label: string;
  items: readonly { id: Id; label: string; icon: LucideIcon; disabled?: boolean }[];
  active: Id;
  onChange: (id: Id) => void;
}) => (
  <nav aria-label={label} className="mt-4 flex gap-6 overflow-x-auto border-b border-line">
    {items.map(({ id, label: itemLabel, icon: Icon, disabled }) => (
      <button
        key={id}
        type="button"
        onClick={() => onChange(id)}
        disabled={disabled}
        aria-current={active === id ? "true" : undefined}
        className="flex shrink-0 items-center gap-2 border-b-2 border-transparent py-3 text-sm font-medium text-muted hover:text-primary focus-visible:outline-primary aria-[current=true]:border-primary aria-[current=true]:text-primary disabled:opacity-45"
      >
        <Icon className="size-4" aria-hidden="true" />
        {itemLabel}
      </button>
    ))}
  </nav>
);
