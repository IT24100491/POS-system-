import api from './api';
import { DashboardStats, SalesChartData } from '../types';

export const reportsService = {
  getStats: async (): Promise<DashboardStats> => {
    const response = await api.get<DashboardStats>('/reports/stats');
    return response.data;
  },

  getChart: async (rangeType: 'daily' | 'weekly' | 'monthly' = 'daily'): Promise<SalesChartData[]> => {
    const response = await api.get<SalesChartData[]>('/reports/chart', {
      params: { range_type: rangeType },
    });
    return response.data;
  },

  exportCsv: async (startDate?: string, endDate?: string): Promise<Blob> => {
    const response = await api.get('/reports/export/csv', {
      params: { start_date: startDate, end_date: endDate },
      responseType: 'blob',
    });
    return response.data;
  },

  exportExcel: async (startDate?: string, endDate?: string): Promise<Blob> => {
    const response = await api.get('/reports/export/excel', {
      params: { start_date: startDate, end_date: endDate },
      responseType: 'blob',
    });
    return response.data;
  },
};
export default reportsService;
