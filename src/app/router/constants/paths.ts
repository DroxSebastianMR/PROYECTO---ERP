export const PATHS = {
  AUTH: {
    LOGIN: "/login",
    FORGOT_PASSWORD: "/recuperar-contrasena",
    RESET_PASSWORD: "/cambiar-contrasena",
  },
  APP: {
    DASHBOARD: "/dashboard",
    PRODUCTS: "/products",
    NEW_PRODUCT: "/products/new",
    EDIT_PRODUCT: "/products/:productId/edit",
    LEGACY_PRODUCTS: "/productos",
    BARCODES: "/codigos-de-barras",
    INVENTORY: "/inventory",
    PURCHASES: "/purchases",
    SALES: "/sales",
    NEW_SALE: "/sales/new",
    CUSTOMERS: "/customers",
    NEW_CUSTOMER: "/customers/new",
    USERS: "/users",
    CASH: "/cash",
    REPORTS: "/reports",
    PROFILE: "/profile",
  },
} as const;

export const LEGACY_MODULE_PATHS = {
  "/inventario": PATHS.APP.INVENTORY,
  "/compras": PATHS.APP.PURCHASES,
  "/ventas": PATHS.APP.SALES,
  "/ventas/nueva": PATHS.APP.NEW_SALE,
  "/clientes": PATHS.APP.CUSTOMERS,
  "/clientes/nuevo": PATHS.APP.NEW_CUSTOMER,
  "/usuarios": PATHS.APP.USERS,
  "/caja": PATHS.APP.CASH,
  "/reportes": PATHS.APP.REPORTS,
  "/perfil": PATHS.APP.PROFILE,
} as const;
