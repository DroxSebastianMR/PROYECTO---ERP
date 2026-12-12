const documentStyles = `
  body { margin: 1.5rem; color: #0f172a; font: 11pt/1.45 system-ui, sans-serif; }
  h2 { margin: 0; font-size: 16pt; }
  p { margin: 0.25rem 0; }
  dt, dd { display: inline; margin: 0; }
  dt { font-weight: 600; }
  table { width: 100%; border-collapse: collapse; }
  th, td { padding: 0.45rem; border-bottom: 1px solid #cbd5e1; text-align: right; }
  th:first-child, td:first-child { text-align: left; }
  tr { break-inside: avoid; }
  footer { margin-top: 1rem; break-inside: avoid; }
  footer > p:first-child { font-weight: 600; }
  ul { margin: 0.5rem 0; padding-left: 1.25rem; }
  @media print { body { margin: 0; } }
`;

export const printSaleSummary = (summaryId: string) => {
  const summary = document.getElementById(summaryId);
  if (!summary) return false;

  const printWindow = window.open("", "_blank", "popup");
  if (!printWindow) return false;

  const printDocument = printWindow.document;
  printDocument.documentElement.lang = "es";
  printDocument.title = "Detalle de venta";
  const style = printDocument.createElement("style");
  style.textContent = documentStyles;
  printDocument.head.appendChild(style);
  printDocument.body.appendChild(printDocument.importNode(summary, true));
  printWindow.addEventListener("afterprint", () => printWindow.close(), { once: true });
  printWindow.focus();
  printWindow.print();
  return true;
};
