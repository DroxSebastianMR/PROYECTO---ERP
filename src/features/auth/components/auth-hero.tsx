import { Package, ReceiptText, WalletCards } from "lucide-react";
import { ClientyMark } from "@/components/ui/clienty-mark";

export const AuthHero = () => (
  <aside className="relative overflow-hidden bg-gradient-to-b from-sidebar-accent via-ink to-sidebar-surface text-white lg:col-span-5 lg:border-r lg:border-sidebar-border">
    <ClientyMark relief className="pointer-events-none absolute -bottom-20 -right-24 hidden size-[440px] text-sidebar-icon opacity-[.07] lg:block" />
    <div className="relative mx-auto flex h-full w-[90%] flex-col justify-between gap-10 py-5 lg:py-[clamp(1.5rem,5vh,3.5rem)]">
      <div className="flex items-center gap-2">
        <ClientyMark className="size-7 shrink-0 text-sidebar-icon" />
        <span className="font-heading text-lg font-semibold tracking-tight">Clienty <span className="font-primary text-sm font-medium text-sidebar-muted">S.A.C.</span></span>
      </div>
      <div className="hidden max-w-sm space-y-5 lg:block">
        <h2 className="text-balance font-heading text-2xl font-bold tracking-tight">Control operativo para ventas, caja e inventario.</h2>
        <ul className="space-y-3 border-t border-sidebar-border pt-5 text-sm text-sidebar-ink">
          <li className="flex items-center gap-3"><WalletCards className="size-[18px] shrink-0 text-sidebar-icon" aria-hidden="true" />Consulta de ventas y turnos de caja</li>
          <li className="flex items-center gap-3"><Package className="size-[18px] shrink-0 text-sidebar-icon" aria-hidden="true" />Catálogo unificado y control de stock</li>
          <li className="flex items-center gap-3"><ReceiptText className="size-[18px] shrink-0 text-sidebar-icon" aria-hidden="true" />Consulta de comprobantes y reportes</li>
        </ul>
      </div>
      <p className="hidden text-xs text-sidebar-ink lg:block">© {new Date().getFullYear()} Clienty S.A.C.</p>
    </div>
  </aside>
);
