import { Panel } from "@/components/ui/panel";

export const AppLoadingSkeleton = () => (
  <main className="grid min-h-dvh place-items-center bg-canvas p-4">
    <Panel className="w-full max-w-xs p-5">
      <p role="status" className="text-sm font-medium text-ink">
        Restaurando sesión…
      </p>
      <div
        aria-hidden="true"
        className="mt-3 h-2 w-full rounded-full bg-surface-muted motion-safe:animate-pulse"
      />
    </Panel>
  </main>
);
