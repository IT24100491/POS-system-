import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customersService } from '../services/customers';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { 
  Users, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  History,
  X,
  Calendar,
  DollarSign
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Form validation schema
const customerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  phone: z.string().optional().or(z.literal('')),
  address: z.string().optional().or(z.literal('')),
});

type CustomerFormType = z.infer<typeof customerSchema>;

const Customers: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modals
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [activeHistoryCust, setActiveHistoryCust] = useState<any | null>(null);

  // Queries
  const { data: customers, isLoading: customersLoading } = useQuery({
    queryKey: ['customers', searchTerm],
    queryFn: () => customersService.getCustomers(searchTerm),
  });

  const { data: purchaseHistory, isLoading: historyLoading } = useQuery({
    queryKey: ['customerHistory', activeHistoryCust?.id],
    queryFn: () => customersService.getCustomerHistory(activeHistoryCust.id),
    enabled: !!activeHistoryCust,
  });

  // Forms setup
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<CustomerFormType>({
    resolver: zodResolver(customerSchema),
  });

  // Mutations
  const createCustomerMutation = useMutation({
    mutationFn: customersService.createCustomer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setCustomerModalOpen(false);
      reset();
    },
    onError: (err: any) => alert(err.response?.data?.detail || 'Creation failed')
  });

  const updateCustomerMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => customersService.updateCustomer(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setCustomerModalOpen(false);
      setSelectedCustomer(null);
      reset();
    },
    onError: (err: any) => alert(err.response?.data?.detail || 'Update failed')
  });

  const deleteCustomerMutation = useMutation({
    mutationFn: customersService.deleteCustomer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
    onError: (err: any) => alert(err.response?.data?.detail || 'Delete failed')
  });

  // Actions
  const openAddCustomer = () => {
    setSelectedCustomer(null);
    reset();
    setCustomerModalOpen(true);
  };

  const openEditCustomer = (cust: any) => {
    setSelectedCustomer(cust);
    setValue('name', cust.name);
    setValue('email', cust.email || '');
    setValue('phone', cust.phone || '');
    setValue('address', cust.address || '');
    setCustomerModalOpen(true);
  };

  const openHistoryDrawer = (cust: any) => {
    setActiveHistoryCust(cust);
    setHistoryDrawerOpen(true);
  };

  const handleCustomerSubmit = (data: CustomerFormType) => {
    const formattedData = {
      ...data,
      email: data.email === '' ? null : data.email,
      phone: data.phone === '' ? null : data.phone,
      address: data.address === '' ? null : data.address,
    };
    
    if (selectedCustomer) {
      updateCustomerMutation.mutate({ id: selectedCustomer.id, data: formattedData });
    } else {
      createCustomerMutation.mutate(formattedData);
    }
  };

  const handleDeleteCustomer = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete customer "${name}"?`)) {
      deleteCustomerMutation.mutate(id);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  return (
    <div className="space-y-6 select-none font-sans">
      
      {/* Header controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search customers by name, phone, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white border border-slate-200 focus:border-primary-500 rounded-xl py-2 pl-10 pr-4 text-sm outline-none"
          />
        </div>
        
        <button
          onClick={openAddCustomer}
          className="flex items-center space-x-1.5 rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary-500/20 hover:bg-primary-600 cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add Customer</span>
        </button>
      </div>

      {/* Customer Listing Grid */}
      <div className="glass rounded-2xl p-6 shadow-sm border border-slate-200">
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full border-collapse text-left text-sm text-slate-500">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-6 py-3.5">Customer Name</th>
                <th className="px-6 py-3.5">Email Address</th>
                <th className="px-6 py-3.5">Phone Number</th>
                <th className="px-6 py-3.5">Street Address</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {customersLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-1/3"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-1/2"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-1/4"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-1/2"></div></td>
                    <td className="px-6 py-4 text-right"><div className="h-4 bg-slate-200 rounded w-16 ml-auto"></div></td>
                  </tr>
                ))
              ) : customers && customers.length > 0 ? (
                customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-slate-800">{c.name}</td>
                    <td className="px-6 py-4">{c.email || <span className="text-slate-400">None</span>}</td>
                    <td className="px-6 py-4 font-medium text-slate-600">{c.phone || <span className="text-slate-400">None</span>}</td>
                    <td className="px-6 py-4 text-slate-400 max-w-xs truncate">{c.address || <span className="text-slate-400">None</span>}</td>
                    <td className="px-6 py-4 text-right space-x-1.5 shrink-0">
                      <button onClick={() => openHistoryDrawer(c)} className="p-1.5 text-slate-400 hover:text-primary-500 hover:bg-slate-50 rounded-lg" title="Purchase History">
                        <History className="h-4 w-4" />
                      </button>
                      <button onClick={() => openEditCustomer(c)} className="p-1.5 text-slate-400 hover:text-primary-500 hover:bg-slate-50 rounded-lg">
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleDeleteCustomer(c.id, c.name)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-slate-50 rounded-lg">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-400 font-medium">No customers registered yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Form Modal */}
      <AnimatePresence>
        {customerModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-md p-6 border border-slate-200 shadow-2xl relative"
            >
              <button 
                onClick={() => setCustomerModalOpen(false)}
                className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>

              <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
                {selectedCustomer ? 'Update Customer Profile' : 'Register Loyalty Customer'}
              </h3>

              <form onSubmit={handleSubmit(handleCustomerSubmit)} className="space-y-4 my-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-500 uppercase mb-1">Customer Name</label>
                  <input type="text" {...register('name')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" />
                  {errors.name && <p className="text-red-400 mt-1">{errors.name.message}</p>}
                </div>

                <div>
                  <label className="block font-semibold text-slate-500 uppercase mb-1">Email Address</label>
                  <input type="email" {...register('email')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" placeholder="e.g. name@domain.com" />
                  {errors.email && <p className="text-red-400 mt-1">{errors.email.message}</p>}
                </div>

                <div>
                  <label className="block font-semibold text-slate-500 uppercase mb-1">Phone Number</label>
                  <input type="text" {...register('phone')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" placeholder="e.g. +1 (555) 012-3456" />
                </div>

                <div>
                  <label className="block font-semibold text-slate-500 uppercase mb-1">Street Address</label>
                  <textarea rows={2} {...register('address')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" placeholder="Physical address for receipt billing" />
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setCustomerModalOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 font-semibold text-slate-500 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-primary-500 px-5 py-2.5 font-semibold text-white shadow-lg hover:bg-primary-600 cursor-pointer"
                  >
                    {selectedCustomer ? 'Update Profile' : 'Register Customer'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Customer Purchase History Side Drawer */}
      <AnimatePresence>
        {historyDrawerOpen && activeHistoryCust && (
          <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="bg-white w-full max-w-md h-full shadow-2xl border-l border-slate-200 p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-slate-900">Purchase History</h3>
                    <p className="text-xs text-primary-500 font-semibold truncate">{activeHistoryCust.name}</p>
                  </div>
                  <button onClick={() => setHistoryDrawerOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* List container */}
                <div className="my-6 space-y-4 overflow-y-auto max-h-[70vh] pr-1">
                  {historyLoading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-100"></div>
                    ))
                  ) : purchaseHistory && purchaseHistory.length > 0 ? (
                    purchaseHistory.map((order: any) => (
                      <div key={order.id} className="p-3 border border-slate-200 rounded-xl bg-slate-50 hover:bg-slate-100/50 transition-all flex justify-between items-start gap-4">
                        <div className="min-w-0 space-y-1">
                          <p className="text-xs font-bold text-slate-800">{order.order_number}</p>
                          <div className="flex items-center space-x-1.5 text-[10px] text-slate-400 font-semibold">
                            <span className="flex items-center"><Calendar className="h-3 w-3 mr-0.5" />{new Date(order.created_at).toLocaleDateString()}</span>
                            <span>•</span>
                            <span className="capitalize">{order.payments[0]?.payment_method.replace('_', ' ')}</span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-xs font-bold text-primary-500">{formatCurrency(order.total)}</span>
                          <p className="text-[9px] text-slate-400 capitalize mt-0.5">{order.status}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-400 py-20 text-center">
                      <Users className="h-10 w-10 opacity-50 mb-2" />
                      <span className="text-xs font-medium">No purchases recorded yet.</span>
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={() => setHistoryDrawerOpen(false)}
                className="w-full rounded-xl border border-slate-200 py-3 text-xs font-semibold text-slate-500 hover:bg-slate-50"
              >
                Close History
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Customers;
