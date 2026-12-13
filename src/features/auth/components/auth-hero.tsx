import { ClientyMark } from "@/components/ui/clienty-mark";

export const AuthHero = () => (
  <aside className="relative overflow-hidden bg-gradient-to-b from-sidebar-accent via-ink to-sidebar-surface text-white lg:col-span-5 lg:border-r lg:border-sidebar-border">
    <ClientyMark relief className="pointer-events-none absolute -bottom-20 -right-24 hidden size-[440px] text-sidebar-icon opacity-[.07] lg:block" />
    <div className="relative mx-auto flex h-full w-[90%] flex-col justify-between gap-10 py-5 lg:py-[clamp(1.5rem,5vh,3.5rem)]">
      <div className="flex items-center gap-2">
        <ClientyMark className="size-7 shrink-0 text-sidebar-icon" />
        <span className="font-heading text-lg font-semibold tracking-tight">Clienty <span className="font-primary text-sm font-medium text-sidebar-muted">S.A.C.</span></span>
      </div>
      <h2 className="hidden max-w-sm text-balance font-heading text-2xl font-bold tracking-tight lg:block">
        Control operativo para ventas, caja e inventario.
      </h2>
      <p className="hidden text-xs text-sidebar-ink lg:block">© {new Date().getFullYear()} Clienty S.A.C.</p>
    </div>
  </aside>
);
