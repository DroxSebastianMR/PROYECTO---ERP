import { useCallback, useEffect, useId, useState, type DragEvent, type FormEvent } from "react";
import {
  FileText,
  Image as ImageIcon,
  LoaderCircle,
  Plus,
  Save,
  ScanBarcode,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { useBarcodeAvailability } from "@/features/products/hooks/use-barcode-availability";
import { useProductBarcodeScanner } from "@/features/products/hooks/use-product-barcode-scanner";
import { productImageStorage } from "@/features/products/services/product-image-storage.service";
import type {
  Product,
  CreateProductInput,
  UpdateProductInput,
  MeasurementUnit,
} from "@/features/products/types/product.types";

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateProductInput | UpdateProductInput) => Promise<void>;
  product?: Product | null;
  categories: string[];
  measurementUnits: MeasurementUnit[];
  onCreateMeasurementUnit: (input: { code: string; name: string }) => Promise<MeasurementUnit>;
  isSubmitting: boolean;
}

export const ProductFormModal = ({
  isOpen,
  onClose,
  onSubmit,
  product,
  categories,
  measurementUnits,
  onCreateMeasurementUnit,
  isSubmitting,
}: ProductFormModalProps) => {
  const toast = useToast();
  const formId = useId();
  const isEditing = Boolean(product);

  const [formData, setFormData] = useState({
    sku: "",
    barcode: "",
    name: "",
    category: "Construcción",
    unit: "UND",
    brand: "",
    presentation: "",
    salePrice: "",
    costPrice: "0",
    wholesalePrice: "",
    wholesaleMinQuantity: "10",
    imageUrl: "",
    taxTreatment: "TAXED" as "TAXED" | "EXONERATED" | "UNAFFECTED",
    initialStock: "",
    minStock: "5",
    description: "",
  });

  const [customCategory, setCustomCategory] = useState("");
  const [useCustomCategory, setUseCustomCategory] = useState(false);
  const [newUnit, setNewUnit] = useState({ code: "", name: "" });
  const [showNewUnit, setShowNewUnit] = useState(false);

  // Drag & Drop State
  const [isDragging, setIsDragging] = useState(false);
  const [imageFileName, setImageFileName] = useState<string | null>(null);
  const [imageFileSize, setImageFileSize] = useState<string | null>(null);
  const [pendingImage, setPendingImage] = useState<{ file: File; previewUrl: string } | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const isSaving = isSubmitting || isUploadingImage;
  const handleBarcodeScan = useCallback(
    (barcode: string) => {
      setFormData((current) => ({ ...current, barcode }));
      toast.success("Código de barras leído correctamente.");
    },
    [toast],
  );
  const barcodeInputRef = useProductBarcodeScanner({
    enabled: isOpen && !isSaving,
    onScan: handleBarcodeScan,
  });
  const barcodeAvailability = useBarcodeAvailability(formData.barcode, product?.id);

  const clearPendingImage = () => {
    setPendingImage((current) => {
      if (current) URL.revokeObjectURL(current.previewUrl);
      return null;
    });
  };
  const imagePreviewUrl = pendingImage?.previewUrl || formData.imageUrl;

  useEffect(() => {
    if (!isOpen) return;

    clearPendingImage();
    if (product) {
      setFormData({
        sku: product.sku,
        barcode: product.barcode || "",
        name: product.name,
        category: product.category,
        unit: product.unit,
        brand: product.brand || "",
        presentation: product.presentation || "",
        salePrice: String(product.salePrice),
        costPrice: String(product.costPrice || "0"),
        wholesalePrice: String(product.wholesalePrice || ""),
        wholesaleMinQuantity: String(product.wholesaleMinQuantity || 10),
        imageUrl: product.imageUrl || "",
        taxTreatment: product.taxTreatment || "TAXED",
        initialStock: String(product.totalStock),
        minStock: String(product.minStock),
        description: product.description || "",
      });
      setUseCustomCategory(false);
      setImageFileName(product.imageUrl ? "Imagen guardada del producto" : null);
      setImageFileSize(null);
    } else {
      setFormData({
        sku: "",
        barcode: "",
        name: "",
        category: categories[0] || "Construcción",
        unit: "UND",
        brand: "",
        presentation: "",
        salePrice: "",
        costPrice: "0",
        wholesalePrice: "",
        wholesaleMinQuantity: "10",
        imageUrl: "",
        taxTreatment: "TAXED",
        initialStock: "0",
        minStock: "5",
        description: "",
      });
      setUseCustomCategory(false);
      setImageFileName(null);
      setImageFileSize(null);
    }
    setShowUrlInput(false);
    // React Query puede actualizar el catálogo de categorías mientras el modal
    // permanece abierto. No se debe reiniciar el flujo ni descartar los valores
    // que el usuario ya ingresó por una actualización de datos de fondo.
    // La inicialización corresponde únicamente a una nueva apertura o a cambiar
    // el producto que se está editando.
  }, [isOpen, product?.id]);

  // Image Drag & Drop Handlers
  const handleFile = (file: File) => {
    try {
      productImageStorage.validate(file);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "La imagen seleccionada no es válida.");
      return;
    }
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    setImageFileName(file.name);
    setImageFileSize(`${sizeMb} MB`);
    clearPendingImage();
    setPendingImage({ file, previewUrl: URL.createObjectURL(file) });
    setShowUrlInput(false);
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleRemoveImage = () => {
    clearPendingImage();
    setFormData((prev) => ({ ...prev, imageUrl: "" }));
    setImageFileName(null);
    setImageFileSize(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const finalCategory = useCustomCategory ? customCategory.trim() : formData.category;

    if (!formData.name.trim() || !finalCategory) {
      toast.warning("Completa los campos obligatorios: nombre y categoría.");
      return;
    }

    if (!formData.barcode.trim()) {
      toast.warning("Lee o registra el código de barras de fábrica del producto.");
      return;
    }
    if (barcodeAvailability.isAvailable === false) {
      toast.error(barcodeAvailability.message ?? "El código de barras ya está registrado.");
      return;
    }

    const salePriceNum = parseFloat(formData.salePrice);
    if (isNaN(salePriceNum) || salePriceNum < 0) {
      toast.warning("El precio de venta debe ser un número positivo.");
      return;
    }

    let uploadedImage: { path: string; publicUrl: string } | null = null;
    setIsUploadingImage(Boolean(pendingImage));
    try {
      if (pendingImage) uploadedImage = await productImageStorage.upload(pendingImage.file);
      const payload: CreateProductInput | UpdateProductInput = {
        ...(product ? { id: product.id } : {}),
        ...(product ? { sku: formData.sku } : {}),
        barcode: formData.barcode.trim() || undefined,
        name: formData.name.trim(),
        category: finalCategory,
        brand: formData.brand.trim() || undefined,
        unit: formData.unit,
        presentation: formData.presentation.trim() || undefined,
        salePrice: salePriceNum,
        costPrice: parseFloat(formData.costPrice) || 0,
        wholesalePrice: parseFloat(formData.wholesalePrice) || undefined,
        wholesaleMinQuantity: parseFloat(formData.wholesaleMinQuantity) || undefined,
        imageUrl: uploadedImage?.publicUrl ?? (formData.imageUrl.trim() || undefined),
        taxTreatment: formData.taxTreatment,
        initialStock: parseFloat(formData.initialStock) || 0,
        minStock: parseFloat(formData.minStock) || 0,
        description: formData.description.trim(),
      };
      await onSubmit(payload);
      if (pendingImage) clearPendingImage();
    } catch (error) {
      if (uploadedImage)
        await productImageStorage.remove(uploadedImage.path).catch(() => undefined);
      toast.error(error instanceof Error ? error.message : "No se pudo registrar el producto.");
    } finally {
      setIsUploadingImage(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? "Editar producto" : "Nuevo producto"}
      description={
        isEditing
          ? "Modifica las especificaciones del producto seleccionado en el catálogo."
          : "Completa la identificación, precio de venta y stock inicial para habilitarlo en tienda."
      }
      maxWidth="4xl"
      titleBadge={
        <span className="rounded border border-line bg-surface-muted px-2 py-1 font-numeric text-xs text-muted">
          {formData.sku || "SKU Auto"}
        </span>
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] leading-[18px] text-muted">
            Campos marcados con * son obligatorios.
          </p>
          <div className="ml-auto flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="border-line bg-surface px-4 text-ink hover:bg-[var(--color-surface-hover)] focus-visible:ring-primary"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form={formId}
              disabled={isSaving}
              className="h-10 gap-2 bg-primary px-6 text-white hover:bg-[var(--color-primary-deep)] focus-visible:ring-primary"
            >
              <Save className="h-4 w-4" />
              {isSaving
                ? isUploadingImage
                  ? "Guardando imagen..."
                  : "Guardando..."
                : isEditing
                  ? "Guardar Cambios"
                  : "Registrar Producto"}
            </Button>
          </div>
        </div>
      }
    >
      <form
        id={formId}
        onSubmit={handleSubmit}
        className="grid items-start gap-6 md:grid-cols-[7fr_5fr] [&_input:not([type=file]):focus-visible]:border-primary [&_input:not([type=file]):focus-visible]:ring-primary [&_input:not([type=file])]:h-11 [&_input:not([type=file])]:border-line [&_input:not([type=file])]:text-ink [&_input:not([type=file])]:placeholder:text-[var(--color-outline)] [&_select:focus-visible]:border-primary [&_select:focus-visible]:ring-primary [&_select]:h-11 [&_select]:border-line [&_select]:bg-surface [&_select]:bg-none [&_select]:text-ink"
      >
        {isSaving && (
          <div className="fixed inset-0 z-[60] grid place-items-center bg-[color-mix(in_srgb,var(--color-ink)_45%,transparent)] px-4 backdrop-blur-sm">
            <div className="flex w-full max-w-sm items-center gap-4 rounded-2xl border border-line bg-surface p-5 shadow-2xl">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-surface-muted text-primary">
                <LoaderCircle className="h-6 w-6 animate-spin" />
              </span>
              <div>
                <p className="font-bold text-ink">Guardando producto</p>
                <p className="mt-1 text-sm text-muted">Actualizando catálogo e inventario...</p>
              </div>
            </div>
          </div>
        )}

        <div className="min-w-0 space-y-5">
          <section className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">
              Identificación del producto
            </h4>{" "}
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Nombre del Producto */}
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[13px] font-medium leading-[18px] text-ink">
                  Nombre del Producto <span className="text-[var(--color-error)]">*</span>
                </label>
                <Input
                  required
                  placeholder="Ej. Cemento Sol Tipo I (Bolsa 42.5kg)"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              {/* Categoría */}
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="block text-[13px] font-medium leading-[18px] text-ink">
                    Categoría <span className="text-[var(--color-error)]">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setUseCustomCategory(!useCustomCategory)}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    {useCustomCategory ? "Elegir existente" : "+ Nueva categoría"}
                  </button>
                </div>
                {useCustomCategory ? (
                  <Input
                    placeholder="Nombre de nueva categoría"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    required
                  />
                ) : (
                  <Select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    {categories.length > 0 ? (
                      categories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))
                    ) : (
                      <option value="Construcción">Construcción</option>
                    )}
                  </Select>
                )}
              </div>

              {/* Marca */}
              <div>
                <label className="mb-1 block text-[13px] font-medium leading-[18px] text-ink">
                  Marca (Opcional)
                </label>
                <Input
                  placeholder="Ej. UNACEM, Sol, Bosch..."
                  value={formData.brand}
                  onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                />
              </div>

              {/* Código de barras de fábrica */}
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="block text-[13px] font-medium leading-[18px] text-ink">
                    Código de barras de fábrica <span className="text-[var(--color-error)]">*</span>
                  </label>
                  {barcodeAvailability.isChecking ? (
                    <span className="text-[11px] font-medium text-muted">Verificando…</span>
                  ) : barcodeAvailability.isAvailable === true ? (
                    <span className="text-[11px] font-semibold text-[var(--color-success)]">
                      Disponible
                    </span>
                  ) : barcodeAvailability.isAvailable === false ? (
                    <span className="text-[11px] font-semibold text-[var(--color-error)]">
                      Ya registrado
                    </span>
                  ) : null}
                </div>
                <div className="relative">
                  <ScanBarcode className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
                  <Input
                    ref={barcodeInputRef}
                    required
                    placeholder="Pistolea o escribe el código"
                    value={formData.barcode}
                    onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") event.preventDefault();
                    }}
                    className="pl-9 font-numeric text-xs"
                    aria-describedby="product-barcode-help"
                  />
                </div>
                <p
                  id="product-barcode-help"
                  className={`mt-1 text-[11px] ${
                    barcodeAvailability.isAvailable === false
                      ? "text-[var(--color-error)]"
                      : "text-muted"
                  }`}
                >
                  {barcodeAvailability.isAvailable === false
                    ? barcodeAvailability.message
                    : "El lector queda listo automáticamente al abrir este formulario."}
                </p>
              </div>

              {/* SKU (Solo lectura) */}
              <div>
                <label className="mb-1 block text-[13px] font-medium leading-[18px] text-ink">
                  Código SKU Interno
                </label>
                <Input
                  placeholder="Se generará automáticamente"
                  value={formData.sku}
                  readOnly
                  className="bg-surface-muted font-numeric tabular-nums text-muted"
                />
              </div>
            </div>
          </section>
          <section className="space-y-3 border-t border-line pt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">
              Precio de venta e inventario
            </h4>
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Precio de Venta (Público) */}
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[13px] font-medium leading-[18px] text-ink">
                  Precio de Venta al Público (S/){" "}
                  <span className="text-[var(--color-error)]">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-[var(--color-outline)]">
                    S/
                  </span>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={formData.salePrice}
                    onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })}
                    required
                    className="pl-9 text-right font-numeric tabular-nums"
                  />
                </div>
              </div>

              {/* Precio Mayorista */}
              <div>
                <label className="mb-1 block text-[13px] font-medium leading-[18px] text-ink">
                  Precio Mayorista (S/)
                </label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={formData.wholesalePrice}
                  onChange={(e) => setFormData({ ...formData, wholesalePrice: e.target.value })}
                />
              </div>

              {/* Mínimo unidades mayorista */}
              <div>
                <label className="mb-1 block text-[13px] font-medium leading-[18px] text-ink">
                  Mínimo Unidades para Mayorista
                </label>
                <Input
                  type="number"
                  min="1"
                  step="1"
                  placeholder="10"
                  value={formData.wholesaleMinQuantity}
                  onChange={(e) =>
                    setFormData({ ...formData, wholesaleMinQuantity: e.target.value })
                  }
                />
                <p className="mt-1 text-[11px] text-muted">
                  Aplica tarifa especial al superar este volumen de compra.
                </p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Unidad de Medida */}
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="block text-[13px] font-medium leading-[18px] text-ink">
                    Unidad de Medida <span className="text-[var(--color-error)]">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowNewUnit(!showNewUnit)}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    {showNewUnit ? "Cancelar" : "+ Crear Unidad"}
                  </button>
                </div>
                {showNewUnit ? (
                  <div className="flex gap-2">
                    <Input
                      placeholder="Cód (Ej. CAJ)"
                      value={newUnit.code}
                      onChange={(e) =>
                        setNewUnit({ ...newUnit, code: e.target.value.toUpperCase() })
                      }
                      className="font-numeric text-xs"
                    />
                    <Input
                      placeholder="Nombre (Caja x 12)"
                      value={newUnit.name}
                      onChange={(e) => setNewUnit({ ...newUnit, name: e.target.value })}
                    />
                    <Button
                      type="button"
                      onClick={async () => {
                        if (!newUnit.code.trim() || !newUnit.name.trim()) return;
                        const unit = await onCreateMeasurementUnit(newUnit);
                        setFormData({ ...formData, unit: unit.code });
                        setNewUnit({ code: "", name: "" });
                        setShowNewUnit(false);
                      }}
                      className="h-10 shrink-0 bg-primary px-3 text-xs text-white hover:bg-[var(--color-primary-deep)]"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <Select
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                  >
                    <option value="UND">UND - Unidad</option>
                    <option value="KG">KG - Kilogramo</option>
                    <option value="MTR">MTR - Metro</option>
                    <option value="LTR">LTR - Litro</option>
                    <option value="BOL">BOL - Bolsa</option>
                    <option value="CAJ">CAJ - Caja</option>
                    <option value="SET">SET - Juego / Kit</option>
                    {measurementUnits.map((unit) => (
                      <option key={unit.id} value={unit.abbreviation ?? unit.code}>
                        {unit.abbreviation ?? unit.code} - {unit.name}
                      </option>
                    ))}
                  </Select>
                )}
              </div>

              {/* Presentación / Empaque */}
              <div>
                <label className="mb-1 block text-[13px] font-medium leading-[18px] text-ink">
                  Presentación de Empaque
                </label>
                <Input
                  placeholder="Ej. Bolsa 42.5 kg, Caja x 24 und..."
                  value={formData.presentation}
                  onChange={(e) => setFormData({ ...formData, presentation: e.target.value })}
                />
              </div>

              {/* Stock Inicial / Actual */}
              <div>
                <label className="mb-1 block text-[13px] font-medium leading-[18px] text-ink">
                  {isEditing ? "Stock Total Actual" : "Stock Inicial en Almacén Principal"}
                </label>
                <Input
                  type="number"
                  step="1"
                  min="0"
                  placeholder="0"
                  value={formData.initialStock}
                  onChange={(e) => setFormData({ ...formData, initialStock: e.target.value })}
                />
              </div>

              {/* Stock Mínimo */}
              <div>
                <label className="mb-1 block text-[13px] font-medium leading-[18px] text-ink">
                  Stock Mínimo (Alerta Reabastecimiento)
                </label>
                <Input
                  type="number"
                  step="1"
                  min="0"
                  placeholder="5"
                  value={formData.minStock}
                  onChange={(e) => setFormData({ ...formData, minStock: e.target.value })}
                />
              </div>
            </div>
          </section>
        </div>
        <div className="min-w-0 space-y-4 border-t border-line pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
          {/* DRAG & DROP AREA PARA IMAGEN CON STORAGE PERSONALIZADO */}
          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between">
              <label className="block text-[13px] font-medium leading-[18px] text-ink">
                Fotografía del producto
              </label>
              <button
                type="button"
                onClick={() => setShowUrlInput(!showUrlInput)}
                className="text-xs font-medium text-primary hover:underline"
              >
                {showUrlInput ? "Usar arrastrar archivo" : "Ingresar por URL"}
              </button>
            </div>

            {showUrlInput ? (
              <div className="space-y-2">
                <Input
                  type="url"
                  placeholder="https://servidor-storage.com/imagenes/producto.jpg"
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                />
                {formData.imageUrl && (
                  <div className="flex items-center gap-3 rounded-lg border border-line bg-surface-muted p-2">
                    <img
                      src={formData.imageUrl}
                      alt="Preview"
                      className="h-14 w-14 rounded-lg border border-line object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                    <div className="text-xs">
                      <p className="font-semibold text-ink">Vista previa URL</p>
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="mt-1 text-[var(--color-error)] hover:underline"
                      >
                        Remover imagen
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : imagePreviewUrl ? (
              /* Vista previa cuando ya hay imagen seleccionada / cargada */
              <div className="relative flex items-center justify-between rounded-xl border border-line bg-surface-muted p-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <img
                    src={imagePreviewUrl}
                    alt="Producto"
                    className="h-16 w-16 rounded-lg border border-line bg-surface object-cover shadow-sm"
                  />
                  <div>
                    <p className="max-w-[280px] truncate text-xs font-bold text-ink">
                      {imageFileName || "Imagen guardada del producto"}
                    </p>
                    {imageFileSize && <p className="text-[11px] text-muted">{imageFileSize}</p>}
                    <span className="mt-1 inline-flex items-center gap-1 rounded border border-[var(--color-success-line)] bg-[var(--color-success-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-success-ink)]">
                      <Sparkles className="h-3 w-3 text-[var(--color-success)]" />
                      {pendingImage ? "Se guardará al registrar" : "Imagen guardada"}
                    </span>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleRemoveImage}
                  className="h-9 w-9 rounded-lg p-0 text-[var(--color-error)] hover:bg-[var(--color-error-surface)]"
                  title="Remover imagen"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              /* ZONA DE ARRASTRAR ARCHIVO (DRAG & DROP) */
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`relative flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center transition ${
                  isDragging
                    ? "scale-[0.99] border-primary bg-surface-muted"
                    : "border-[var(--color-outline)] bg-surface-muted hover:bg-[var(--color-surface-hover)]"
                }`}
              >
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFile(e.target.files[0]);
                    }
                  }}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
                <div className="mb-2 grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-primary">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <p className="text-[13px] font-medium leading-[18px] text-ink">
                  <span className="text-primary">Haz clic para seleccionar</span> o arrastra la
                  imagen aquí
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  JPG, PNG o WEBP · máximo 5 MB · se sube solo al registrar el producto
                </p>
              </div>
            )}
          </div>
          {/* Descripción / Notas */}
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[13px] font-medium leading-[18px] text-ink">
              Descripción / ficha técnica
            </label>
            <textarea
              rows={6}
              className="focus-visible:ring-primary/20 flex w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-[var(--color-outline)] focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2"
              placeholder="Detalles de composición, especificaciones de fábrica o notas de uso..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>
        </div>
      </form>
    </Dialog>
  );
};
