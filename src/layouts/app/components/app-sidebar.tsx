import { Cog, LogOut, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { PATHS } from "@/app/router/constants/paths";
import { InitialsAvatar } from "@/components/ui/initials-avatar";
import { ROLE_LABELS } from "@/features/users/types/user.types";
import { ClientyMark } from "@/components/ui/clienty-mark";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { canAccessPath } from "@/lib/access-control";
import { cn } from "@/lib/utils";
import { appNavigation } from "@/layouts/app/app-navigation";

const navigationItem =
  "flex min-h-9 items-center gap-3 rounded-md px-3 text-sm font-medium text-sidebar-ink hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sidebar-icon";

interface AppSidebarProps {
  isOpen: boolean;
  isCollapsed: boolean;
  onClose: () => void;
  onToggleCollapse: () => void;
}

export const AppSidebar = ({ isOpen, isCollapsed, onClose, onToggleCollapse }: AppSidebarProps) => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const collapseLabel = isCollapsed ? "Expandir barra lateral" : "Contraer barra lateral";
  const CollapseIcon = isCollapsed ? PanelLeftOpen : PanelLeftClose;
  const labelClass = isCollapsed ? "lg:sr-only" : undefined;
  const itemClass = cn(navigationItem, isCollapsed && "lg:justify-center lg:px-0");

  return (
    <aside
      id="app-sidebar"
      className={cn(
        "fixed inset-y-0 left-0 z-50 flex w-64 max-w-[85vw] -translate-x-full flex-col border-r border-sidebar-border bg-gradient-to-b from-sidebar-accent via-ink to-sidebar-surface text-white transition-transform motion-reduce:transition-none lg:visible lg:w-[var(--erp-sidebar-width)] lg:max-w-none lg:translate-x-0",
        isOpen ? "visible translate-x-0 shadow-2xl lg:shadow-none" : "invisible",
      )}
    >
      <div
        className={cn(
          "flex h-14 shrink-0 items-center gap-2 border-b border-white/10 bg-sidebar-surface px-4",
          isCollapsed && "lg:justify-center lg:px-0",
        )}
      >
        <div className={cn("flex min-w-0 flex-1 items-center gap-2", isCollapsed && "lg:hidden")}>
          <ClientyMark className="size-6 shrink-0 text-sidebar-icon" />
          <span className="erp-shell-title truncate text-[15px] font-bold">
            Clienty <span className="ml-1 text-xs font-semibold text-sidebar-ink">Nortiva</span>
          </span>
        </div>
        <Button
          variant="ghost"
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapseLabel}
          title={collapseLabel}
          className="hidden size-8 p-0 text-sidebar-ink hover:bg-white/10 hover:text-white lg:inline-flex"
        >
          <CollapseIcon className="size-4" />
        </Button>
        <Button
          variant="ghost"
          type="button"
          onClick={onClose}
          aria-label="Cerrar menú"
          className="size-8 p-0 text-sidebar-ink hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="size-4" />
        </Button>
      </div>
      <nav aria-label="Navegación principal" className="flex-1 overflow-y-auto px-3 py-2">
        {appNavigation.map(({ label, items }) => {
          const allowed = items.filter(({ path }) => canAccessPath(user ?? undefined, path));
          const isAdministration = label === "Administración";
          if (!allowed.length && !isAdministration) return null;

          return (
            <section
              key={label}
              aria-label={label}
              className="border-b border-white/10 py-3 last:border-0"
            >
              <p
                className={cn(
                  "mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-muted",
                  labelClass,
                )}
              >
                {label}
              </p>
              <ul className="space-y-0.5">
                {allowed.map(({ label: itemLabel, icon: Icon, path }) => (
                  <li key={path}>
                    <NavLink
                      to={path}
                      onClick={onClose}
                      title={isCollapsed ? itemLabel : undefined}
                      className={({ isActive }) =>
                        cn(
                          itemClass,
                          isActive && "bg-gradient-to-r from-primary to-sidebar-accent text-white",
                        )
                      }
                    >
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      <span className={labelClass}>{itemLabel}</span>
                    </NavLink>
                  </li>
                ))}
                {isAdministration && (
                  <li
                    className={cn(itemClass, "opacity-60 hover:bg-transparent")}
                    aria-disabled="true"
                    title="Configuración"
                  >
                    <Cog className="size-4 shrink-0" aria-hidden="true" />
                    <span className={labelClass}>Configuración</span>
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </nav>
      <div
        className={cn(
          "flex shrink-0 items-center gap-2 border-t border-sidebar-border bg-sidebar-surface px-4 py-3",
          isCollapsed && "lg:flex-col lg:px-2",
        )}
      >
        <Link
          to={PATHS.APP.PROFILE}
          onClick={onClose}
          aria-label="Mi perfil"
          className="flex min-w-0 items-center gap-2 rounded-md focus-visible:outline-sidebar-icon"
        >
          <InitialsAvatar name={user?.fullName} inverse />
          <span className={cn("min-w-0", labelClass)}>
            <span className="block truncate text-sm font-semibold leading-4">
              {user?.fullName ?? "Usuario"}
            </span>
            <span className="block truncate text-xs text-sidebar-ink">
              {user ? ROLE_LABELS[user.role] : ""}
            </span>
          </span>
        </Link>
        <Button
          type="button"
          variant="ghost"
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
          onClick={() => {
            onClose();
            void logout();
            navigate(PATHS.AUTH.LOGIN, { replace: true });
          }}
          className={cn(
            "ml-auto size-8 shrink-0 p-0 text-sidebar-ink hover:bg-white/10 hover:text-white",
            isCollapsed && "lg:ml-0",
          )}
        >
          <LogOut className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </aside>
  );
};
