import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  Barcode,
  Eye,
  GripVertical,
  Minus,
  Plus,
  Package,
  ChevronDown,
  ShoppingCart,
  Printer,
  Trash2,
  UserRoundPlus,
  WalletCards,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SearchInput } from "@/components/ui/search-input";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { SaleProcessingOverlay } from "@/features/sales/components/sale-processing-overlay";
import { CashChangeSummary, CashTenderInput } from "@/features/sales/components/cash-tender-input";
import { SaleTicket } from "@/features/sales/components/sale-ticket";
import { cashDrawerService } from "@/features/sales/services/cash-drawer.service";
import { printSaleTicket } from "@/features/sales/services/sale-ticket-print.service";
import { CustomerFormModal } from "@/features/customers/components/customer-form-modal";
import { ProductDetailModal } from "@/features/products/components/product-detail-modal";
import type { Product } from "@/features/products/types/product.types";
import type { CreateCustomerInput, DocumentType } from "@/features/customers/types/customer.types";
import type {
  CreateSaleInput,
  CustomerOption,
  SaleDocumentType,
  SalePaymentMethod,
  WarehouseOption,
  SaleReceipt,
} from "@/features/sales/types/sale.types";

const cartWidth = { min: 384, max: 480, step: 16 } as const;
const clampCartWidth = (width: number) =>
  Math.min(cartWidth.max, Math.max(cartWidth.min, Math.round(width)));

type CartLine = { product: Product; quantity: number };
const unitPriceFor = ({ product, quantity }: CartLine) =>
  quantity >= (product.wholesaleMinQuantity ?? 10) && product.wholesalePrice
    ? product.wholesalePrice
    : product.salePrice;
type PaymentSplit = {
  method: Exclude<SalePaymentMethod, "CREDIT">;
  amount: string;
  received?: string;
};
interface NewSaleFormProps {
  onCancel: () => void;
  catalogState?: "loading" | "ready" | "error";
  onSubmit: (data: CreateSaleInput) => Promise<SaleReceipt>;
  onComplete: () => void;
  onCreateCustomer: (data: CreateCustomerInput) => Promise<CustomerOption>;
  onLookupCustomerDocument: (
    type: DocumentType,
    document: string,
  ) => Promise<{
    found: boolean;
    data?: Record<string, string | undefined>;
    message?: string;
  }>;
  isSubmitting: boolean;
  isCreatingCustomer: boolean;
  products: Product[];
  customers: CustomerOption[];
  warehouses: WarehouseOption[];
}
const money = (value: number) =>
  new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(value);

