import api from './api';
import type { TokenResponse, User, ChangePassword } from '../types';

export const authService = {
  login: async (email: string, password: string): Promise<TokenResponse> => {
    const formData = new URLSearchParams();
    formData.append('username', email);
    formData.append('password', password);
    
    const response = await api.post<TokenResponse>('/auth/login', formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
    return response.data;
  },
  
  register: async (userData: any): Promise<User> => {
    const response = await api.post<User>('/auth/register', userData);
    return response.data;
  },
  
  getMe: async (): Promise<User> => {
    const response = await api.get<User>('/auth/me');
    return response.data;
  },
  
  updateMe: async (userData: any): Promise<User> => {
    const response = await api.put<User>('/auth/me', userData);
    return response.data;
  },
  
  changePassword: async (pwdData: ChangePassword): Promise<{ detail: string }> => {
    const response = await api.put<{ detail: string }>('/auth/change-password', pwdData);
    return response.data;
  },
};
export default authService;
