import { useEffect, useId, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "4xl";
  page?: boolean;
  headerClassName?: string;
  titleClassName?: string;
  descriptionClassName?: string;
  headerIcon?: ReactNode;
  headerAside?: ReactNode;
  titleBadge?: ReactNode;
  footer?: ReactNode;
}

export const Dialog = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  maxWidth = "lg",
  page = false,
  headerClassName,
  titleClassName,
  descriptionClassName,
  headerIcon,
  headerAside,
  titleBadge,
  footer,
}: DialogProps) => {
  const titleId = useId();
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    if (!isOpen || page) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, page]);

  if (!isOpen) return null;

  const maxWidthClasses = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
    "4xl": "max-w-4xl",
  };

  return (
    <div
      className={cn(
        page ? "min-h-full" : "fixed inset-0 z-50 flex items-center justify-center p-4",
      )}
    >
      {/* Backdrop */}
      {!page && (
        <div
          className={cn(
            "animate-in fade-in-0 fixed inset-0 transition-opacity duration-200 motion-reduce:animate-none",
            footer
              ? "bg-[color-mix(in_srgb,var(--color-ink)_45%,transparent)] backdrop-blur-[2px]"
              : "bg-slate-900/40 backdrop-blur-sm",
          )}
          onClick={onClose}
        />
      )}
      <div
        role={page ? undefined : "dialog"}
        aria-modal={page ? undefined : true}
        aria-labelledby={titleId}
        className={cn(
          page
            ? "animate-in fade-in-0 relative mx-auto w-full max-w-[1180px] duration-200"
            : "animate-in zoom-in-95 relative z-50 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl duration-200",
          !page && maxWidthClasses[maxWidth],
          footer &&
            "flex max-h-[calc(100dvh-2rem)] max-w-[880px] flex-col border-line bg-surface motion-reduce:animate-none",
        )}
      >
        <div
          className={cn(
            "flex items-center justify-between",
            page ? "px-1 pb-6 pt-1" : "border-b border-slate-100 px-6 py-4",
            footer && "shrink-0 border-line bg-surface px-5 py-4 sm:px-6",
            headerClassName,
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            {headerIcon}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  id={titleId}
                  className={cn(
                    "text-lg font-semibold tracking-tight text-ink",
                    footer && "font-heading",
                    titleClassName,
                  )}
                >
                  {title}
                </h3>
                {titleBadge}
              </div>
              {description && (
                <p
                  className={cn(
                    "mt-0.5 text-xs text-slate-500",
                    footer && "mt-1 text-[13px] leading-[18px] text-muted",
                    descriptionClassName,
                  )}
                >
                  {description}
                </p>
              )}
            </div>
          </div>
          {headerAside}
          <button
            type="button"
            aria-label="Cerrar modal"
            onClick={onClose}
            className={cn(
              "grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600",
              footer && "text-muted hover:bg-surface-muted hover:text-ink",
              headerClassName && "text-white/75 hover:bg-white/10 hover:text-white",
            )}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div
          className={cn(
            page
              ? "pb-12"
              : footer
                ? "min-h-0 overflow-y-auto overscroll-contain p-5 [scrollbar-color:var(--color-line)_transparent] [scrollbar-width:thin] sm:p-6"
                : "max-h-[80vh] overflow-y-auto p-6",
          )}
        >
          {children}
        </div>
        {footer && (
          <div className="shrink-0 border-t border-line bg-surface-muted px-5 py-4 sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
