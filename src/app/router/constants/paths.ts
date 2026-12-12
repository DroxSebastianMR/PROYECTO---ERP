export const PATHS = {
  AUTH: {
    LOGIN: "/login",
    FORGOT_PASSWORD: "/recuperar-contrasena",
    RESET_PASSWORD: "/cambiar-contrasena",
  },
  APP: {
    DASHBOARD: "/dashboard",
    PRODUCTS: "/productos",
    BARCODES: "/codigos-de-barras",
    INVENTORY: "/inventario",
    PURCHASES: "/compras",
    SALES: "/ventas",
    NEW_SALE: "/ventas/nueva",
    CUSTOMERS: "/clientes",
    NEW_CUSTOMER: "/clientes/nuevo",
    USERS: "/usuarios",
    CASH: "/caja",
    REPORTS: "/reportes",
    PROFILE: "/perfil",
  },
} as const;