const CustomerPicker = ({
  customers,
  value,
  onChange,
}: {
  customers: CustomerOption[];
  value: string;
  onChange: (customerId: string) => void;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = customers.find((customer) => customer.id === value);
  const visibleCustomers = customers.filter((customer) => {
    const term = search.trim().toLowerCase();
    return (
      !term ||
      customer.name.toLowerCase().includes(term) ||
      customer.document?.toLowerCase().includes(term)
    );
  });

  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label="Seleccionar cliente"
        aria-expanded={isOpen}
        onKeyDown={(event) => {
          if (event.key === "Escape") setIsOpen(false);
        }}
        className="flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 text-left text-sm text-ink outline-none hover:border-primary focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span className="truncate">
          {selected
            ? `${selected.name}${selected.document ? ` · ${selected.document}` : ""}`
            : "Cliente genérico (público general)"}
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted" aria-hidden="true" />
      </button>
      {isOpen && (
        <div className="absolute left-0 top-[calc(100%+6px)] z-30 w-full overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10">
          <Input
            autoFocus
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por nombre, DNI o RUC"
            className="mb-1.5 h-9 text-xs"
          />
          <div className="max-h-52 overflow-y-auto">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setIsOpen(false);
                setSearch("");
              }}
              className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-blue-50"
            >
              Cliente genérico (público general)
            </button>
            {visibleCustomers.map((customer) => (
              <button
                key={customer.id}
                type="button"
                onClick={() => {
                  onChange(customer.id);
                  setIsOpen(false);
                  setSearch("");
                }}
                className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-blue-50"
              >
                <span className="block truncate font-medium">{customer.name}</span>
                {customer.document && (
                  <span className="block text-xs text-slate-500">{customer.document}</span>
                )}
              </button>
            ))}
            {!visibleCustomers.length && (
              <p className="px-3 py-4 text-center text-xs text-slate-500">
                No se encontraron clientes.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const paymentLabels: Record<Exclude<SalePaymentMethod, "CREDIT">, string> = {
  CASH: "Efectivo · físico",
  YAPE_PLIN: "Yape / Plin · digital",
  BANK_TRANSFER: "Transferencia · digital",
  CARD: "Tarjeta · digital",
};
const PaymentPicker = ({
  method,
  isSplit,
  splitCount,
  onSelect,
  onConfigure,
}: {
  method: SalePaymentMethod;
  isSplit: boolean;
  splitCount: number;
  onSelect: (method: Exclude<SalePaymentMethod, "CREDIT">) => void;
  onConfigure: () => void;
}) => {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-muted">
        Forma de cobro
      </span>
      <div className="relative">
        <Select
          value={isSplit ? "SPLIT" : method}
          onChange={(event) => {
            const option = event.target.value;
            if (option === "CONFIGURE") onConfigure();
            else onSelect(option as Exclude<SalePaymentMethod, "CREDIT">);
          }}
          className="h-9 truncate border-line pr-7"
        >
          {Object.entries(paymentLabels).map(([option, label]) => (
            <option key={option} value={option}>
              {label}
            </option>
          ))}
          {method === "CREDIT" && (
            <option value="CREDIT" disabled>
              Crédito
            </option>
          )}
          {isSplit && (
            <option value="SPLIT" disabled>
              Pago combinado · {splitCount} medios
            </option>
          )}
          <option value="CONFIGURE">Combinar medios de pago</option>
        </Select>
        <ChevronDown
          className="pointer-events-none absolute right-2 top-2.5 size-4 text-muted"
          aria-hidden="true"
        />
      </div>
    </label>
  );
};

export const NewSaleForm = ({
  onCancel,
  onSubmit,
  catalogState = "ready",
  onComplete,
  onCreateCustomer,
  onLookupCustomerDocument,
  isSubmitting,
  isCreatingCustomer,
  products,
  customers,
  warehouses,
}: NewSaleFormProps) => {
  const toast = useToast();
  const scannerRef = useRef<HTMLInputElement>(null);
  const [cartWidthPx, setCartWidthPx] = useState<number>(cartWidth.min);
  const cartResize = useRef({ startX: 0, width: 0, scale: 1 });
  const idempotencyKeyRef = useRef<string | null>(null);
  const scanBufferRef = useRef({ value: "", lastKeyAt: 0 });
  const [query, setQuery] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<SalePaymentMethod>("CASH");
  const [isSplitPayment, setIsSplitPayment] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentSplits, setPaymentSplits] = useState<PaymentSplit[]>([
    { method: "CASH", amount: "" },
  ]);
  const [cashReceived, setCashReceived] = useState("");
  const documentType: SaleDocumentType = "RECEIPT";
  const [cart, setCart] = useState<CartLine[]>([]);
  const [quantityDrafts, setQuantityDrafts] = useState<Record<string, string>>({});
  const [customerOpen, setCustomerOpen] = useState(false);
  const [completedSale, setCompletedSale] = useState<SaleReceipt | null>(null);
  const [cashDrawerUnavailable, setCashDrawerUnavailable] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isPrintingTicket, setIsPrintingTicket] = useState(false);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const activeWarehouseId = warehouses[0]?.id || "";
  const warehouseName = warehouses.find((warehouse) => warehouse.id === activeWarehouseId)?.name;
  const available = useCallback(
    (product: Product) => {
      if (!activeWarehouseId) return 0;
      const warehouseStock = product.stocks?.find((stock) =>
        stock.warehouseId ? stock.warehouseId === activeWarehouseId : stock.warehouseName === warehouseName,
      );
      // Nunca usar el stock total como sustituto cuando el producto sí tiene existencias
      // registradas, pero no en el almacén activo.
      return warehouseStock
        ? Math.max(0, warehouseStock.quantity)
        : product.stocks
          ? 0
          : product.totalStock;
    },
    [activeWarehouseId, warehouseName],
  );
  const visibleProducts = useMemo(() => {
    const term = query.trim().toLowerCase();
    return products
      .filter(
        (product) =>
          product.isActive &&
          (!term ||
            [product.sku, product.barcode, product.name, product.brand, product.category].some(
              (value) => value?.toLowerCase().includes(term),
            )),
      )
      .sort((first, second) => available(second) - available(first))
      .slice(0, 6);
  }, [products, query, available]);
  const addProduct = useCallback(
    (product: Product) => {
      const stock = available(product);
      if (stock <= 0) return;
      setCart((current) => {
        const currentLine = current.find((line) => line.product.id === product.id);
        return currentLine
          ? current.map((line) =>
              line.product.id === product.id
                ? { ...line, quantity: Math.min(line.quantity + 1, stock) }
                : line,
            )
          : [...current, { product, quantity: 1 }];
      });
      setQuery("");
      scannerRef.current?.focus();
    },
    [available],
  );
  const handleScanner = useCallback(
    (rawCode: string) => {
      const code = rawCode.trim().toLowerCase();
      const product = products.find(
        (entry) =>
          entry.isActive &&
          [entry.barcode, entry.sku].some((value) => value?.toLowerCase() === code),
      );
      if (product) addProduct(product);
      else if (code) toast.warning("No se encontró un producto activo con ese código.");
    },
    [addProduct, products, toast],
  );
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey || event.target === scannerRef.current)
        return;
      const target = event.target as HTMLElement | null;
      if (target?.tagName === "TEXTAREA" || target?.isContentEditable) return;
      const now = Date.now();
      if (event.key === "Enter") {
        const scanned = scanBufferRef.current.value;
        const isScannerRead = scanned.length >= 3 && now - scanBufferRef.current.lastKeyAt < 180;
        scanBufferRef.current = { value: "", lastKeyAt: 0 };
        if (isScannerRead) {
          event.preventDefault();
          handleScanner(scanned);
        }
        return;
      }
      if (event.key.length === 1) {
        const previous = scanBufferRef.current;
        scanBufferRef.current = {
          value: now - previous.lastKeyAt > 180 ? event.key : `${previous.value}${event.key}`,
          lastKeyAt: now,
        };
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [handleScanner]);
  const setQuantity = (product: Product, quantity: number) =>
    setCart((current) =>
      current.map((line) =>
        line.product.id === product.id
          ? { ...line, quantity: Math.max(1, Math.min(quantity || 1, available(product))) }
          : line,
      ),
    );
  const commitQuantityDraft = (product: Product) => {
    const draft = quantityDrafts[product.id];
    if (draft === undefined) return;
    setQuantity(product, Number.parseInt(draft, 10) || 1);
    setQuantityDrafts((current) => {
      const remaining = { ...current };
      delete remaining[product.id];
      return remaining;
    });
  };
  const total = cart.reduce((sum, line) => sum + line.quantity * unitPriceFor(line), 0);
  const splitTotal = paymentSplits.reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
  const selectedCustomer = customers.find((customer) => customer.id === customerId);
  const isCashPayment = !isSplitPayment && paymentMethod === "CASH";
  const requiresCustomerDni = total >= 700;
  const requiresBankTransfer = total > 2000;

  if (requiresBankTransfer && (paymentMethod !== "BANK_TRANSFER" || isSplitPayment)) {
    setPaymentMethod("BANK_TRANSFER");
    setIsSplitPayment(false);
  }
  const saveCustomer = async (input: CreateCustomerInput) => {
    const customer = await onCreateCustomer(input);
    setCustomerId(customer.id);
    setCustomerOpen(false);
  };
  const requestSaleConfirmation = (event: FormEvent) => {
    event.preventDefault();
    if (!activeWarehouseId || !cart.length) {
      toast.warning("Agrega productos disponibles para procesar la venta.");
      return;
    }
    if (paymentMethod === "CREDIT" && !customerId) {
      toast.warning("Selecciona un cliente para registrar una venta a crédito.");
      return;
    }
    if (requiresCustomerDni && !/^\d{8}$/.test(selectedCustomer?.document?.trim() ?? "")) {
      toast.warning("Las ventas desde S/ 700.00 requieren seleccionar un cliente con DNI válido.");
      return;
    }
    if (requiresBankTransfer && paymentMethod !== "BANK_TRANSFER") {
      toast.warning("Las ventas mayores a S/ 2,000.00 deben cobrarse por transferencia bancaria.");
      return;
    }
    if (isSplitPayment && Math.abs(splitTotal - total) > 0.009) {
      toast.warning("La suma de los pagos combinados debe coincidir con el total de la venta.");
      return;
    }
    setIsConfirmOpen(true);
  };
  const completeSale = (sale: SaleReceipt) => {
    setCashDrawerUnavailable(false);
    setCashReceived("");
    setCart([]);
    setQuantityDrafts({});
    setCompletedSale(sale);
    setIsConfirmOpen(false);
    idempotencyKeyRef.current = null;

    // The hardware request is deliberately detached from the transactional sale.
    // A disconnected printer must never delay or invalidate a confirmed sale.
    void cashDrawerService.openForCashSale(sale).then((result) => {
      setCashDrawerUnavailable(result.status === "unavailable");
    });
  };
  const processSale = async () => {
    if (isSubmitting) return;
    const cashSplits = isSplitPayment
      ? paymentSplits.filter(({ method }) => method === "CASH")
      : [];
    const received = cashSplits.some(({ received }) => received?.trim())
      ? cashSplits.reduce(
          (sum, payment) => sum + Number(payment.received?.trim() || payment.amount),
          0,
        )
      : isCashPayment && cashReceived.trim()
        ? Number(cashReceived)
        : undefined;
    const cashDue = isSplitPayment
      ? cashSplits.reduce((sum, payment) => sum + Number(payment.amount), 0)
      : total;
    if (received !== undefined && (!Number.isFinite(received) || received + 0.009 < cashDue)) {
      toast.warning("El efectivo recibido debe cubrir el importe cobrado en efectivo.");
      return;
    }
    const saleInput: CreateSaleInput = {
      cashReceived: received,
      customerId: customerId || undefined,
      warehouseId: activeWarehouseId,
      paymentMethod,
      payments: isSplitPayment
        ? paymentSplits.map((payment) => ({
            method: payment.method,
            amount: Number(payment.amount) || 0,
          }))
        : undefined,
      documentType,
      idempotencyKey: idempotencyKeyRef.current ?? crypto.randomUUID(),
      items: cart.map((line) => ({
        productId: line.product.id,
        quantity: line.quantity,
        unitPrice: unitPriceFor(line),
      })),
    };
    idempotencyKeyRef.current = saleInput.idempotencyKey;
    try {
      const sale = await onSubmit(saleInput);
      completeSale(sale);
    } catch (error) {
      try {
        // If the response was interrupted after commit, retrying the same key returns
        // the already confirmed sale instead of creating a duplicate.
        await new Promise((resolve) => window.setTimeout(resolve, 900));
        const sale = await onSubmit(saleInput);
        completeSale(sale);
      } catch {
        toast.error(error instanceof Error ? error.message : "No se pudo procesar la venta.");
      }
    }
  };

  return (
    <>
      <SaleProcessingOverlay isOpen={isSubmitting} />
      <form
        onSubmit={requestSaleConfirmation}
        className="grid items-start lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[minmax(0,1fr)_var(--pos-cart-width)]"
        style={{ "--pos-cart-width": `${cartWidthPx}px` } as CSSProperties}
      >
        <div className="min-w-0 space-y-4 p-4 sm:p-[var(--erp-page-gutter)]">
          <h1 className="text-2xl font-bold tracking-tight">Nueva venta</h1>
          <Panel className="space-y-2 p-4">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <h2 className="font-heading text-base font-semibold">Entrada de productos</h2>
              <span className="text-xs text-muted">Enter para agregar</span>
            </div>
            <SearchInput
              ref={scannerRef}
              icon={Barcode}
              aria-label="Código de barras o SKU"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleScanner(query);
                }
              }}
              placeholder="Pistolear o escribir código de barras / SKU..."
              className="h-10 bg-canvas"
            />
          </Panel>
          <section aria-labelledby="pos-products-title" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="pos-products-title" className="font-heading text-lg font-semibold">
                {query.trim() ? "Resultados de búsqueda" : "Productos destacados"}
              </h2>
              <Badge variant="outline" className="border-line bg-surface text-muted">
                {visibleProducts.filter((product) => available(product) > 0).length} disponibles
              </Badge>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {visibleProducts.map((product) => {
                const stock = available(product);
                return (
                  <Panel key={product.id} className="flex flex-col gap-3 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="rounded-md border border-line bg-surface-muted px-2 py-1 font-numeric">
                        {product.sku}
                      </span>
                      <span className={stock <= 0 ? "text-danger" : "text-muted"}>
                        {stock <= 0 ? "Sin stock" : `Stock: ${stock} · ${product.unit}`}
                      </span>
                    </div>
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="grid h-[52px] w-10 shrink-0 place-items-center text-muted">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt=""
                            width={40}
                            height={52}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <Package className="size-5" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="break-words font-heading text-base font-semibold leading-tight">
                          {product.name}
                        </h3>
                        <p className="mt-0.5 text-sm text-muted">
                          {product.presentation || product.unit}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2">
                      <strong className="text-lg font-semibold tabular-nums text-primary">
                        {money(product.salePrice)}
                      </strong>
                      <div className="flex gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setDetailProduct(product)}
                          className="size-8 border-line p-0"
                          aria-label={`Ver detalle de ${product.name}`}
                        >
                          <Eye className="size-4" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          disabled={stock <= 0}
                          onClick={() => addProduct(product)}
                          className="size-8 bg-primary-soft p-0 text-primary hover:bg-surface-muted"
                          aria-label={`Agregar ${product.name}`}
                        >
                          <Plus className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  </Panel>
                );
              })}
            </div>
            {!visibleProducts.length && (
              <Panel className="p-5 text-center text-sm text-muted">
                {catalogState === "loading"
                  ? "Cargando catálogo y existencias…"
                  : catalogState === "error"
                    ? "No se pudo cargar el catálogo o las existencias."
                    : "No se encontraron productos."}
              </Panel>
            )}
          </section>
        </div>

        <aside
          id="pos-cart"
          aria-labelledby="pos-cart-title"
          className="border-t border-line bg-surface lg:sticky lg:top-14 lg:flex lg:h-[calc(100dvh/var(--erp-scale)_-_3.5rem)] lg:min-h-[30rem] lg:flex-col lg:border-l lg:border-t-0"
        >
          <div
            role="separator"
            tabIndex={0}
            aria-label="Ajustar ancho del carrito"
            aria-controls="pos-cart"
            aria-orientation="vertical"
            aria-valuemin={cartWidth.min}
            aria-valuemax={cartWidth.max}
            aria-valuenow={cartWidthPx}
            title="Arrastra para ajustar el ancho del carrito"
            className="group absolute inset-y-0 -left-2 z-40 hidden w-4 cursor-col-resize touch-none select-none items-center justify-center focus-visible:outline-primary xl:flex"
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              const handle = event.currentTarget;
              cartResize.current = {
                startX: event.clientX,
                width: cartWidthPx,
                scale: handle.getBoundingClientRect().width / handle.offsetWidth,
              };
              handle.focus({ preventScroll: true });
              handle.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
              const { startX, width, scale } = cartResize.current;
              setCartWidthPx(clampCartWidth(width + (startX - event.clientX) / scale));
            }}
            onKeyDown={(event) => {
              switch (event.key) {
                case "ArrowLeft":
                  setCartWidthPx((width) => clampCartWidth(width + cartWidth.step));
                  break;
                case "ArrowRight":
                  setCartWidthPx((width) => clampCartWidth(width - cartWidth.step));
                  break;
                case "Home":
                  setCartWidthPx(cartWidth.min);
                  break;
                case "End":
                  setCartWidthPx(cartWidth.max);
                  break;
                default:
                  return;
              }
              event.preventDefault();
            }}
          >
            <GripVertical
              className="size-3.5 rounded bg-canvas text-muted group-hover:text-primary group-focus-visible:text-primary"
              aria-hidden="true"
            />
          </div>
          <PanelHeader className="shrink-0 justify-between bg-canvas">
            <h2
              id="pos-cart-title"
              className="flex items-center gap-2 font-heading text-base font-semibold"
            >
              <ShoppingCart className="size-5 text-primary" aria-hidden="true" />
              Carrito de venta
            </h2>
            <Badge className="bg-primary text-white hover:bg-primary">
              {cart.reduce((count, line) => count + line.quantity, 0)} ítems
            </Badge>
          </PanelHeader>
          <div className="shrink-0 space-y-3 border-b border-line p-4">
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">Cliente</p>
              <div className="flex gap-2">
                <CustomerPicker customers={customers} value={customerId} onChange={setCustomerId} />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCustomerOpen(true)}
                  className="size-9 shrink-0 border-line p-0"
                  aria-label="Registrar cliente"
                >
                  <UserRoundPlus className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
            <div className={isCashPayment ? "grid grid-cols-2 gap-2" : undefined}>
              <PaymentPicker
                method={paymentMethod}
                isSplit={isSplitPayment}
                splitCount={paymentSplits.length}
                onSelect={(method) => {
                  if (requiresBankTransfer && method !== "BANK_TRANSFER") {
                    toast.warning("Esta venta debe cobrarse por transferencia bancaria.");
                    return;
                  }
                  setPaymentMethod(method);
                  setIsSplitPayment(false);
                  setCashReceived("");
                }}
                onConfigure={() => {
                  if (requiresBankTransfer) {
                    toast.warning("Esta venta no admite pago combinado porque supera S/ 2,000.00.");
                    return;
                  }
                  setPaymentMethod("CASH");
                  setIsPaymentModalOpen(true);
                }}
              />
              {isCashPayment && (
                <CashTenderInput
                  dueAmount={total}
                  received={cashReceived}
                  onChange={setCashReceived}
                  showChange={false}
                />
              )}
            </div>
            {requiresCustomerDni && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Desde S/ 700.00 debes seleccionar un cliente con DNI.
              </p>
            )}
            {requiresBankTransfer && (
              <p className="rounded-lg border border-line bg-primary-soft px-3 py-2 text-xs text-primary">
                Por superar S/ 2,000.00, esta venta se cobrará por transferencia bancaria.
              </p>
            )}
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">
                Comprobante
              </p>
              <p className="flex h-9 items-center rounded-lg border border-line px-3 text-sm">
                Ticket de venta
              </p>
            </div>
          </div>
          <div className="min-h-16 flex-1 overflow-y-auto px-4 py-2">
            {cart.length ? (
              <ul className="divide-y divide-line">
                {cart.map((line) => (
                  <li
                    key={line.product.id}
                    className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 py-2.5"
                  >
                    <div className="min-w-0 flex-1 basis-24">
                      <p className="break-words text-sm font-semibold leading-tight">
                        {line.product.name}
                      </p>
                      <p className="mt-1 text-xs tabular-nums text-muted">
                        {money(unitPriceFor(line))} c/u
                      </p>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setQuantity(line.product, line.quantity - 1)}
                        className="size-7 border-line p-0"
                        aria-label={`Disminuir cantidad de ${line.product.name}`}
                      >
                        <Minus className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Input
                        aria-label={`Cantidad de ${line.product.name}`}
                        type="number"
                        min="1"
                        max={available(line.product)}
                        step="1"
                        inputMode="numeric"
                        value={quantityDrafts[line.product.id] ?? String(line.quantity)}
                        onChange={(event) =>
                          setQuantityDrafts((current) => ({
                            ...current,
                            [line.product.id]: event.target.value.replace(/\D/g, ""),
                          }))
                        }
                        onBlur={() => commitQuantityDraft(line.product)}
                        className="h-7 w-9 border-transparent px-1 text-center text-sm font-semibold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setQuantity(line.product, line.quantity + 1)}
                        className="size-7 border-line p-0"
                        aria-label={`Aumentar cantidad de ${line.product.name}`}
                      >
                        <Plus className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                    <strong className="min-w-[4rem] whitespace-nowrap text-right text-sm tabular-nums">
                      {money(line.quantity * unitPriceFor(line))}
                    </strong>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() =>
                        setCart((items) =>
                          items.filter((item) => item.product.id !== line.product.id),
                        )
                      }
                      className="size-7 p-0 text-muted hover:text-danger"
                      aria-label={`Quitar ${line.product.name} del carrito`}
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-center text-sm text-muted">El carrito está vacío.</p>
            )}
          </div>
          <footer className="shrink-0 border-t border-line bg-canvas p-4">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-xs font-medium uppercase tracking-wide text-muted">
                Total a pagar
              </span>
              <strong className="text-2xl tabular-nums">{money(total)}</strong>
            </div>
            {isCashPayment && <CashChangeSummary dueAmount={total} received={cashReceived} />}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={onCancel}
                className="border-line px-2 text-danger"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || !cart.length}
                className="gap-1.5 bg-primary px-2 hover:bg-primary hover:brightness-90"
              >
                <WalletCards className="size-4 shrink-0" aria-hidden="true" />
                {isSubmitting ? "Vendiendo..." : "Procesar venta"}
              </Button>
            </div>
          </footer>
        </aside>
      </form>
      <Dialog
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        title="Combinar medios de pago"
        description="Distribuye el total entre efectivo y medios digitales."
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="space-y-2 rounded-xl border border-line bg-canvas px-4 py-3">
            <div className="flex justify-between gap-3 text-sm font-semibold">
              <span>Total de venta</span>
              <span className="text-primary">{money(total)}</span>
            </div>
            <div
              className={`flex justify-between gap-3 text-xs font-semibold ${Math.abs(splitTotal - total) < 0.009 ? "text-emerald-700" : "text-amber-700"}`}
            >
              <span>Asignado {money(splitTotal)}</span>
              <span>Falta {money(Math.max(0, total - splitTotal))}</span>
            </div>
          </div>
          <div className="space-y-3">
            {paymentSplits.map((payment, index) => (
              <div key={index} className="space-y-2">
                <div className="grid grid-cols-[minmax(0,1fr)_7rem_auto] gap-2">
                  <Select
                    aria-label={`Medio de pago ${index + 1}`}
                    value={payment.method}
                    onChange={(event) =>
                      setPaymentSplits((items) =>
                        items.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, method: event.target.value as PaymentSplit["method"] }
                            : item,
                        ),
                      )
                    }
                  >
                    {Object.entries(paymentLabels).map(([option, label]) => (
                      <option key={option} value={option}>
                        {label}
                      </option>
                    ))}
                  </Select>
                  <Input
                    aria-label={`Monto del medio ${index + 1}`}
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={payment.amount}
                    onChange={(event) =>
                      setPaymentSplits((items) =>
                        items.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, amount: event.target.value } : item,
                        ),
                      )
                    }
                    placeholder="S/ 0.00"
                  />
                  {paymentSplits.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() =>
                        setPaymentSplits((items) =>
                          items.filter((_, itemIndex) => itemIndex !== index),
                        )
                      }
                      className="px-2 text-xs text-danger"
                    >
                      Quitar
                    </Button>
                  )}
                </div>
                {payment.method === "CASH" && (
                  <CashTenderInput
                    dueAmount={Number(payment.amount) || 0}
                    received={payment.received ?? ""}
                    onChange={(received) =>
                      setPaymentSplits((items) =>
                        items.map((item, itemIndex) =>
                          itemIndex === index ? { ...item, received } : item,
                        ),
                      )
                    }
                  />
                )}
              </div>
            ))}
          </div>
          <Button
            type="button"
            variant="ghost"
            onClick={() =>
              setPaymentSplits((items) => [...items, { method: "YAPE_PLIN", amount: "" }])
            }
            className="gap-1.5 px-2 text-primary"
          >
            <Plus className="size-4" aria-hidden="true" />
            Agregar medio de pago
          </Button>
          <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-4">
            <Button type="button" variant="ghost" onClick={() => setIsPaymentModalOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={Math.abs(splitTotal - total) > 0.009}
              onClick={() => {
                setIsSplitPayment(true);
                setIsPaymentModalOpen(false);
              }}
            >
              Aplicar pago combinado
            </Button>
          </div>
        </div>
      </Dialog>
      <Dialog
        isOpen={isConfirmOpen}
        onClose={() => {
          if (!isSubmitting) setIsConfirmOpen(false);
        }}
        title="Confirmar venta"
        description="Verifica el cobro, el vuelto y el detalle antes de emitir el comprobante."
        maxWidth="md"
      >
        <div className="space-y-4">
          <Panel>
            <PanelHeader className="justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Total a cobrar
                </p>
                <p className="mt-1 text-sm">
                  Ticket de venta ·{" "}
                  {isSplitPayment
                    ? "Pago combinado"
                    : paymentMethod === "CREDIT"
                      ? "Crédito"
                      : paymentLabels[paymentMethod]}
                </p>
              </div>
              <strong className="text-2xl tabular-nums text-primary">{money(total)}</strong>
            </PanelHeader>
            {isCashPayment && (
              <div className="grid grid-cols-2 gap-3 px-4 py-3 text-sm">
                <div>
                  <p className="text-xs text-muted">Efectivo recibido</p>
                  <strong>{money(Number(cashReceived) || 0)}</strong>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted">Vuelto a entregar</p>
                  <Badge variant="success">
                    {money(Math.max(0, (Number(cashReceived) || 0) - total))}
                  </Badge>
                </div>
              </div>
            )}
          </Panel>
          <Panel className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <span className="text-muted">Cliente</span>
            <strong>{selectedCustomer?.name ?? "Cliente genérico (público general)"}</strong>
          </Panel>
          <Panel>
            <PanelHeader className="justify-between">
              <h3 className="text-sm font-semibold">Detalle de productos</h3>
              <span className="text-xs text-muted">
                {cart.length} {cart.length === 1 ? "ítem" : "ítems"} ·{" "}
                {cart.reduce((sum, line) => sum + line.quantity, 0)} und.
              </span>
            </PanelHeader>
            <ul className="max-h-48 divide-y divide-line overflow-y-auto">
              {cart.map((line) => (
                <li
                  key={line.product.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium">{line.product.name}</p>
                    <p className="text-xs tabular-nums text-muted">
                      {line.quantity} × {money(unitPriceFor(line))}
                    </p>
                  </div>
                  <strong className="shrink-0 tabular-nums">
                    {money(line.quantity * unitPriceFor(line))}
                  </strong>
                </li>
              ))}
            </ul>
          </Panel>
          <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-3">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setIsConfirmOpen(false)}
              className="h-9 border-line"
            >
              Volver
            </Button>
            <Button
              type="button"
              disabled={isSubmitting}
              onClick={() => void processSale()}
              className="h-9 gap-2 bg-primary hover:bg-primary hover:brightness-90"
            >
              <WalletCards className="size-4" aria-hidden="true" />
              {isSubmitting ? "Confirmando…" : "Confirmar venta"}
            </Button>
          </div>
        </div>
      </Dialog>
      <Dialog
        isOpen={Boolean(completedSale)}
        onClose={() => {
          setCompletedSale(null);
          onComplete();
        }}
        title="Venta confirmada"
        description="La venta fue guardada y el stock se actualizó correctamente."
        maxWidth="md"
      >
        <div className="space-y-5">
          {completedSale && <SaleTicket sale={completedSale} />}
          {cashDrawerUnavailable && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              La venta fue registrada. No se pudo comunicar con la gaveta local; verifica que el
              puente POS esté activo.
            </p>
          )}
          <p className="text-sm text-slate-600">¿Deseas imprimir el ticket de venta ahora?</p>
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setCompletedSale(null);
                onComplete();
              }}
            >
              No imprimir
            </Button>
            <Button
              type="button"
              className="gap-2"
              disabled={isPrintingTicket}
              onClick={() => {
                if (!completedSale) return;
                setIsPrintingTicket(true);
                void printSaleTicket(completedSale)
                  .then((printed) => {
                    if (!printed) {
                      toast.error("No se pudo enviar el ticket a la impresora térmica local.");
                      return;
                    }
                    toast.success("Ticket enviado a la impresora térmica.");
                    setCompletedSale(null);
                    onComplete();
                  })
                  .finally(() => setIsPrintingTicket(false));
              }}
            >
              <Printer className="h-4 w-4" />{" "}
              {isPrintingTicket ? "Enviando a impresora..." : "Imprimir ticket"}
            </Button>
          </div>
        </div>
      </Dialog>
      <CustomerFormModal
        presentation="sheet"
        isOpen={customerOpen}
        mode="create"
        initialData={null}
        isSubmitting={isCreatingCustomer}
        onClose={() => setCustomerOpen(false)}
        onSubmit={saveCustomer}
        onLookupDocument={onLookupCustomerDocument}
      />
      <ProductDetailModal
        isOpen={Boolean(detailProduct)}
        product={detailProduct}
        onClose={() => setDetailProduct(null)}
      />
    </>
  );
};
