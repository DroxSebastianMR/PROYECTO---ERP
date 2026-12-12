import { useId, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SessionInactivityPrompt({ onContinue, onLogout }: {
  onContinue: () => void;
  onLogout: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const description = useId();

  useLayoutEffect(() => {
    const panel = dialog.current;
    if (panel && !panel.open) panel.showModal();
  }, []);

  return createPortal(
    <dialog ref={dialog} aria-labelledby={title} aria-describedby={description} onCancel={(event) => event.preventDefault()}
      className="fixed inset-0 m-auto h-fit w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-xl border border-line bg-surface p-0 font-primary text-ink shadow-2xl backdrop:bg-slate-950/[.55]">
      <header className="flex items-center gap-2.5 border-b border-line bg-canvas px-6 py-4">
        <Clock3 className="size-5 text-primary" aria-hidden="true" />
        <h2 id={title} className="font-heading text-base font-semibold">¿Sigues ahí?</h2>
      </header>
      <p id={description} className="px-6 py-4 text-sm leading-5 text-muted">
        Detectamos un período de inactividad en el sistema. Confirma si deseas continuar trabajando o cerrar tu sesión.
      </p>
      <footer className="flex flex-wrap justify-end gap-2 border-t border-line bg-canvas px-6 py-4">
        <Button type="button" variant="outline" className="h-9 border-line" onClick={onLogout}>Cerrar sesión</Button>
        <Button autoFocus type="button" className="h-9 bg-primary hover:bg-primary-deep" onClick={onContinue}>Continuar trabajando</Button>
      </footer>
    </dialog>,
    document.body,
  );
}
