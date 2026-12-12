import type { SaleReceipt } from "@/features/sales/types/sale.types";
import { salePaymentMethodLabel, saleStatusLabel } from "@/features/sales/utils/sale-labels";

interface SalePrintSummaryProps {
  sale: SaleReceipt;
  id: string;
}

const currency = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });
const dateTime = new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short" });

export const SalePrintSummary = ({ sale, id }: SalePrintSummaryProps) => (
  <article id={id} className="sale-print-summary space-y-5 bg-white p-5 text-sm text-slate-900">
    <header>
      <h2 className="text-lg font-semibold">Detalle de venta</h2>
      <p>{sale.number} · {dateTime.format(new Date(sale.createdAt))}</p>
    </header>
    <dl className="grid gap-2">
      <div><dt className="inline font-semibold">Cliente: </dt><dd className="inline">{sale.customerName}</dd></div>
      <div><dt className="inline font-semibold">Vendedor: </dt><dd className="inline">{sale.createdBy || "—"}</dd></div>
      <div><dt className="inline font-semibold">Estado: </dt><dd className="inline">{saleStatusLabel(sale.status)}</dd></div>
    </dl>
    <table className="w-full border-collapse text-left">
      <thead>
        <tr className="border-b border-slate-300">
          <th scope="col" className="py-2 pr-2">Producto</th>
          <th scope="col" className="px-2 text-right">Cantidad</th>
          <th scope="col" className="px-2 text-right">Precio unitario</th>
          <th scope="col" className="pl-2 text-right">Importe</th>
        </tr>
      </thead>
      <tbody>
        {sale.items.map((item) => (
          <tr key={item.id} className="border-b border-slate-200">
            <td className="py-2 pr-2">{item.productName}</td>
            <td className="px-2 text-right">{item.quantity}</td>
            <td className="px-2 text-right">{currency.format(item.unitPrice)}</td>
            <td className="pl-2 text-right">{currency.format(item.subtotal)}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <footer>
      <p className="text-right font-semibold">Total {currency.format(sale.total)}</p>
      {sale.payments.length > 0 ? (
        <ul className="mt-2">
          {sale.payments.map((payment, index) => (
            <li key={index}>{salePaymentMethodLabel(payment.method)} · {currency.format(payment.amount)}</li>
          ))}
        </ul>
      ) : (
        <p>{salePaymentMethodLabel(sale.paymentMethod)}</p>
      )}
    </footer>
  </article>
);
