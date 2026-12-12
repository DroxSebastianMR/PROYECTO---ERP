const currency = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });
const timestamp = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short" });

export const money = (value: number | string | null | undefined) =>
  currency.format(Number(value ?? 0));
export const dateTime = (value: string) => timestamp.format(new Date(value));
