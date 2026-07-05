import api from './api';
import { Product, Category } from '../types';

export const productsService = {
  getProducts: async (params?: {
    query?: string;
    category_id?: string;
    low_stock?: boolean;
    is_active?: boolean;
    skip?: number;
    limit?: number;
  }): Promise<Product[]> => {
    const response = await api.get<Product[]>('/products', { params });
    return response.data;
  },

  getProduct: async (id: string): Promise<Product> => {
    const response = await api.get<Product>(`/products/${id}`);
    return response.data;
  },

  createProduct: async (productData: any): Promise<Product> => {
    const response = await api.post<Product>('/products', productData);
    return response.data;
  },

  updateProduct: async (id: string, productData: any): Promise<Product> => {
    const response = await api.put<Product>(`/products/${id}`, productData);
    return response.data;
  },

  deleteProduct: async (id: string): Promise<Product> => {
    const response = await api.delete<Product>(`/products/${id}`);
    return response.data;
  },

  uploadProductImage: async (file: File): Promise<{ url: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post<{ url: string }>('/products/upload-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  getCategories: async (): Promise<Category[]> => {
    const response = await api.get<Category[]>('/categories');
    return response.data;
  },

  createCategory: async (categoryData: any): Promise<Category> => {
    const response = await api.post<Category>('/categories', categoryData);
    return response.data;
  },

  updateCategory: async (id: string, categoryData: any): Promise<Category> => {
    const response = await api.put<Category>(`/categories/${id}`, categoryData);
    return response.data;
  },

  deleteCategory: async (id: string): Promise<Category> => {
    const response = await api.delete<Category>(`/categories/${id}`);
    return response.data;
  },
};
export default productsService;
