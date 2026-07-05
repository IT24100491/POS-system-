import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { settingsService } from '../services/settings';
import { authService } from '../services/auth';
import { useAuth } from '../context/AuthContext';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { 
  Settings as SettingsIcon, 
  User, 
  Lock, 
  Check, 
  Building,
  Key
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Validation schemas
const businessSchema = z.object({
  business_name: z.string().min(2, 'Name must be at least 2 characters'),
  business_address: z.string().optional().or(z.literal('')),
  business_phone: z.string().optional().or(z.literal('')),
  tax_rate: z.preprocess((val) => Number(val), z.number().min(0, 'Tax rate must be positive').max(100, 'Tax rate cannot exceed 100%')),
  currency: z.string().min(1, 'Currency symbol required'),
});

const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
});

const passwordSchema = z.object({
  current_password: z.string().min(1, 'Current password is required'),
  new_password: z.string().min(6, 'New password must be at least 6 characters'),
  confirm_password: z.string().min(1, 'Confirm password is required'),
}).refine(data => data.new_password === data.confirm_password, {
  message: 'Passwords do not match',
  path: ['confirm_password'],
});

type BusinessFormType = z.infer<typeof businessSchema>;
type ProfileFormType = z.infer<typeof profileSchema>;
type PasswordFormType = z.infer<typeof passwordSchema>;

