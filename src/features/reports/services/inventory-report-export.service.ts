import { axiosInstance } from "@/infrastructure/api/client/axios.instance";

const download = (fileName: string, data: Blob) => {
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

class InventoryReportExportService {
  async downloadWorkbook(filters?: {
    search: string;
    level: string;
    warehouses: string[];
    units: string[];
  }) {
    const params = new URLSearchParams();
    if (filters) {
      params.set("search", filters.search);
      params.set("level", filters.level);
      for (const warehouse of filters.warehouses) params.append("warehouses", warehouse);
      for (const unit of filters.units) params.append("units", unit);
    }
    const { data } = await axiosInstance.get<Blob>("/reports/inventory.xlsx", {
      responseType: "blob",
      params,
    });
    download("reporte-inventario.xlsx", data);
  }
}

export const inventoryReportExportService = new InventoryReportExportService();
