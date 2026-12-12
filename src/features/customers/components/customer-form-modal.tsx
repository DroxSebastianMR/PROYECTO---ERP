import { SectionNav } from "@/components/ui/section-nav";
import { DatePicker } from "@/components/ui/date-time-picker";
import { Building2, Check, Loader2, Save, Search, User, UserPlus } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { DetailSheet } from "@/components/ui/detail-sheet";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type {
  CommercialCategory,
  CreateCustomerInput,
  Customer,
  CustomerType,
  DocumentType,
} from "@/features/customers/types/customer.types";

interface CustomerFormModalProps {
  isOpen: boolean;
  presentation?: "modal" | "sheet" | "page";
  mode: "create" | "edit";
  initialData: Customer | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (input: CreateCustomerInput) => Promise<void>;
  onLookupDocument: (
    type: DocumentType,
    docNumber: string,
  ) => Promise<{
    found: boolean;
    data?: {
      firstName?: string;
      lastName?: string;
      companyName?: string;
      tradeName?: string;
      legalRepresentative?: string;
      address?: string;
      ubigeo?: string;
    };
    message?: string;
  }>;
}

export const CustomerFormModal = (props: CustomerFormModalProps) =>
  props.isOpen ? <CustomerForm key={props.initialData?.id ?? props.mode} {...props} /> : null;