const Settings: React.FC = () => {
  const { user, updateUser } = useAuth();
  const queryClient = useQueryClient();
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Queries
  const { data: businessSettings, isLoading: settingsLoading } = useQuery({
    queryKey: ['settings'],
    queryFn: settingsService.getSettings,
  });

  // Forms setup
  const { register: registerB, handleSubmit: handleSubmitB, setValue: setValueB, formState: { errors: errorsB } } = useForm<BusinessFormType>({
    resolver: zodResolver(businessSchema),
  });

  const { register: registerP, handleSubmit: handleSubmitP, setValue: setValueP, formState: { errors: errorsP } } = useForm<ProfileFormType>({
    resolver: zodResolver(profileSchema),
  });

  const { register: registerW, handleSubmit: handleSubmitW, reset: resetW, formState: { errors: errorsW } } = useForm<PasswordFormType>({
    resolver: zodResolver(passwordSchema),
  });

  // Pre-populate forms
  useEffect(() => {
    if (businessSettings) {
      setValueB('business_name', businessSettings.business_name);
      setValueB('business_address', businessSettings.business_address || '');
      setValueB('business_phone', businessSettings.business_phone || '');
      setValueB('tax_rate', businessSettings.tax_rate);
      setValueB('currency', businessSettings.currency);
    }
  }, [businessSettings, setValueB]);

  useEffect(() => {
    if (user) {
      setValueP('name', user.name);
      setValueP('email', user.email);
    }
  }, [user, setValueP]);

  // Mutations
  const updateSettingsMutation = useMutation({
    mutationFn: settingsService.updateSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      showSuccess('Business settings updated successfully!');
    },
    onError: (err: any) => alert(err.response?.data?.detail || 'Settings update failed')
  });

  const updateProfileMutation = useMutation({
    mutationFn: (data: any) => authService.updateMe(data),
    onSuccess: (refreshedUser) => {
      updateUser(refreshedUser);
      showSuccess('Profile information updated successfully!');
    },
    onError: (err: any) => alert(err.response?.data?.detail || 'Profile update failed')
  });

  const changePasswordMutation = useMutation({
    mutationFn: (data: any) => authService.changePassword(data),
    onSuccess: () => {
      resetW();
      showSuccess('Password updated successfully!');
    },
    onError: (err: any) => alert(err.response?.data?.detail || 'Password change failed')
  });

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  const handleBusinessSubmit = (data: BusinessFormType) => {
    updateSettingsMutation.mutate(data);
  };

  const handleProfileSubmit = (data: ProfileFormType) => {
    updateProfileMutation.mutate(data);
  };

  const handlePasswordSubmit = (data: PasswordFormType) => {
    changePasswordMutation.mutate({
      current_password: data.current_password,
      new_password: data.new_password
    });
  };

  const isAdmin = user?.role === 'admin';

  return (
    <div className="space-y-6 select-none max-w-4xl mx-auto font-sans">
      
      {/* Toast Notification */}
      <AnimatePresence>
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center space-x-2 bg-slate-900 border border-slate-800 text-white rounded-2xl px-5 py-3 shadow-2xl text-xs font-semibold"
          >
            <Check className="h-4 w-4 text-emerald-500 shrink-0" />
            <span>{successMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Navigation Info */}
        <div className="md:col-span-1 space-y-4">
          <div className="glass rounded-2xl p-6 border border-slate-200 shadow-sm text-xs">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2 mb-2">
              <SettingsIcon className="h-5 w-5 text-primary-500" />
              <span>Configurations</span>
            </h3>
            <p className="text-slate-400 font-medium">Manage company settings, tax rates, profile data, and security policies.</p>
          </div>
        </div>

        {/* Configurations Forms (Right) */}
        <div className="md:col-span-2 space-y-6">
          
          {/* Business configurations (Admin Only) */}
          {isAdmin && (
            <div className="glass rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
                <Building className="h-4.5 w-4.5 text-primary-500" />
                <span>Business Information</span>
              </h4>
              
              <form onSubmit={handleSubmitB(handleBusinessSubmit)} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-500 uppercase mb-1">Business Name</label>
                    <input type="text" {...registerB('business_name')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                    {errorsB.business_name && <p className="text-red-400 mt-1">{errorsB.business_name.message}</p>}
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-500 uppercase mb-1">Tel Number</label>
                    <input type="text" {...registerB('business_phone')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-500 uppercase mb-1">VAT/Tax Rate (%)</label>
                    <input type="number" step="0.01" {...registerB('tax_rate')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                    {errorsB.tax_rate && <p className="text-red-400 mt-1">{errorsB.tax_rate.message}</p>}
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-500 uppercase mb-1">Currency Code</label>
                    <input type="text" {...registerB('currency')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" placeholder="e.g. USD, EUR, INR" />
                    {errorsB.currency && <p className="text-red-400 mt-1">{errorsB.currency.message}</p>}
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-500 uppercase mb-1">Receipt Billing Address</label>
                  <textarea rows={2} {...registerB('business_address')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-xl bg-primary-500 px-5 py-2.5 font-semibold text-white shadow-lg shadow-primary-500/20 hover:bg-primary-600 transition-all cursor-pointer"
                  >
                    Save Business Details
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Profile details */}
          <div className="glass rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
              <User className="h-4.5 w-4.5 text-primary-500" />
              <span>Personal Profile</span>
            </h4>
            
            <form onSubmit={handleSubmitP(handleProfileSubmit)} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-500 uppercase mb-1">Full Name</label>
                  <input type="text" {...registerP('name')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                  {errorsP.name && <p className="text-red-400 mt-1">{errorsP.name.message}</p>}
                </div>
                <div>
                  <label className="block font-semibold text-slate-500 uppercase mb-1">Email Address</label>
                  <input type="email" {...registerP('email')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                  {errorsP.email && <p className="text-red-400 mt-1">{errorsP.email.message}</p>}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-500 uppercase mb-1">Account Role</label>
                <input type="text" value={user?.role || ''} disabled className="w-full bg-slate-100 border border-slate-200 rounded-xl p-2.5 text-sm text-slate-400 capitalize cursor-not-allowed" />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="rounded-xl bg-primary-500 px-5 py-2.5 font-semibold text-white shadow-lg shadow-primary-500/20 hover:bg-primary-600 transition-all cursor-pointer"
                >
                  Save Profile Info
                </button>
              </div>
            </form>
          </div>

          {/* Change password */}
          <div className="glass rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
              <Key className="h-4.5 w-4.5 text-primary-500" />
              <span>Change Password</span>
            </h4>
            
            <form onSubmit={handleSubmitW(handlePasswordSubmit)} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-500 uppercase mb-1">Current Password</label>
                <input type="password" placeholder="••••••••" {...registerW('current_password')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                {errorsW.current_password && <p className="text-red-400 mt-1">{errorsW.current_password.message}</p>}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-500 uppercase mb-1">New Password</label>
                  <input type="password" placeholder="••••••••" {...registerW('new_password')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                  {errorsW.new_password && <p className="text-red-400 mt-1">{errorsW.new_password.message}</p>}
                </div>
                <div>
                  <label className="block font-semibold text-slate-500 uppercase mb-1">Confirm New Password</label>
                  <input type="password" placeholder="••••••••" {...registerW('confirm_password')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                  {errorsW.confirm_password && <p className="text-red-400 mt-1">{errorsW.confirm_password.message}</p>}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="rounded-xl bg-primary-500 px-5 py-2.5 font-semibold text-white shadow-lg shadow-primary-500/20 hover:bg-primary-600 transition-all cursor-pointer"
                >
                  Change Password
                </button>
              </div>
            </form>
          </div>

        </div>
      </div>

    </div>
  );
};

export default Settings;
