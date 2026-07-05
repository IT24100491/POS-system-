import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productsService } from '../services/products';
import { inventoryService } from '../services/inventory';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { 
  Boxes, 
  AlertTriangle, 
  History,
  X,
  Plus,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Form validation schema
const adjustmentSchema = z.object({
  product_id: z.string().min(1, 'Please select a product'),
  quantity: z.preprocess((val) => Number(val), z.number().refine(n => n !== 0, 'Adjustment amount cannot be zero')),
  reason: z.string().min(3, 'Reason must be at least 3 characters'),
});

type AdjustmentFormType = z.infer<typeof adjustmentSchema>;

const Inventory: React.FC = () => {
  const queryClient = useQueryClient();
  const [adjustmentModalOpen, setAdjustmentModalOpen] = useState(false);

  // Queries
  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ['inventoryProducts'],
    // Fetch all products (inactive included to adjust stock if needed, but active is standard)
    queryFn: () => productsService.getProducts(),
  });

  const { data: logs, isLoading: logsLoading } = useQuery({
    queryKey: ['inventoryLogs'],
    queryFn: () => inventoryService.getLogs({ limit: 100 }),
  });

  // Filter low stock products
  const lowStockProducts = products?.filter(p => p.stock <= p.low_stock_threshold && p.is_active) || [];

  // Form setup
  const { register, handleSubmit, reset, formState: { errors } } = useForm<AdjustmentFormType>({
    resolver: zodResolver(adjustmentSchema),
  });

  // Mutation
  const adjustStockMutation = useMutation({
    mutationFn: inventoryService.adjustStock,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventoryProducts'] });
      queryClient.invalidateQueries({ queryKey: ['inventoryLogs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
      setAdjustmentModalOpen(false);
      reset();
    },
    onError: (err: any) => {
      alert(err.response?.data?.detail || 'Stock adjustment failed');
    }
  });

  const handleAdjustSubmit = (data: AdjustmentFormType) => {
    adjustStockMutation.mutate(data);
  };

  return (
    <div className="space-y-8 select-none font-sans">
      
      {/* Low stock indicators banner */}
      {lowStockProducts.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start space-x-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 p-5 text-sm text-amber-800"
        >
          <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold">Low Stock Warnings</h4>
            <p className="text-xs text-amber-700 mt-1">
              There are {lowStockProducts.length} items that have dropped below their designated restocking thresholds.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {lowStockProducts.map(p => (
                <span key={p.id} className="inline-flex items-center rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-amber-800 border border-amber-200">
                  {p.name} ({p.stock} left)
                </span>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* Primary stock lists & adjustment controls */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Current Stocks lists */}
        <div className="lg:col-span-2 glass rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-800">Current Stock Inventory</h3>
              <p className="text-xs text-slate-400">Review stock counts and low thresholds</p>
            </div>
            
            <button
              onClick={() => setAdjustmentModalOpen(true)}
              className="flex items-center space-x-1.5 rounded-xl bg-primary-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-primary-500/20 hover:bg-primary-600 transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Adjust Stock</span>
            </button>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full border-collapse text-left text-sm text-slate-500">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3.5">SKU</th>
                  <th className="px-6 py-3.5">Product Name</th>
                  <th className="px-6 py-3.5">Category</th>
                  <th className="px-6 py-3.5">Current Stock</th>
                  <th className="px-6 py-3.5">Restock Alert Threshold</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {productsLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-16"></div></td>
                      <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-36"></div></td>
                      <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-20"></div></td>
                      <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-12"></div></td>
                      <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-12"></div></td>
                    </tr>
                  ))
                ) : products && products.length > 0 ? (
                  products.map(p => {
                    const isLow = p.stock <= p.low_stock_threshold;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 font-semibold text-slate-800">{p.sku}</td>
                        <td className="px-6 py-4 font-medium text-slate-700 truncate max-w-xs">{p.name}</td>
                        <td className="px-6 py-4 text-slate-500">{p.category?.name || 'Uncategorized'}</td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center space-x-1.5 font-bold ${
                            isLow ? 'text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-100' : 'text-slate-700'
                          }`}>
                            <span>{p.stock}</span>
                            {isLow && <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-semibold text-slate-400">{p.low_stock_threshold} units</td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-slate-400 font-medium">No items found in stock ledger.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Stock Log History (Right) */}
        <div className="glass rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-800">Inventory Logs</h3>
            <p className="text-xs text-slate-400">Full audit log of warehouse adjustments</p>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 max-h-[420px] pr-1">
            {logsLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-100"></div>
              ))
            ) : logs && logs.length > 0 ? (
              logs.map(log => {
                const isAdd = log.change_quantity > 0;
                return (
                  <div key={log.id} className="p-3 border border-slate-100 rounded-xl bg-slate-50/50 hover:bg-slate-50 transition-all flex justify-between items-start gap-4">
                    <div className="min-w-0 space-y-1">
                      <h5 className="text-xs font-semibold text-slate-800 truncate">{log.product?.name}</h5>
                      <p className="text-[10px] text-slate-500 font-medium truncate italic">Reason: {log.reason || 'None provided'}</p>
                      <div className="flex items-center space-x-1.5 text-[9px] text-slate-400">
                        <span className="capitalize">{log.type.replace('_', ' ')}</span>
                        <span>•</span>
                        <span>{new Date(log.created_at).toLocaleDateString()}</span>
                        <span>•</span>
                        <span className="font-semibold">{log.user?.name || 'System'}</span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className={`inline-flex items-center text-xs font-bold ${isAdd ? 'text-emerald-600' : 'text-rose-500'}`}>
                        {isAdd ? '+' : ''}{log.change_quantity}
                      </span>
                      <p className="text-[9px] text-slate-400 mt-1 font-medium">{log.previous_stock} → {log.new_stock}</p>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-400 py-20 text-center">
                <History className="h-10 w-10 opacity-50 mb-2" />
                <span className="text-xs font-medium">No adjustment entries yet</span>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Adjustment Form Modal */}
      <AnimatePresence>
        {adjustmentModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-md p-6 border border-slate-200 shadow-2xl relative"
            >
              <button 
                onClick={() => setAdjustmentModalOpen(false)}
                className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>

              <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">Adjust Product Stock</h3>

              <form onSubmit={handleSubmit(handleAdjustSubmit)} className="space-y-4 my-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-500 uppercase mb-1">Select Product</label>
                  <select {...register('product_id')} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm">
                    <option value="">Choose item...</option>
                    {products?.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} (SKU: {p.sku} | Current: {p.stock})
                      </option>
                    ))}
                  </select>
                  {errors.product_id && <p className="text-red-400 mt-1">{errors.product_id.message}</p>}
                </div>

                <div>
                  <label className="block font-semibold text-slate-500 uppercase mb-1">Adjustment Quantity</label>
                  <input 
                    type="number" 
                    placeholder="e.g. 10 to restock, -5 to write-off damage"
                    {...register('quantity')} 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" 
                  />
                  {errors.quantity && <p className="text-red-400 mt-1">{errors.quantity.message}</p>}
                </div>

                <div>
                  <label className="block font-semibold text-slate-500 uppercase mb-1">Reason for adjustment</label>
                  <textarea 
                    rows={2} 
                    placeholder="e.g. Warehouse restock cargo arrival, damaged item scrap, counting audit correction"
                    {...register('reason')} 
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-sm" 
                  />
                  {errors.reason && <p className="text-red-400 mt-1">{errors.reason.message}</p>}
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setAdjustmentModalOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 font-semibold text-slate-500 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={adjustStockMutation.isPending}
                    className="rounded-xl bg-primary-500 px-5 py-2.5 font-semibold text-white shadow-lg hover:bg-primary-600 cursor-pointer"
                  >
                    {adjustStockMutation.isPending ? (
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white"></div>
                    ) : (
                      'Save Adjustment'
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Inventory;
