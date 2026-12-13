import { useState } from "react";
import { Bell, CheckCheck, ChevronRight, Mail, Menu, Plus } from "lucide-react";
import { Link, matchPath, useLocation, useNavigate } from "react-router-dom";
import { PATHS } from "@/app/router/constants/paths";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useNotifications } from "@/features/notifications/hooks/use-notifications";

import { Button } from "@/components/ui/button";
import { InitialsAvatar } from "@/components/ui/initials-avatar";
import { SearchInput } from "@/components/ui/search-input";
import { canAccessPath } from "@/lib/access-control";
import { getProductNavigation } from "@/features/products/pages/product-navigation";
import { appNavigation } from "@/layouts/app/app-navigation";

const modules = [
  ...appNavigation.flatMap(({ label, items }) => items.map((item) => ({ ...item, group: label }))),
  { label: "Nueva venta", path: PATHS.APP.NEW_SALE, group: "Operaciones" },
  { label: "Perfil", path: PATHS.APP.PROFILE, group: "Cuenta" },
  { label: "Códigos de barras", path: PATHS.APP.BARCODES, group: "Catálogo y stock" },
];

interface AppHeaderProps {
  isMenuOpen: boolean;
  onMenuClick: () => void;
}

export const AppHeader = ({ isMenuOpen, onMenuClick }: AppHeaderProps) => {
  const { user } = useAuth();
  const { pathname, search: query } = useLocation();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const canStartSale = canAccessPath(user ?? undefined, PATHS.APP.NEW_SALE);
  const accessibleModules = modules.filter(({ path }) => canAccessPath(user ?? undefined, path));
  const currentModule =
    modules.find(({ path }) => path === pathname) ??
    modules.find(({ path }) => pathname.startsWith(path + "/"));
  const productBreadcrumb =
    pathname === PATHS.APP.NEW_PRODUCT
      ? "Nuevo producto"
      : matchPath(PATHS.APP.EDIT_PRODUCT, pathname)
        ? "Editar producto"
        : undefined;
  const productSection =
    pathname === PATHS.APP.PRODUCTS
      ? getProductNavigation(
          user ?? undefined,
          new URLSearchParams(query).get("section") ?? new URLSearchParams(query).get("seccion"),
        ).current
      : undefined;
  const breadcrumb = productBreadcrumb ?? productSection?.breadcrumb;
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-gradient-to-r from-white via-white to-primary-soft px-3 sm:px-5 lg:left-[var(--erp-sidebar-width)] lg:gap-4 lg:px-[var(--erp-page-gutter)]">
      <Button
        variant="ghost"
        type="button"
        onClick={onMenuClick}
        aria-label="Abrir menú de navegación"
        aria-controls="app-sidebar"
        aria-expanded={isMenuOpen}
        className="size-9 shrink-0 p-0 text-muted lg:hidden"
      >
        <Menu className="size-5" />
      </Button>
      {currentModule && (
        <nav aria-label="Ruta de navegación" className="min-w-0">
          <ol className="flex items-center gap-2 text-sm">
            <li className="hidden whitespace-nowrap text-muted xl:block">{currentModule.group}</li>
            <li aria-hidden="true" className="hidden xl:block">
              <ChevronRight className="size-3.5" />
            </li>
            <li aria-current={breadcrumb ? undefined : "page"} className="truncate font-semibold">
              {currentModule.label}
            </li>
            {breadcrumb && (
              <>
                <li aria-hidden="true" className="hidden lg:block">
                  <ChevronRight className="size-3.5" />
                </li>
                <li aria-current="page" className="hidden truncate font-semibold lg:block">
                  {breadcrumb}
                </li>
              </>
            )}
          </ol>
        </nav>
      )}
      {canStartSale && (
        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
          <Link
            to={PATHS.APP.NEW_SALE}
            aria-label="Nueva venta"
            title="Nueva venta"
            className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 text-sm font-medium text-primary transition-colors hover:bg-primary-soft focus-visible:outline-primary"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Venta</span>
          </Link>
          <span aria-hidden="true" className="hidden h-4 w-px bg-line sm:block" />
        </div>
      )}
      <form
        role="search"
        className={`relative hidden w-60 min-w-0 shrink sm:block ${canStartSale ? "" : "ml-auto"}`}
        onSubmit={(event) => {
          event.preventDefault();
          const target = accessibleModules.find(
            ({ label }) => label.toLocaleLowerCase("es") === search.trim().toLocaleLowerCase("es"),
          );
          if (!target) return;
          navigate(target.path);
          setSearch("");
          setOpen(false);
        }}
      >
        <SearchInput
          aria-label="Buscar un módulo del ERP"
          placeholder="Buscar en el ERP..."
          list="erp-modules"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="bg-surface-muted"
        />
        <datalist id="erp-modules">
          {accessibleModules.map(({ path, label }) => (
            <option key={path} value={label} />
          ))}
        </datalist>
      </form>
      <div
        className={`flex shrink-0 items-center gap-2 text-muted ${canStartSale ? "" : "ml-auto sm:ml-0"}`}
      >
        <Button
          variant="ghost"
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="relative size-9 p-0"
          aria-label="Ver notificaciones"
          aria-expanded={open}
          aria-controls={open ? "erp-notifications" : undefined}
        >
          <Bell className="size-4" />
          {unreadCount > 0 && (
            <span className="absolute right-0 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-red-700 px-1 text-[10px] font-semibold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
        {open && (
          <div
            id="erp-notifications"
            className="fixed left-3 right-3 top-14 z-50 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl sm:absolute sm:left-auto sm:right-8 sm:top-[54px] sm:w-[360px]"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div>
                <p className="font-semibold text-slate-900">Notificaciones</p>
                <p className="text-xs text-slate-500">
                  {unreadCount ? `${unreadCount} sin leer` : "Todo al día"}
                </p>
              </div>
              <button
                onClick={() => markAllRead()}
                disabled={!unreadCount}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary disabled:text-slate-400"
              >
                <CheckCheck className="h-4 w-4" />
                Marcar leídas
              </button>
            </div>
            <div className="max-h-[min(360px,calc(100vh-160px))] overflow-y-auto">
              {notifications.length ? (
                notifications.map((item) => (
                  <Link
                    key={item.id}
                    to={item.actionUrl ?? "#"}
                    onClick={() => {
                      markRead(item.id);
                      setOpen(false);
                    }}
                    className={`block border-b border-slate-100 px-4 py-3 transition hover:bg-primary-soft ${item.isRead ? "bg-white" : "bg-canvas"}`}
                  >
                    <div className="flex gap-3">
                      <span
                        className={`mt-1 h-2 w-2 shrink-0 rounded-full ${item.isRead ? "bg-slate-300" : "bg-primary"}`}
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{item.title}</p>
                        <p className="mt-0.5 text-xs leading-5 text-slate-500">{item.message}</p>
                      </div>
                    </div>
                  </Link>
                ))
              ) : (
                <p className="px-4 py-10 text-center text-sm text-slate-500">
                  No hay notificaciones.
                </p>
              )}
            </div>
          </div>
        )}
        <button
          type="button"
          disabled
          aria-label="Mensajes"
          className="hidden size-9 place-items-center opacity-50 md:grid"
        >
          <Mail className="h-[18px] w-[18px]" />
        </button>
        <span className="mx-2 hidden h-7 w-px bg-slate-200 sm:block" />
        <Link
          to={PATHS.APP.PROFILE}
          aria-label="Mi perfil"
          className="flex items-center gap-2.5 rounded-lg p-1 transition hover:bg-slate-100"
        >
          <InitialsAvatar name={user?.fullName} />
          <span className="hidden max-w-40 truncate text-[13px] font-semibold md:block">
            {user?.fullName ?? "Usuario"}
          </span>
        </Link>
      </div>
    </header>
  );
};