const CustomerForm = ({
  isOpen,
  presentation = "modal",
  mode,
  initialData,
  isSubmitting,
  onClose,
  onSubmit,
  onLookupDocument,
}: CustomerFormModalProps) => {
  const formId = useId();
  const [customerType, setCustomerType] = useState<CustomerType>(
    initialData?.customerType ?? "PERSONA_NATURAL",
  );
  const [documentType, setDocumentType] = useState<DocumentType>(
    initialData?.documentType ?? "DNI",
  );
  const [documentNumber, setDocumentNumber] = useState(initialData?.documentNumber ?? "");

  // Persona Natural fields
  const [firstName, setFirstName] = useState(initialData?.firstName ?? "");
  const [lastName, setLastName] = useState(initialData?.lastName ?? "");
  const [birthDate, setBirthDate] = useState(initialData?.birthDate ?? "");
  const [gender, setGender] = useState<"M" | "F" | "OTRO">(initialData?.gender ?? "M");
  const [civilStatus, setCivilStatus] = useState<"SOLTERO" | "CASADO" | "DIVORCIADO" | "VIUDO">(
    initialData?.civilStatus ?? "SOLTERO",
  );
  const [phone, setPhone] = useState(initialData?.phone ?? "");
  const [mobilePhone, setMobilePhone] = useState(initialData?.mobilePhone ?? "");
  const [email, setEmail] = useState(initialData?.email ?? "");

  // Empresa fields
  const [companyName, setCompanyName] = useState(initialData?.companyName ?? "");
  const [tradeName, setTradeName] = useState(initialData?.tradeName ?? "");
  const [legalRepresentative, setLegalRepresentative] = useState(
    initialData?.legalRepresentative ?? "",
  );
  const [representativeRole, setRepresentativeRole] = useState(
    initialData?.representativeRole ?? "",
  );
  const [companyPhone, setCompanyPhone] = useState(initialData?.companyPhone ?? "");
  const [companyEmail, setCompanyEmail] = useState(initialData?.companyEmail ?? "");

  // Común
  const [address, setAddress] = useState(initialData?.address ?? "");
  const [ubigeo, setUbigeo] = useState(initialData?.ubigeo ?? "");
  const [category, setCategory] = useState<CommercialCategory>(initialData?.category ?? "REGULAR");
  const [notes, setNotes] = useState(initialData?.notes ?? "");

  // Lookup state
  const [isSearchingDoc, setIsSearchingDoc] = useState(false);
  const [lookupMessage, setLookupMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const resetForm = () => {
    setCustomerType("PERSONA_NATURAL");
    setDocumentType("DNI");
    setDocumentNumber("");
    setFirstName("");
    setLastName("");
    setBirthDate("");
    setGender("M");
    setCivilStatus("SOLTERO");
    setPhone("");
    setMobilePhone("");
    setEmail("");
    setCompanyName("");
    setTradeName("");
    setLegalRepresentative("");
    setRepresentativeRole("");
    setCompanyPhone("");
    setCompanyEmail("");
    setAddress("");
    setUbigeo("");
    setCategory("REGULAR");
    setNotes("");
  };

  const handleCustomerTypeChange = (type: CustomerType) => {
    setCustomerType(type);
    setDocumentType(type === "EMPRESA" ? "RUC" : "DNI");
    setLookupMessage(null);
  };

  const handleLookup = async () => {
    if (!documentNumber.trim()) {
      setLookupMessage({ type: "error", text: "Ingrese un número de documento." });
      return;
    }

    setIsSearchingDoc(true);
    setLookupMessage(null);
    try {
      const res = await onLookupDocument(documentType, documentNumber);
      if (res.found && res.data) {
        if (res.data.firstName) setFirstName(res.data.firstName);
        if (res.data.lastName) setLastName(res.data.lastName);
        if (res.data.companyName) setCompanyName(res.data.companyName);
        if (res.data.tradeName) setTradeName(res.data.tradeName);
        if (res.data.legalRepresentative) setLegalRepresentative(res.data.legalRepresentative);
        if (res.data.address) setAddress(res.data.address);
        if (res.data.ubigeo) setUbigeo(res.data.ubigeo);

        setLookupMessage({
          type: "success",
          text: res.message || "Datos autocompletados correctamente.",
        });
      } else {
        setLookupMessage({
          type: "error",
          text: res.message || "No se encontraron datos automáticos.",
        });
      }
    } catch {
      setLookupMessage({ type: "error", text: "Error de consulta externa." });
    } finally {
      setIsSearchingDoc(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    // Validaciones preliminares
    if (!documentNumber.trim()) {
      setFormError("El número de documento es obligatorio.");
      return;
    }

    if (customerType === "PERSONA_NATURAL" && (!firstName.trim() || !lastName.trim())) {
      setFormError("Nombres y Apellidos son obligatorios para Persona Natural.");
      return;
    }

    if (customerType === "EMPRESA" && !companyName.trim()) {
      setFormError("La Razón Social es obligatoria para Empresa.");
      return;
    }

    const payload: CreateCustomerInput = {
      customerType,
      documentType,
      documentNumber: documentNumber.trim(),
      address: address.trim(),
      ubigeo: ubigeo.trim(),
      category,
      notes: notes.trim(),

      ...(customerType === "PERSONA_NATURAL"
        ? {
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            birthDate: birthDate || undefined,
            gender,
            civilStatus,
            phone: phone.trim(),
            mobilePhone: mobilePhone.trim(),
            email: email.trim() || undefined,
          }
        : {
            companyName: companyName.trim(),
            tradeName: tradeName.trim(),
            legalRepresentative: legalRepresentative.trim(),
            representativeRole: representativeRole.trim(),
            companyPhone: companyPhone.trim(),
            companyEmail: companyEmail.trim() || undefined,
          }),
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Error al guardar cliente.");
    }
  };

  const title = mode === "create" ? "Nuevo cliente" : "Editar cliente";
  const form = (
    <form id={formId} onSubmit={handleSubmit} className="space-y-4">
      {formError && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700">
          <span>⚠️</span> {formError}
        </div>
      )}

      <SectionNav label="Tipo de cliente" active={customerType} onChange={handleCustomerTypeChange}
        items={[
          { id: "PERSONA_NATURAL", label: "Persona natural", icon: User, disabled: mode === "edit" },
          { id: "EMPRESA", label: "Empresa (RUC)", icon: Building2, disabled: mode === "edit" },
        ]} />

      <div className={presentation === "page" ? "grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" : "grid gap-4"}>
      {/* Sección: Identificación Tributaria / Personal */}
      <div className="space-y-4 rounded-xl border border-line bg-slate-50/50 p-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          {customerType === "EMPRESA" ? "Identificación fiscal y clasificación" : "Identificación y clasificación comercial"}
        </h4>

        <div className={presentation === "sheet" ? "grid gap-3" : "grid gap-3 sm:grid-cols-3"}>
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              Tipo Documento <span className="text-rose-500">*</span>
            </label>
            <select
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value as DocumentType)}
              className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-slate-900 outline-none focus:border-blue-600"
            >
              {customerType === "EMPRESA" ? (
                <>
                  <option value="RUC">RUC</option>
                  <option value="OTRO">OTRO</option>
                </>
              ) : (
                <>
                  <option value="DNI">DNI</option>
                  <option value="RUC">RUC (10...)</option>
                  <option value="CE">Carnet de Extranjería (CE)</option>
                  <option value="PASAPORTE">Pasaporte</option>
                  <option value="OTRO">OTRO</option>
                </>
              )}
            </select>
          </div>

          <div className={presentation === "sheet" ? undefined : "sm:col-span-2"}>
            <label className="mb-1 block text-xs font-semibold text-ink">
              Número de Documento <span className="text-rose-500">*</span>
            </label>
            <div className="flex gap-2">
              <Input
                required
                placeholder={
                  documentType === "DNI"
                    ? "Ej. 45892134 (8 dígitos)"
                    : "Ej. 20608912341 (11 dígitos)"
                }
                value={documentNumber}
                onChange={(e) => {
                  setDocumentNumber(e.target.value);
                  setLookupMessage(null);
                }}
                className="font-mono"
              />
              <Button
                type="button"
                onClick={handleLookup}
                disabled={isSearchingDoc || !documentNumber.trim()}
                className="h-10 shrink-0 border border-line bg-surface px-3 text-xs font-medium text-ink hover:bg-slate-50"
              >
                {isSearchingDoc ? (
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                ) : (
                  <>
                    <Search className="mr-1 h-3.5 w-3.5" /> Buscar
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {lookupMessage && (
          <p
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
              lookupMessage.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-amber-200 bg-amber-50 text-amber-700"
            }`}
          >
            {lookupMessage.text}
          </p>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            Categoría Comercial (Clasificación para Ventas)
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as CommercialCategory)}
            className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-slate-900 outline-none focus:border-blue-600"
          >
            <option value="REGULAR">Regular</option>
            <option value="VIP">VIP (Cliente Preferencial)</option>
            <option value="MAYORISTA">Mayorista</option>
            <option value="MINORISTA">Minorista</option>
            <option value="CORPORATIVO">Corporativo / Gran Cuenta</option>
          </select>
        </div>
      </div>

      <div className="min-w-0 space-y-4">
      {customerType === "PERSONA_NATURAL" ? (
        <div className="space-y-4 rounded-xl border border-line bg-surface p-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Datos del titular
          </h4>
          <div className={presentation === "sheet" ? "grid gap-3" : "grid gap-3 sm:grid-cols-2"}>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Nombres <span className="text-rose-500">*</span>
              </label>
              <Input
                required
                placeholder="Ej. Carlos Alberto"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Apellidos <span className="text-rose-500">*</span>
              </label>
              <Input
                required
                placeholder="Ej. Mendoza Ríos"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Fecha de Nacimiento (Opcional)
              </label>
              <DatePicker value={birthDate} onChange={setBirthDate} label="Fecha de nacimiento" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Sexo</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as "M" | "F" | "OTRO")}
                  className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-slate-900 outline-none focus:border-blue-600"
                >
                  <option value="M">Masculino</option>
                  <option value="F">Femenino</option>
                  <option value="OTRO">Otro</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">E. Civil</label>
                <select
                  value={civilStatus}
                  onChange={(e) =>
                    setCivilStatus(e.target.value as "SOLTERO" | "CASADO" | "DIVORCIADO" | "VIUDO")
                  }
                  className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-slate-900 outline-none focus:border-blue-600"
                >
                  <option value="SOLTERO">Soltero(a)</option>
                  <option value="CASADO">Casado(a)</option>
                  <option value="DIVORCIADO">Divorciado(a)</option>
                  <option value="VIUDO">Viudo(a)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Celular Principal</label>
              <Input
                placeholder="Ej. 987654321"
                value={mobilePhone}
                onChange={(e) => setMobilePhone(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Teléfono Fijo</label>
              <Input
                placeholder="Ej. 01-2248900"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className={presentation === "sheet" ? undefined : "sm:col-span-2"}>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Correo Electrónico
              </label>
              <Input
                type="email"
                placeholder="cliente@ejemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4 rounded-xl border border-line bg-surface p-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Datos de la empresa
          </h4>
          <div className={presentation === "sheet" ? "grid gap-3" : "grid gap-3 sm:grid-cols-2"}>
            <div className={presentation === "sheet" ? undefined : "sm:col-span-2"}>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Razón Social <span className="text-rose-500">*</span>
              </label>
              <Input
                required
                placeholder="Ej. Constructora & Inversiones Del Sur S.A.C."
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Nombre Comercial</label>
              <Input
                placeholder="Ej. Consur Perú"
                value={tradeName}
                onChange={(e) => setTradeName(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Teléfono Empresa</label>
              <Input
                placeholder="Ej. 01-4528900"
                value={companyPhone}
                onChange={(e) => setCompanyPhone(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Representante Legal
              </label>
              <Input
                placeholder="Ej. Roberto Carlos Mendoza"
                value={legalRepresentative}
                onChange={(e) => setLegalRepresentative(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Cargo del Representante
              </label>
              <Input
                placeholder="Ej. Gerente General"
                value={representativeRole}
                onChange={(e) => setRepresentativeRole(e.target.value)}
              />
            </div>

            <div className={presentation === "sheet" ? undefined : "sm:col-span-2"}>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Correo Electrónico Empresa
              </label>
              <Input
                type="email"
                placeholder="contacto@empresa.com.pe"
                value={companyEmail}
                onChange={(e) => setCompanyEmail(e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Sección 3: Dirección & Observaciones */}
      <div className="space-y-3 rounded-xl border border-line bg-surface p-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Ubicación y observaciones
        </h4>
        <div className={presentation === "sheet" ? "grid gap-3" : "grid gap-3 sm:grid-cols-3"}>
          <div className={presentation === "sheet" ? undefined : "sm:col-span-2"}>
            <label className="mb-1 block text-xs font-semibold text-ink">
              Dirección Fiscal / Domicilio
            </label>
            <Input
              placeholder="Av. Principal 123, Dist, Provincia"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">Ubigeo</label>
            <Input
              placeholder="Ej. 150130"
              value={ubigeo}
              onChange={(e) => setUbigeo(e.target.value)}
            />
          </div>
          <div className={presentation === "sheet" ? undefined : "sm:col-span-3"}>
            <label className="mb-1 block text-xs font-semibold text-ink">
              Notas / Observaciones Comerciales
            </label>
            <Input
              placeholder="Comentarios adicionales sobre el cliente o su línea de crédito..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>
      </div>
      </div>
      </div>
    </form>
  );
  const actions = (
    <div
      className={`flex w-full flex-wrap items-center justify-end gap-2 ${presentation === "sheet" ? "" : "mt-4 border-t border-line pt-3"}`}
    >
      <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
        Cancelar
      </Button>
      <Button
        type="submit"
        form={formId}
        disabled={isSubmitting}
        className="bg-primary hover:bg-primary hover:brightness-90"
      >
        {isSubmitting ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : mode === "create" ? (
          <UserPlus className="mr-2 h-4 w-4" />
        ) : (
          <Save className="mr-2 h-4 w-4" />
        )}
        {mode === "create" ? "Registrar Cliente" : "Guardar Cambios"}
      </Button>
    </div>
  );

  if (presentation === "page")
    return (
      <>
        {form}
        {actions}
      </>
    );
  if (presentation === "sheet") {
    return (
      <DetailSheet open={isOpen} onClose={onClose} title={title} footer={actions}>
        {form}
      </DetailSheet>
    );
  }
  return (
    <Dialog isOpen={isOpen} onClose={onClose} title={title} maxWidth="2xl">
      {form}
      {actions}
    </Dialog>
  );
};
