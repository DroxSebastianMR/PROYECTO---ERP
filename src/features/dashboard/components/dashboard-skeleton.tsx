import { Panel } from "@/components/ui/panel";

const Block = ({ className }: { className: string }) => (
  <div className={`rounded-lg bg-surface-muted motion-safe:animate-pulse ${className}`} />
);

export const DashboardSkeleton = () => (
  <div className="p-4 sm:p-[var(--cloud-page-gutter)]" aria-busy="true">
    <header>
      <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
      <p role="status" className="mt-1 text-sm text-muted">
        Cargando datos del Dashboard…
      </p>
    </header>
    <div aria-hidden="true">
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <Panel key={index} className="p-4">
            <Block className="h-4 w-28 max-w-full" />
            <Block className="mt-3 h-7 w-20" />
          </Panel>
        ))}
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)] xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        {[0, 1].map((index) => (
          <Panel key={index} className="p-4">
            <Block className="h-5 w-36" />
            <Block className="mt-5 h-56 w-full" />
          </Panel>
        ))}
      </div>
    </div>
  </div>
);
