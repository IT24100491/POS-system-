import api from './api';
import { Customer, Order } from '../types';

export const customersService = {
  getCustomers: async (query?: string): Promise<Customer[]> => {
    const response = await api.get<Customer[]>('/customers', {
      params: query ? { query } : {},
    });
    return response.data;
  },

  getCustomer: async (id: string): Promise<Customer> => {
    const response = await api.get<Customer>(`/customers/${id}`);
    return response.data;
  },

  createCustomer: async (customerData: any): Promise<Customer> => {
    const response = await api.post<Customer>('/customers', customerData);
    return response.data;
  },

  updateCustomer: async (id: string, customerData: any): Promise<Customer> => {
    const response = await api.put<Customer>(`/customers/${id}`, customerData);
    return response.data;
  },

  deleteCustomer: async (id: string): Promise<Customer> => {
    const response = await api.delete<Customer>(`/customers/${id}`);
    return response.data;
  },

  getCustomerHistory: async (id: string): Promise<Order[]> => {
    const response = await api.get<Order[]>(`/customers/${id}/history`);
    return response.data;
  },
};
export default customersService;
