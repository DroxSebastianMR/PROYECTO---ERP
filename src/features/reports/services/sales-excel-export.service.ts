import type { SaleReceipt } from "@/features/sales/types/sale.types";
import { salePaymentMethodLabel } from "@/features/sales/utils/sale-labels";

type SalesExcelOptions = { from?: string; to?: string };
type ZipEntry = { name: string; data: Uint8Array; crc: number; offset: number };

const encoder = new TextEncoder();
const XML_DECLARATION = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

const escapeXml = (value: unknown) =>
  String(value ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const crcTable = Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});

const crc32 = (data: Uint8Array) => {
  let crc = 0xffffffff;
  for (const byte of data) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};

const concatBytes = (parts: Uint8Array[]) => {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
};

const zipDateTime = () => {
  const now = new Date();
  return {
    time: (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1),
    date: ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate(),
  };
};

const createZip = (files: Record<string, string>) => {
  const localParts: Uint8Array[] = [];
  const entries: ZipEntry[] = [];
  const { time, date } = zipDateTime();
  let offset = 0;

  for (const [name, content] of Object.entries(files)) {
    const nameBytes = encoder.encode(name);
    const data = encoder.encode(content);
    const crc = crc32(data);
    const header = new Uint8Array(30);
    const view = new DataView(header.buffer);
    view.setUint32(0, 0x04034b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(6, 0x0800, true);
    view.setUint16(8, 0, true);
    view.setUint16(10, time, true);
    view.setUint16(12, date, true);
    view.setUint32(14, crc, true);
    view.setUint32(18, data.length, true);
    view.setUint32(22, data.length, true);
    view.setUint16(26, nameBytes.length, true);
    localParts.push(header, nameBytes, data);
    entries.push({ name, data, crc, offset });
    offset += header.length + nameBytes.length + data.length;
  }

  const centralParts: Uint8Array[] = [];
  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const header = new Uint8Array(46);
    const view = new DataView(header.buffer);
    view.setUint32(0, 0x02014b50, true);
    view.setUint16(4, 20, true);
    view.setUint16(6, 20, true);
    view.setUint16(8, 0x0800, true);
    view.setUint16(10, 0, true);
    view.setUint16(12, time, true);
    view.setUint16(14, date, true);
    view.setUint32(16, entry.crc, true);
    view.setUint32(20, entry.data.length, true);
    view.setUint32(24, entry.data.length, true);
    view.setUint16(28, nameBytes.length, true);
    view.setUint32(42, entry.offset, true);
    centralParts.push(header, nameBytes);
  }

  const centralDirectory = concatBytes(centralParts);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, entries.length, true);
  endView.setUint16(10, entries.length, true);
  endView.setUint32(12, centralDirectory.length, true);
  endView.setUint32(16, offset, true);
  return concatBytes([...localParts, centralDirectory, end]);
};

