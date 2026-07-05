import api from './api';
import { Order } from '../types';

export const ordersService = {
  getOrders: async (params?: {
    query?: string;
    status?: string;
    start_date?: string;
    end_date?: string;
    skip?: number;
    limit?: number;
  }): Promise<Order[]> => {
    const response = await api.get<Order[]>('/orders', { params });
    return response.data;
  },

  getOrder: async (id: string): Promise<Order> => {
    const response = await api.get<Order>(`/orders/${id}`);
    return response.data;
  },

  createOrder: async (orderData: any): Promise<Order> => {
    const response = await api.post<Order>('/orders', orderData);
    return response.data;
  },

  refundOrder: async (id: string): Promise<Order> => {
    const response = await api.post<Order>(`/orders/${id}/refund`);
    return response.data;
  },
};
export default ordersService;
