import {
  useCallback,
  useEffect,
  useId,
  useState,
  type DragEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  FileText,
  Image as ImageIcon,
  Plus,
  Save,
  ScanBarcode,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { DetailSheet } from "@/components/ui/detail-sheet";
import { Panel } from "@/components/ui/panel";
import { cn } from "@/lib/utils";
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

function ProductFormSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <header className="space-y-1">
        <h2 className="font-heading text-[15px] font-semibold leading-[22px] text-ink">{title}</h2>
        <p className="text-[13px] leading-[18px] text-muted">{description}</p>
      </header>
      <Panel className="rounded-lg p-4">{children}</Panel>
    </section>
  );
}

interface ProductFormProps {
  onClose: () => void;
  onSubmit: (data: CreateProductInput | UpdateProductInput) => Promise<void>;
  product?: Product | null;
  categories: string[];
  measurementUnits: MeasurementUnit[];
  onCreateMeasurementUnit: (input: { code: string; name: string }) => Promise<MeasurementUnit>;
  isSubmitting: boolean;
}

export const ProductForm = ({
  onClose,
  onSubmit,
  product,
  categories,
  measurementUnits,
  onCreateMeasurementUnit,
  isSubmitting,
}: ProductFormProps) => {
  const toast = useToast();
  const formId = useId();
  const isEditing = Boolean(product);

  const [formData, setFormData] = useState(() => ({
    sku: product?.sku ?? "",
    barcode: product?.barcode ?? "",
    name: product?.name ?? "",
    category: product?.category ?? categories[0] ?? "",
    unit: product?.unit ?? "UND",
    brand: product?.brand ?? "",
    presentation: product?.presentation ?? "",
    salePrice: product ? String(product.salePrice) : "",
    costPrice: String(product?.costPrice ?? 0),
    imageUrl: product?.imageUrl ?? "",
    taxTreatment: product?.taxTreatment ?? ("TAXED" as const),
    initialStock: String(product?.totalStock ?? 0),
    minStock: String(product?.minStock ?? 5),
    description: product?.description ?? "",
  }));

  const [customCategory, setCustomCategory] = useState("");
  const [useCustomCategory, setUseCustomCategory] = useState(false);
  const [newUnit, setNewUnit] = useState({ code: "", name: "" });
  const [showNewUnit, setShowNewUnit] = useState(false);

  // Drag & Drop State
  const [isDragging, setIsDragging] = useState(false);
  const [imageFileName, setImageFileName] = useState<string | null>(
    product?.imageUrl ? "Imagen guardada del producto" : null,
  );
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
    enabled: !isSaving,
    onScan: handleBarcodeScan,
  });
  const barcodeAvailability = useBarcodeAvailability(formData.barcode, product?.id);

  const clearPendingImage = () => setPendingImage(null);
  const localPreviewUrl = pendingImage?.previewUrl;
  const imagePreviewUrl = localPreviewUrl || formData.imageUrl;
  useEffect(
    () => () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    },
    [localPreviewUrl],
  );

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
        barcode: formData.barcode.trim() || undefined,
        name: formData.name.trim(),
        category: finalCategory,
        brand: formData.brand.trim() || undefined,
        unit: formData.unit,
        presentation: formData.presentation.trim() || undefined,
        salePrice: salePriceNum,
        costPrice: parseFloat(formData.costPrice) || 0,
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

  const sku = (
    <span className="rounded border border-line bg-surface-muted px-2 py-1 font-numeric text-xs text-muted">
      {formData.sku || "SKU Auto"}
    </span>
  );
  const actions = (
    <div className={cn("flex flex-wrap items-center gap-3", isEditing && "w-full justify-between")}>
      {isEditing && (
        <p className="text-[13px] leading-[18px] text-muted">
          Campos marcados con * son obligatorios.
        </p>
      )}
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
              ? "Guardar cambios"
              : "Registrar producto"}
        </Button>
      </div>
    </div>
  );
  const content = (
    <form
      id={formId}
      onSubmit={handleSubmit}
      className={cn(
        "grid items-start gap-6 [&_input:not([type=file]):focus-visible]:border-primary [&_input:not([type=file]):focus-visible]:ring-primary [&_input:not([type=file])]:h-10 [&_input:not([type=file])]:border-line [&_input:not([type=file])]:text-ink [&_input:not([type=file])]:placeholder:text-[var(--color-outline)] [&_select:focus-visible]:border-primary [&_select:focus-visible]:ring-primary [&_select]:h-10 [&_select]:border-line [&_select]:bg-surface [&_select]:bg-none [&_select]:text-ink",
      )}
    >
      <ProductFormSection
        title="Identificación y catálogo"
        description="Datos principales para ubicar el artículo en el catálogo, reportes y punto de venta."
      >
        <div className="grid gap-4">
          <div className={cn("grid gap-4", !isEditing && "md:grid-cols-[2fr_1fr]")}>
            {/* Nombre del producto */}
            <div className="min-w-0">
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
          </div>
          <div className={cn("grid gap-4", !isEditing && "sm:grid-cols-2")}>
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
                  <option value="" disabled>
                    Selecciona una categoría
                  </option>
                  {(product && !categories.includes(product.category)
                    ? [product.category, ...categories]
                    : categories
                  ).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              )}
            </div>
            {/* Marca */}
            <div>
              <label className="mb-1 block text-[13px] font-medium leading-[18px] text-ink">
                Marca
              </label>
              <Input
                placeholder="Ej. UNACEM, Sol, Bosch..."
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
              />
            </div>
          </div>
        </div>
      </ProductFormSection>
      <ProductFormSection
        title="Precio e inventario"
        description="Tarifa de venta al público, unidad de despacho y alertas de stock en almacén."
      >
        <div className={cn("grid gap-4", !isEditing && "sm:grid-cols-3")}>
          {/* Precio de Venta (Público) */}
          <div className="min-w-0">
            <label className="mb-1 block text-[13px] font-medium leading-[18px] text-ink">
              Precio al público (S/) <span className="text-[var(--color-error)]">*</span>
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
          {/* Unidad de medida */}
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
                  onChange={(e) => setNewUnit({ ...newUnit, code: e.target.value.toUpperCase() })}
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
              Presentación / Empaque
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
              {isEditing ? "Stock Total Actual" : "Stock inicial (Almacén)"}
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
              Stock mínimo (Alerta)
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
      </ProductFormSection>
      <ProductFormSection
        title="Multimedia y ficha técnica"
        description="Imagen referencial para el catálogo y especificaciones opcionales del fabricante."
      >
        <div className={cn("grid gap-4", !isEditing && "md:grid-cols-[5fr_7fr]")}>
          {/* DRAG & DROP AREA PARA IMAGEN CON STORAGE PERSONALIZADO */}
          <div className="flex min-w-0 flex-col gap-1">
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
                className={`relative flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center transition ${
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
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <label className="mb-1 block text-[13px] font-medium leading-[18px] text-ink">
                Descripción / ficha técnica
              </label>
              <span className="text-xs text-muted">Opcional</span>
            </div>
            <textarea
              rows={5}
              className="focus-visible:ring-primary/20 flex w-full flex-1 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-[var(--color-outline)] focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2"
              placeholder="Detalles de composición, especificaciones de fábrica o notas de uso..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>
        </div>
      </ProductFormSection>
    </form>
  );

  if (isEditing) {
    return (
      <DetailSheet
        open
        onClose={onClose}
        dismissible={!isSaving}
        title="Editar producto"
        titleAside={sku}
        footer={actions}
      >
        {content}
      </DetailSheet>
    );
  }

  return (
    <div className="min-w-0 space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-3">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-primary disabled:opacity-50"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Volver al listado de productos
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-bold tracking-tight">Nuevo producto</h1>
            {sku}
          </div>
          <p className="text-[13px] leading-[18px] text-muted">
            Registra la ficha comercial, tarifa al público y parámetros iniciales de almacén.
          </p>
        </div>
        {actions}
      </header>
      {content}
    </div>
  );
};