const columnName = (index: number) => String.fromCharCode(65 + index);
const inlineCell = (ref: string, value: unknown, style: number) =>
  `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
const numberCell = (ref: string, value: number, style: number) =>
  `<c r="${ref}" s="${style}"><v>${Number.isFinite(value) ? value : 0}</v></c>`;

const excelDateSerial = (value: string) => {
  const date = new Date(value);
  return (
    Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
      date.getSeconds(),
    ) /
      86_400_000 +
    25569
  );
};

const paymentLabel = (sale: SaleReceipt) => {
  const methods = [...new Set(sale.payments.map((payment) => payment.method))];
  if (methods.length > 1) return `Mixto: ${methods.map(salePaymentMethodLabel).join(" + ")}`;
  return salePaymentMethodLabel(methods[0] ?? sale.paymentMethod);
};

const periodLabel = ({ from, to }: SalesExcelOptions) => {
  if (from && to)
    return `Periodo: ${from.split("-").reverse().join("/")} al ${to.split("-").reverse().join("/")}`;
  if (from) return `Desde: ${from.split("-").reverse().join("/")}`;
  if (to) return `Hasta: ${to.split("-").reverse().join("/")}`;
  return "Periodo: todos los registros disponibles";
};

const buildStyles = () => `${XML_DECLARATION}
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
 <numFmts count="2"><numFmt numFmtId="164" formatCode='&quot;S/ &quot;#,##0.00'/><numFmt numFmtId="165" formatCode="dd/mm/yyyy hh:mm"/></numFmts>
 <fonts count="7"><font><sz val="10"/><name val="Helvetica Neue"/><color rgb="FF243447"/></font><font><b/><sz val="16"/><name val="Helvetica Neue"/><color rgb="FFFFFFFF"/></font><font><sz val="10"/><name val="Helvetica Neue"/><color rgb="FF526575"/></font><font><b/><sz val="11"/><name val="Helvetica Neue"/><color rgb="FF233B50"/></font><font><b/><sz val="9"/><name val="Helvetica Neue"/><color rgb="FFFFFFFF"/></font><font><b/><sz val="9"/><name val="Helvetica Neue"/><color rgb="FF526575"/></font><font><b/><sz val="12"/><name val="Helvetica Neue"/><color rgb="FF233B50"/></font></fonts>
 <fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF233B50"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9E8F0"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF336B87"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF4F8FA"/><bgColor indexed="64"/></patternFill></fill></fills>
 <borders count="3"><border/><border><bottom style="thin"><color rgb="FFDCE4E9"/></bottom></border><border><bottom style="thin"><color rgb="FFB8CBD7"/></bottom></border></borders>
 <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
 <cellXfs count="19">
  <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf>
  <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf>
  <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>
  <xf numFmtId="0" fontId="3" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
  <xf numFmtId="0" fontId="5" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  <xf numFmtId="4" fontId="6" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  <xf numFmtId="164" fontId="6" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  <xf numFmtId="0" fontId="4" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
  <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
  <xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
  <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  <xf numFmtId="0" fontId="0" fillId="5" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  <xf numFmtId="4" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
  <xf numFmtId="4" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
  <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
  <xf numFmtId="164" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
  <xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  <xf numFmtId="165" fontId="0" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  <xf numFmtId="0" fontId="2" fillId="5" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
 </cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

