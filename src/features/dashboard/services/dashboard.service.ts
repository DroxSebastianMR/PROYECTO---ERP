import { axiosInstance } from "@/infrastructure/api/client/axios.instance";
import type {
  DashboardData,
  DashboardPeriod,
  TopSellingProduct,
} from "@/features/dashboard/types/dashboard.types";

const DASHBOARD_TIMEOUT_MS = 8_000;

export const dashboardService = {
  async getOverview(period: DashboardPeriod) {
    const { data } = await axiosInstance.get<DashboardData>("/dashboard/overview", {
      params: { year: period },
      timeout: DASHBOARD_TIMEOUT_MS,
    });
    return data;
  },
  async getTopProducts(period: DashboardPeriod, month: number) {
    const { data } = await axiosInstance.get<TopSellingProduct[]>("/dashboard/top-products", {
      params: { year: period, month },
      timeout: DASHBOARD_TIMEOUT_MS,
    });
    return data;
  },
};
