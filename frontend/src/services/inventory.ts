import api from './api';
import { InventoryLog } from '../types';

export const inventoryService = {
  getLogs: async (params?: { skip?: number; limit?: number }): Promise<InventoryLog[]> => {
    const response = await api.get<InventoryLog[]>('/inventory/logs', { params });
    return response.data;
  },

  getProductLogs: async (productId: string, params?: { skip?: number; limit?: number }): Promise<InventoryLog[]> => {
    const response = await api.get<InventoryLog[]>(`/inventory/logs/product/${productId}`, { params });
    return response.data;
  },

  adjustStock: async (adjustmentData: { product_id: string; quantity: number; reason: string }): Promise<InventoryLog> => {
    const response = await api.post<InventoryLog>('/inventory/adjust', adjustmentData);
    return response.data;
  },
};
export default inventoryService;