const buildWorksheet = (sales: SaleReceipt[], options: SalesExcelOptions) => {
  const details = sales.flatMap((sale) => sale.items.map((item) => ({ sale, item })));
  const validSales = sales.filter((sale) => sale.status !== "CANCELLED");
  const totalSales = validSales.reduce((sum, sale) => sum + sale.total, 0);
  const totalUnits = validSales.reduce(
    (sum, sale) => sum + sale.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
    0,
  );
  const totalIgv = validSales.reduce((sum, sale) => sum + sale.igvAmount, 0);
  const generatedAt = new Intl.DateTimeFormat("es-PE", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
  const headers = [
    "N.º VENTA",
    "TIPO DE PAGO",
    "FECHA",
    "CLIENTE",
    "MONTO",
    "PRODUCTO",
    "CANTIDAD",
    "PRECIO",
    "IGV",
  ];
  const detailRows = details.length
    ? details
        .map(({ sale, item }, index) => {
          const row = index + 10;
          const alt = index % 2 === 1;
          return `<row r="${row}" ht="28" customHeight="1">${inlineCell(`A${row}`, sale.number, alt ? 11 : 10)}${inlineCell(`B${row}`, paymentLabel(sale), alt ? 9 : 8)}${numberCell(`C${row}`, excelDateSerial(sale.createdAt), alt ? 17 : 16)}${inlineCell(`D${row}`, sale.customerName, alt ? 9 : 8)}${numberCell(`E${row}`, sale.total, alt ? 15 : 14)}${inlineCell(`F${row}`, item.productName, alt ? 9 : 8)}${numberCell(`G${row}`, item.quantity, alt ? 13 : 12)}${numberCell(`H${row}`, item.unitPrice, alt ? 15 : 14)}${numberCell(`I${row}`, sale.igvAmount, alt ? 15 : 14)}</row>`;
        })
        .join("")
    : `<row r="10" ht="30" customHeight="1">${inlineCell("A10", "No hay ventas para los filtros seleccionados.", 18)}</row>`;
  const lastRow = 9 + Math.max(1, details.length);
  const emptyMerge = details.length ? "" : '<mergeCell ref="A10:I10"/>';
  const mergeCount = details.length ? 8 : 9;

  return `${XML_DECLARATION}
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
 <sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:I${lastRow}"/>
 <sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="9" topLeftCell="A10" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A10" sqref="A10"/></sheetView></sheetViews>
 <sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="1" width="14" customWidth="1"/><col min="2" max="2" width="24" customWidth="1"/><col min="3" max="3" width="20" customWidth="1"/><col min="4" max="4" width="27" customWidth="1"/><col min="5" max="5" width="14" customWidth="1"/><col min="6" max="6" width="38" customWidth="1"/><col min="7" max="7" width="12" customWidth="1"/><col min="8" max="9" width="14" customWidth="1"/></cols>
 <sheetData><row r="1" ht="10" customHeight="1"/><row r="2" ht="30" customHeight="1">${inlineCell("A2", "REPORTE DETALLADO DE VENTAS", 1)}</row><row r="3" ht="20" customHeight="1">${inlineCell("A3", periodLabel(options), 2)}${inlineCell("G3", `Generado: ${generatedAt}`, 2)}</row><row r="4" ht="8" customHeight="1"/><row r="5" ht="22" customHeight="1">${inlineCell("A5", "RESUMEN", 3)}</row><row r="6" ht="20" customHeight="1">${inlineCell("A6", "VENTAS", 4)}${inlineCell("C6", "TOTAL VENDIDO", 4)}${inlineCell("E6", "UNIDADES", 4)}${inlineCell("G6", "IGV TOTAL", 4)}</row><row r="7" ht="25" customHeight="1">${numberCell("A7", validSales.length, 5)}${numberCell("C7", totalSales, 6)}${numberCell("E7", totalUnits, 5)}${numberCell("G7", totalIgv, 6)}</row><row r="8" ht="8" customHeight="1"/><row r="9" ht="30" customHeight="1">${headers.map((header, index) => inlineCell(`${columnName(index)}9`, header, 7)).join("")}</row>${detailRows}</sheetData>
 <autoFilter ref="A9:I${lastRow}"/>
 <mergeCells count="${mergeCount}"><mergeCell ref="A2:I2"/><mergeCell ref="A3:F3"/><mergeCell ref="G3:I3"/><mergeCell ref="A5:I5"/><mergeCell ref="A6:B6"/><mergeCell ref="C6:D6"/><mergeCell ref="E6:F6"/><mergeCell ref="G6:I6"/>${emptyMerge}</mergeCells>
 <printOptions horizontalCentered="1"/><pageMargins left="0.25" right="0.25" top="0.25" bottom="0.25" header="0.2" footer="0.2"/><pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;
};

export const buildSalesWorkbook = (sales: SaleReceipt[], options: SalesExcelOptions = {}) => {
  const createdAt = new Date().toISOString();
  return createZip({
    "[Content_Types].xml": `${XML_DECLARATION}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`,
    "_rels/.rels": `${XML_DECLARATION}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`,
    "docProps/app.xml": `${XML_DECLARATION}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes"><Application>Nortiva ERP</Application><DocSecurity>0</DocSecurity><ScaleCrop>false</ScaleCrop><HeadingPairs><vt:vector size="2" baseType="variant"><vt:variant><vt:lpstr>Hojas de cálculo</vt:lpstr></vt:variant><vt:variant><vt:i4>1</vt:i4></vt:variant></vt:vector></HeadingPairs><TitlesOfParts><vt:vector size="1" baseType="lpstr"><vt:lpstr>Ventas</vt:lpstr></vt:vector></TitlesOfParts></Properties>`,
    "docProps/core.xml": `${XML_DECLARATION}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:creator>Nortiva S.A.C.</dc:creator><dc:title>Reporte detallado de ventas</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">${createdAt}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${createdAt}</dcterms:modified></cp:coreProperties>`,
    "xl/workbook.xml": `${XML_DECLARATION}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="Ventas" sheetId="1" r:id="rId1"/></sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`,
    "xl/_rels/workbook.xml.rels": `${XML_DECLARATION}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    "xl/styles.xml": buildStyles(),
    "xl/worksheets/sheet1.xml": buildWorksheet(sales, options),
  });
};

const download = (data: Uint8Array, fileName: string) => {
  const blob = new Blob([data as BlobPart], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName}.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

class SalesExcelExportService {
  export(sales: SaleReceipt[], options: SalesExcelOptions = {}) {
    const dateSuffix =
      options.from && options.to
        ? options.from === options.to
          ? options.from
          : `${options.from}-a-${options.to}`
        : options.from
          ? `desde-${options.from}`
          : options.to
            ? `hasta-${options.to}`
            : new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());
    download(buildSalesWorkbook(sales, options), `reporte-ventas-${dateSuffix}`);
  }
}

export const salesExcelExportService = new SalesExcelExportService();
