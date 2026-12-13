import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import "./detail-sheet.css";
import { Button } from "@/components/ui/button";

export const DetailSheet = ({
  open,
  onClose,
  title,
  titleAside,
  dismissible = true,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  titleAside?: ReactNode;
  dismissible?: boolean;
  footer?: ReactNode;
  children: ReactNode;
}) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const panel = dialog.current;
    if (open && panel && !panel.open) panel.showModal();
    if (!open && panel?.open) panel.close();
  }, [open]);

  return createPortal(
    <dialog
      ref={dialog}
      onClose={onClose}
      onCancel={(event) => {
        if (!dismissible) event.preventDefault();
      }}
      aria-labelledby={titleId}
      className="detail-sheet overflow-hidden border-l border-line bg-surface-muted p-0 text-ink shadow-xl"
    >
      <div className="detail-sheet-content flex flex-col">
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line bg-surface px-6 py-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 id={titleId} className="font-heading text-lg font-semibold">
              {title}
            </h2>
            {titleAside}
          </div>
          <form method="dialog">
            <Button
              type="submit"
              disabled={!dismissible}
              variant="ghost"
              aria-label="Cerrar detalle"
              className="size-9 p-0"
            >
              <X className="size-4" />
            </Button>
          </form>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
        {footer && (
          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-4 py-3 sm:px-6">
            {footer}
          </footer>
        )}
      </div>
    </dialog>,
    document.body,
  );
};
