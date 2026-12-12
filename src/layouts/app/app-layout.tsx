import { useEffect, useState, type CSSProperties } from "react";
import { Outlet } from "react-router-dom";
import { AppSidebar } from "@/layouts/app/components/app-sidebar";
import { AppHeader } from "@/layouts/app/components/app-header";

export const AppLayout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  useEffect(() => {
    if (!isSidebarOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsSidebarOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isSidebarOpen]);

  return (
    <div className="cloud-backdrop">
      <div
        className="cloud-shell text-ink lg:pl-[var(--cloud-sidebar-width)]"
        style={{ "--cloud-sidebar-width": isSidebarCollapsed ? "64px" : "256px" } as CSSProperties}
      >
        <AppSidebar
          isOpen={isSidebarOpen}
          isCollapsed={isSidebarCollapsed}
          onClose={() => setIsSidebarOpen(false)}
          onToggleCollapse={() => setIsSidebarCollapsed((value) => !value)}
        />
        {isSidebarOpen && (
          <button
            type="button"
            aria-label="Cerrar menú de navegación"
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-[1px] lg:hidden"
          />
        )}
        <AppHeader isMenuOpen={isSidebarOpen} onMenuClick={() => setIsSidebarOpen((value) => !value)} />
        <main className="min-w-0 pt-14">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
