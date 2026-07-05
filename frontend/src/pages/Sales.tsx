import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersService } from '../services/orders';
import { useAuth } from '../context/AuthContext';
import { Order } from '../types';
import { 
  Search, 
  Receipt, 
  TrendingUp, 
  RotateCcw,
  X,
  Calendar,
  User,
  CreditCard,
  Printer
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Sales: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  // Modals
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Queries
  const { data: orders, isLoading: ordersLoading } = useQuery({
    queryKey: ['sales', searchTerm, statusFilter],
    queryFn: () => ordersService.getOrders({ query: searchTerm, status: statusFilter }),
  });

  // Refund Mutation
  const refundMutation = useMutation({
    mutationFn: ordersService.refundOrder,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['posProducts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
      // Update selected order view
      setSelectedOrder(data);
    },
    onError: (err: any) => {
      alert(err.response?.data?.detail || 'Refund failed');
    }
  });

  const handleRefund = (orderId: string, orderNo: string) => {
    if (confirm(`Are you sure you want to refund Order "${orderNo}"? This will return all items to active inventory.`)) {
      refundMutation.mutate(orderId);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  return (
    <div className="space-y-6 select-none font-sans">
      
      {/* Search and filters bar */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-2xl border border-slate-200">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search transactions by Order No, customer name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 focus:border-primary-500 rounded-xl py-2.5 pl-10 pr-4 text-sm outline-none"
          />
        </div>
        
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 focus:border-primary-500 rounded-xl px-4 py-2.5 text-sm text-slate-500 outline-none"
        >
          <option value="">All Statuses</option>
          <option value="completed">Completed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {/* Transaction Table */}
      <div className="glass rounded-2xl p-6 shadow-sm border border-slate-200">
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full border-collapse text-left text-sm text-slate-500">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-6 py-3.5">Order Number</th>
                <th className="px-6 py-3.5">Customer Name</th>
                <th className="px-6 py-3.5">Date</th>
                <th className="px-6 py-3.5">Items Count</th>
                <th className="px-6 py-3.5">Grand Total</th>
                <th className="px-6 py-3.5">Payment Method</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5 text-right">Receipt Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {ordersLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-28"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-24"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-20"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-8"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-16"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-16"></div></td>
                    <td className="px-6 py-4"><div className="h-4 bg-slate-200 rounded w-12"></div></td>
                    <td className="px-6 py-4 text-right"><div className="h-4 bg-slate-200 rounded w-8 ml-auto"></div></td>
                  </tr>
                ))
              ) : orders && orders.length > 0 ? (
                orders.map((order) => {
                  const itemsCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
                  const payMethod = order.payments[0]?.payment_method || 'cash';
                  return (
                    <tr key={order.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 font-semibold text-slate-800">{order.order_number}</td>
                      <td className="px-6 py-4 font-medium text-slate-700">{order.customer ? order.customer.name : 'Walk-in Customer'}</td>
                      <td className="px-6 py-4">{new Date(order.created_at).toLocaleDateString()}</td>
                      <td className="px-6 py-4 font-semibold text-slate-400">{itemsCount} units</td>
                      <td className="px-6 py-4 font-bold text-slate-800">{formatCurrency(order.total)}</td>
                      <td className="px-6 py-4 capitalize text-slate-500">{payMethod.replace('_', ' ')}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                          order.status === 'completed' 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                            : 'bg-red-50 text-red-700 border border-red-100'
                        }`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button 
                          onClick={() => setSelectedOrder(order)}
                          className="rounded-lg bg-slate-50 border border-slate-200 hover:bg-slate-100 text-xs font-semibold px-3 py-1.5 text-slate-600 transition-colors cursor-pointer"
                        >
                          Review Receipt
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-slate-400 font-medium">No sales matches your search parameters.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sale Detail Invoice Modal */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-lg p-6 border border-slate-200 shadow-2xl relative max-h-[90vh] overflow-y-auto"
            >
              <button 
                onClick={() => setSelectedOrder(null)}
                className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex items-center space-x-2.5 mb-4 border-b border-slate-100 pb-3">
                <Receipt className="h-6 w-6 text-primary-500" />
                <div>
                  <h3 className="text-base font-bold text-slate-900">Sale Details Invoice</h3>
                  <span className="text-xs text-slate-400">{selectedOrder.order_number}</span>
                </div>
              </div>

              {/* Meta details */}
              <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-100 mb-4 text-slate-500">
                <div className="space-y-1">
                  <p className="flex items-center"><Calendar className="h-3.5 w-3.5 mr-1.5 opacity-65" />Date: {new Date(selectedOrder.created_at).toLocaleString()}</p>
                  <p className="flex items-center"><User className="h-3.5 w-3.5 mr-1.5 opacity-65" />Customer: {selectedOrder.customer ? selectedOrder.customer.name : 'Walk-in'}</p>
                </div>
                <div className="space-y-1">
                  <p className="flex items-center"><CreditCard className="h-3.5 w-3.5 mr-1.5 opacity-65" />Payment: <span className="capitalize ml-1 font-semibold text-slate-700">{selectedOrder.payments[0]?.payment_method.replace('_', ' ')}</span></p>
                  <p>Status: <span className={`uppercase font-bold ${selectedOrder.status === 'completed' ? 'text-emerald-600' : 'text-red-500'}`}>{selectedOrder.status}</span></p>
                </div>
              </div>

              {/* Items details table */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Checkout Items</h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 font-semibold text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-2">Item Name</th>
                        <th className="px-4 py-2">Qty</th>
                        <th className="px-4 py-2 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {selectedOrder.items.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-3 font-medium text-slate-800">
                            <p>{item.product?.name || 'Deleted Product'}</p>
                            <p className="text-[9px] text-slate-400 font-normal">SKU: {item.product?.sku}</p>
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-500">{item.quantity}</td>
                          <td className="px-4 py-3 text-right font-semibold text-slate-800">{formatCurrency(item.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Totals panel */}
              <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-slate-700">{formatCurrency(selectedOrder.subtotal)}</span>
                </div>
                {selectedOrder.discount_amount > 0 && (
                  <div className="flex justify-between text-red-500">
                    <span>Discount</span>
                    <span>-{formatCurrency(selectedOrder.discount_amount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Tax ({selectedOrder.tax_rate}%)</span>
                  <span className="font-semibold text-slate-700">{formatCurrency(selectedOrder.tax_amount)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-slate-900 border-t border-slate-100 pt-2">
                  <span>Grand Total</span>
                  <span className="text-primary-500">{formatCurrency(selectedOrder.total)}</span>
                </div>
                
                {/* Cash Paid / Change Info */}
                <div className="flex justify-between text-[10px] text-slate-400 pt-1">
                  <span>Paid: {formatCurrency(selectedOrder.payments[0]?.amount_paid || 0)}</span>
                  <span>Change Given: {formatCurrency(selectedOrder.payments[0]?.change_amount || 0)}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-6 pt-4 border-t border-slate-100 flex gap-3">
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="flex-1 rounded-xl border border-slate-200 py-3 text-xs font-semibold text-slate-500 hover:bg-slate-50"
                >
                  Close View
                </button>
                {selectedOrder.status === 'completed' && (
                  <button
                    onClick={() => handleRefund(selectedOrder.id, selectedOrder.order_number)}
                    disabled={refundMutation.isPending}
                    className="flex-1 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 py-3 text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors disabled:opacity-50"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{refundMutation.isPending ? 'Refunding...' : 'Refund Order'}</span>
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Sales;
