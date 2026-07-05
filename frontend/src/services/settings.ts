import api from './api';
import { Settings } from '../types';

export const settingsService = {
  getSettings: async (): Promise<Settings> => {
    const response = await api.get<Settings>('/settings');
    return response.data;
  },

  updateSettings: async (settingsData: any): Promise<Settings> => {
    const response = await api.put<Settings>('/settings', settingsData);
    return response.data;
  },
};
export default settingsService;
