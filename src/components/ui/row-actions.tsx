import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { Ellipsis, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

type RowAction = {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  destructive?: boolean;
  inline?: boolean;
  primary?: boolean;
};

const RowActionsMenu = ({ label, actions }: { label: string; actions: readonly RowAction[] }) => {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const panel = popup.current;
    const anchor = trigger.current;
    if (!panel || !anchor) return;
    // Set these attributes directly for React 18's DOM typings.
    panel.setAttribute("popover", "auto");
    anchor.setAttribute("popovertarget", id);

    const updateExpanded = () => {
      const isOpen = panel.matches(":popover-open");
      anchor.setAttribute("aria-expanded", String(isOpen));
      if (isOpen) panel.querySelector("button")?.focus({ preventScroll: true });
    };
    panel.addEventListener("toggle", updateExpanded);
    return () => panel.removeEventListener("toggle", updateExpanded);
  }, [id]);

  const positionPopup = () => {
    const panel = popup.current;
    const anchor = trigger.current;
    if (!panel || !anchor) return;
    const rect = anchor.getBoundingClientRect();
    const popupHeight = actions.length * 36 + 10;
    const fitsBelow = rect.bottom + popupHeight + 6 <= window.innerHeight;
    panel.style.right = `${Math.max(8, document.documentElement.clientWidth - rect.right)}px`;
    panel.style.top = fitsBelow ? `${rect.bottom + 6}px` : "auto";
    panel.style.bottom = fitsBelow ? "auto" : `${window.innerHeight - rect.top + 6}px`;
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-label={label}
        aria-expanded="false"
        aria-controls={id}
        onClick={positionPopup}
        className="inline-grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-muted focus-visible:outline-primary"
      >
        <Ellipsis className="size-4" aria-hidden="true" />
      </button>
      {createPortal(
        <div
          ref={popup}
          id={id}
          aria-label={label}
          className="fixed bottom-auto left-auto m-0 hidden w-44 rounded-lg border border-line bg-surface p-1 font-primary text-ink shadow-lg [&:popover-open]:block"
        >
          {actions.map(({ label: actionLabel, icon: Icon, onSelect, destructive }) => (
            <Button
              key={actionLabel}
              type="button"
              variant="ghost"
              onClick={() => {
                popup.current?.hidePopover();
                trigger.current?.focus({ preventScroll: true });
                onSelect();
              }}
              className={`flex h-9 w-full justify-start gap-2 px-2 ${destructive ? "text-danger" : "text-ink"}`}
            >
              <Icon className="size-4" aria-hidden="true" />
              {actionLabel}
            </Button>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
};

export function RowActionButton({
  label,
  icon: Icon,
  onSelect,
  primary = false,
}: Pick<RowAction, "label" | "icon" | "onSelect"> & { primary?: boolean }) {
  return (
    <Button
      type="button"
      variant="ghost"
      title={label}
      aria-label={label}
      onClick={onSelect}
      className={`size-9 p-0 focus-visible:ring-primary ${primary ? "text-primary hover:bg-primary-soft" : "text-muted hover:bg-surface-muted hover:text-ink"}`}
    >
      <Icon className="size-4" aria-hidden="true" />
    </Button>
  );
}

export function RowActions({ label, actions }: { label: string; actions: readonly RowAction[] }) {
  const menu = actions.filter((action) => !action.inline);
  return (
    <div className="flex items-center justify-end gap-1">
      {actions
        .filter((action) => action.inline)
        .map((action) => (
          <RowActionButton
            key={action.label}
            {...action}
            label={`${action.label} · ${label}`}
            primary={action.primary}
          />
        ))}
      {menu.length > 0 && <RowActionsMenu label={label} actions={menu} />}
    </div>
  );
}
