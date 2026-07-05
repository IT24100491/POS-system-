import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productsService } from '../services/products';
import { customersService } from '../services/customers';
import { ordersService } from '../services/orders';
import { settingsService } from '../services/settings';
import { useAuth } from '../context/AuthContext';
import { Product, Customer } from '../types';
import { 
  Search, 
  ShoppingCart, 
  Trash2, 
  User, 
  Percent, 
  DollarSign, 
  CreditCard, 
  Wallet,
  Printer, 
  Minus, 
  Plus, 
  X,
  CheckCircle,
  Sparkles,
  Package
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface CartItem {
  product: Product;
  quantity: number;
}

const POS: React.FC = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  // States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState<number>(0);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'mobile_wallet'>('cash');
  const [amountPaid, setAmountPaid] = useState<string>('');
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [lastCreatedOrder, setLastCreatedOrder] = useState<any>(null);

  // Queries
  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ['posProducts', searchTerm, selectedCategory],
    queryFn: () => productsService.getProducts({ query: searchTerm, category_id: selectedCategory, is_active: true }),
  });

  const { data: categories } = useQuery({
    queryKey: ['posCategories'],
    queryFn: productsService.getCategories,
  });

  const { data: customers } = useQuery({
    queryKey: ['posCustomers', customerSearch],
    queryFn: () => customersService.getCustomers(customerSearch),
  });

  const { data: settings } = useQuery({
    queryKey: ['posSettings'],
    queryFn: settingsService.getSettings,
  });

  // Automatically sync amountPaid with total for non-cash methods
  const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const taxRate = settings?.tax_rate || 0;
  const taxAmount = (subtotal - discount) * (taxRate / 100);
  const total = Math.max(0, subtotal - discount + taxAmount);

  useEffect(() => {
    if (paymentMethod !== 'cash') {
      setAmountPaid(total.toFixed(2));
    } else {
      setAmountPaid('');
    }
  }, [paymentMethod, total]);

  // Cart operations
  const addToCart = (product: Product) => {
    const existing = cart.find(item => item.product.id === product.id);
    if (existing) {
      if (existing.quantity >= product.stock) {
        alert(`Cannot add more. Only ${product.stock} units in stock.`);
        return;
      }
      setCart(cart.map(item => 
        item.product.id === product.id 
          ? { ...item, quantity: item.quantity + 1 } 
          : item
      ));
    } else {
      if (product.stock < 1) {
        alert('Product is out of stock.');
        return;
      }
      setCart([...cart, { product, quantity: 1 }]);
    }
  };

  const updateCartQty = (productId: string, qty: number) => {
    const item = cart.find(i => i.product.id === productId);
    if (!item) return;

    if (qty > item.product.stock) {
      alert(`Cannot set quantity to ${qty}. Only ${item.product.stock} units in stock.`);
      return;
    }

    if (qty <= 0) {
      removeFromCart(productId);
    } else {
      setCart(cart.map(i => i.product.id === productId ? { ...i, quantity: qty } : i));
    }
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.product.id !== productId));
  };

  const clearSale = () => {
    setCart([]);
    setDiscount(0);
    setSelectedCustomer(null);
    setCustomerSearch('');
    setPaymentMethod('cash');
    setAmountPaid('');
  };

  // Checkout Mutation
  const checkoutMutation = useMutation({
    mutationFn: ordersService.createOrder,
    onSuccess: (data) => {
      setLastCreatedOrder(data);
      queryClient.invalidateQueries({ queryKey: ['posProducts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
      queryClient.invalidateQueries({ queryKey: ['salesChart'] });
      queryClient.invalidateQueries({ queryKey: ['reportStats'] });
      queryClient.invalidateQueries({ queryKey: ['reportChart'] });
      setCheckoutModalOpen(false);
      setReceiptModalOpen(true);
      clearSale();
    },
    onError: (err: any) => {
      alert(err.response?.data?.detail || 'Checkout failed.');
    }
  });

  const handleCheckout = () => {
    if (cart.length === 0) return;
    setCheckoutModalOpen(true);
  };

  const submitCheckout = () => {
    const paidNum = parseFloat(amountPaid) || 0;
    if (paidNum < total) {
      alert(`Insufficient payment amount. Paid: ${paidNum} (raw: "${amountPaid}"), Total: ${total}`);
      return;
    }

    const payload = {
      customer_id: selectedCustomer?.id || null,
      items: cart.map(item => ({
        product_id: item.product.id,
        quantity: item.quantity,
        unit_price: item.product.price,
        discount_amount: 0 // Can expand later
      })),
      subtotal: subtotal,
      tax_rate: taxRate,
      tax_amount: taxAmount,
      discount_amount: discount,
      total: total,
      payment_method: paymentMethod,
      amount_paid: paidNum,
      change_amount: Math.max(0, paidNum - total)
    };

    checkoutMutation.mutate(payload);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  const calculatedChange = Math.max(0, (parseFloat(amountPaid) || 0) - total);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-8.5rem)] overflow-hidden select-none font-sans">
      
      {/* Product Grid Area (Left) */}
      <div className="lg:col-span-2 flex flex-col space-y-4 overflow-hidden h-full">
        {/* Search and category filters */}
        <div className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-2xl border border-slate-200">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search products by name, SKU, or scan barcode..."
              className="w-full bg-slate-50 border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 rounded-xl py-2.5 pl-10 pr-4 text-sm placeholder-slate-400 outline-none transition-all"
            />
          </div>
          
          <select
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className="bg-slate-50 border border-slate-200 focus:border-primary-500 rounded-xl px-4 py-2.5 text-sm text-slate-600 outline-none cursor-pointer"
          >
            <option value="">All Categories</option>
            {categories?.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        {/* Product Cards Container */}
        <div className="flex-1 overflow-y-auto pr-1">
          {productsLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-44 animate-pulse rounded-2xl bg-white border border-slate-200 p-4 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="h-4 w-2/3 bg-slate-200 rounded"></div>
                    <div className="h-3 w-1/2 bg-slate-200 rounded"></div>
                  </div>
                  <div className="h-8 w-full bg-slate-200 rounded-lg"></div>
                </div>
              ))}
            </div>
          ) : products && products.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {products.map(p => {
                const isOutOfStock = p.stock <= 0;
                const isLowStock = p.stock <= p.low_stock_threshold;
                return (
                  <motion.div
                    key={p.id}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => !isOutOfStock && addToCart(p)}
                    className={`glass rounded-2xl border transition-all cursor-pointer flex flex-col justify-between overflow-hidden h-56 group ${
                      isOutOfStock 
                        ? 'opacity-60 border-slate-200 pointer-events-none' 
                        : 'border-slate-200 hover:border-primary-400 hover:shadow-md'
                    }`}
                  >
                    {/* Product Image */}
                    <div className="h-28 w-full bg-slate-50 border-b border-slate-100 overflow-hidden flex items-center justify-center relative shrink-0">
                      {p.image_url ? (
                        <img src={p.image_url} alt={p.name} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <Package className="h-8 w-8 text-slate-300" />
                      )}
                      
                      {/* Badges on top of image */}
                      <div className="absolute top-2 right-2">
                        {isOutOfStock ? (
                          <span className="rounded-full bg-red-500 px-2 py-0.5 text-[8px] font-bold text-white uppercase shadow-sm">
                            Out of Stock
                          </span>
                        ) : isLowStock ? (
                          <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[8px] font-bold text-white uppercase shadow-sm">
                            Low Stock: {p.stock}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="p-3 flex flex-col justify-between flex-1 min-w-0">
                      <div className="min-w-0">
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider truncate">{p.sku}</span>
                          {!isOutOfStock && !isLowStock && (
                            <span className="text-[9px] font-bold text-emerald-600">
                              Stock: {p.stock}
                            </span>
                          )}
                        </div>
                        <h4 className="mt-0.5 text-xs font-semibold text-slate-800 line-clamp-1 group-hover:text-primary-500 transition-colors">
                          {p.name}
                        </h4>
                      </div>
                      
                      <div className="flex items-center justify-between border-t border-slate-100 pt-2 mt-1.5 shrink-0">
                        <span className="text-xs font-black text-slate-900">{formatCurrency(p.price)}</span>
                        <button 
                          disabled={isOutOfStock}
                          className="rounded-lg bg-primary-50 px-2.5 py-1 text-[10px] font-bold text-primary-500 group-hover:bg-primary-500 group-hover:text-white transition-colors"
                        >
                          Add +
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400 bg-white border border-slate-200 rounded-3xl">
              <Search className="h-12 w-12 opacity-50 mb-3" />
              <h3 className="font-semibold text-slate-800">No products found</h3>
              <p className="text-xs mt-1">Try refining your search term or category filter.</p>
            </div>
          )}
        </div>
      </div>

      {/* Cart and Bill Summary (Right) */}
      <div className="glass rounded-3xl border border-slate-200 flex flex-col overflow-hidden h-full">
        {/* Customer selection */}
        <div className="p-4 border-b border-slate-200 bg-white/40">
          <div className="relative">
            {selectedCustomer ? (
              <div className="flex items-center justify-between bg-primary-50 border border-primary-200 rounded-xl px-4 py-2.5 text-sm text-primary-700">
                <div className="flex items-center space-x-2 truncate">
                  <User className="h-4.5 w-4.5" />
                  <span className="font-semibold truncate">{selectedCustomer.name}</span>
                </div>
                <button onClick={() => setSelectedCustomer(null)} className="text-primary-500 hover:text-primary-800">
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>
            ) : (
              <div>
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  <User className="h-4.5 w-4.5" />
                </span>
                <input
                  type="text"
                  placeholder="Search loyalty customer..."
                  value={customerSearch}
                  onChange={e => setCustomerSearch(e.target.value)}
                  className="w-full bg-white border border-slate-200 focus:border-primary-500 rounded-xl py-2 pl-10 pr-4 text-xs outline-none"
                />
                
                {/* Search Dropdown */}
                {customerSearch && customers && customers.length > 0 && (
                  <div className="absolute left-0 right-0 mt-2 z-10 bg-white border border-slate-200 rounded-xl shadow-lg max-h-40 overflow-y-auto">
                    {customers.map(c => (
                      <button
                        key={c.id}
                        onClick={() => {
                          setSelectedCustomer(c);
                          setCustomerSearch('');
                        }}
                        className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 border-b border-slate-100 last:border-b-0"
                      >
                        <p className="font-semibold">{c.name}</p>
                        <p className="text-[10px] text-slate-400">{c.phone || c.email || 'No contact details'}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Cart Item List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cart.length > 0 ? (
            cart.map(item => (
              <div key={item.product.id} className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200 shadow-sm">
                <div className="min-w-0 flex-1 pr-3">
                  <h5 className="text-xs font-semibold text-slate-800 truncate">{item.product.name}</h5>
                  <p className="text-[10px] text-slate-400">{formatCurrency(item.product.price)} / unit</p>
                </div>
                
                <div className="flex items-center space-x-3 shrink-0">
                  {/* Quantity adjustment */}
                  <div className="flex items-center bg-slate-100 rounded-lg p-0.5">
                    <button 
                      onClick={() => updateCartQty(item.product.id, item.quantity - 1)}
                      className="p-1 hover:bg-white rounded text-slate-500 transition-colors"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="px-2 text-xs font-semibold text-slate-700 w-6 text-center">{item.quantity}</span>
                    <button 
                      onClick={() => updateCartQty(item.product.id, item.quantity + 1)}
                      className="p-1 hover:bg-white rounded text-slate-500 transition-colors"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  
                  <span className="text-xs font-bold text-slate-800 w-16 text-right">
                    {formatCurrency(item.product.price * item.quantity)}
                  </span>
                  
                  <button 
                    onClick={() => removeFromCart(item.product.id)}
                    className="p-1.5 text-slate-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <ShoppingCart className="h-10 w-10 mb-2 opacity-50" />
              <span className="text-xs font-medium">Cart is empty</span>
            </div>
          )}
        </div>

        {/* Calculations and Actions */}
        <div className="p-4 border-t border-slate-200 bg-white space-y-3 shrink-0">
          <div className="space-y-1.5 border-b border-slate-100 pb-3 text-xs text-slate-500">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-semibold text-slate-800">{formatCurrency(subtotal)}</span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="flex items-center space-x-1">
                <span>Discount</span>
                <Percent className="h-3 w-3 text-slate-400" />
              </span>
              <input 
                type="number" 
                value={discount || ''} 
                onChange={e => setDiscount(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-20 text-right bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-xs text-slate-800 font-semibold"
                placeholder="0.00"
              />
            </div>
            
            <div className="flex justify-between">
              <span>Tax ({taxRate}%)</span>
              <span className="font-semibold text-slate-800">{formatCurrency(taxAmount)}</span>
            </div>
          </div>

          <div className="flex justify-between text-base font-bold text-slate-900 py-1">
            <span>Total Payable</span>
            <span className="text-lg text-primary-500">{formatCurrency(total)}</span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              onClick={clearSale}
              disabled={cart.length === 0}
              className="rounded-xl border border-slate-200 py-3 text-xs font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-800 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
            >
              Clear Sale
            </button>
            <button
              onClick={handleCheckout}
              disabled={cart.length === 0}
              className="rounded-xl bg-primary-500 py-3 text-xs font-semibold text-white shadow-lg shadow-primary-500/20 hover:bg-primary-600 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
            >
              Checkout
            </button>
          </div>
        </div>
      </div>

      {/* Checkout Payment Modal */}
      <AnimatePresence>
        {checkoutModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-md p-6 border border-slate-200 shadow-2xl relative"
            >
              <button 
                onClick={() => setCheckoutModalOpen(false)}
                className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>

              <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">Complete Checkout</h3>
              
              <div className="my-5 space-y-4">
                <div className="flex justify-between text-sm bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <span className="font-semibold text-slate-500">Amount Due</span>
                  <span className="text-base font-bold text-slate-800">{formatCurrency(total)}</span>
                </div>

                {/* Payment Methods selector */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Payment Method</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'cash', name: 'Cash', icon: DollarSign },
                      { id: 'card', name: 'Card', icon: CreditCard },
                      { id: 'mobile_wallet', name: 'Wallet', icon: Wallet },
                    ].map(method => (
                      <button
                        key={method.id}
                        onClick={() => setPaymentMethod(method.id as any)}
                        className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                          paymentMethod === method.id 
                            ? 'border-primary-500 bg-primary-50 text-primary-500' 
                            : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        <method.icon className="h-5 w-5 mb-1" />
                        <span>{method.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cash Paid input */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    {paymentMethod === 'cash' ? 'Amount Received' : 'Transaction Amount'}
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">$</span>
                    <input
                      type="number"
                      step="0.01"
                      value={amountPaid}
                      onChange={e => setAmountPaid(e.target.value)}
                      placeholder="0.00"
                      className="w-full bg-slate-50 border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 rounded-xl py-3 pl-8 pr-4 text-sm font-semibold outline-none"
                    />
                  </div>
                </div>

                {paymentMethod === 'cash' && (
                  <div className="flex justify-between text-sm bg-amber-50/50 p-4 rounded-2xl border border-amber-100 text-amber-800">
                    <span className="font-semibold">Change to Return</span>
                    <span className="font-bold">{formatCurrency(calculatedChange)}</span>
                  </div>
                )}
              </div>

              <button
                onClick={submitCheckout}
                disabled={checkoutMutation.isPending}
                className="w-full flex items-center justify-center rounded-xl bg-primary-500 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-500/20 hover:bg-primary-600 transition-colors"
              >
                {checkoutMutation.isPending ? (
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-white"></div>
                ) : (
                  'Complete Sale'
                )}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Printable Receipt Modal */}
      <AnimatePresence>
        {receiptModalOpen && lastCreatedOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl w-full max-w-sm p-6 border border-slate-200 shadow-2xl relative flex flex-col h-[520px]"
            >
              <button 
                onClick={() => setReceiptModalOpen(false)}
                className="absolute right-4 top-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex flex-col items-center justify-center mb-4 mt-2">
                <CheckCircle className="h-10 w-10 text-emerald-500 mb-2" />
                <h3 className="text-base font-bold text-slate-900">Sale Completed</h3>
                <span className="text-[10px] text-slate-400">Order ID: {lastCreatedOrder.order_number}</span>
              </div>

              {/* Scrollable Receipt Preview */}
              <div className="flex-1 overflow-y-auto p-4 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50 mb-4 select-text">
                <div id="receipt-print-area" className="space-y-4">
                  {/* Receipt header */}
                  <div className="text-center space-y-1">
                    <h4 className="font-bold text-sm">{settings?.business_name || 'POS Depot'}</h4>
                    <p className="text-[10px] text-slate-500 whitespace-pre-line">{settings?.business_address}</p>
                    <p className="text-[10px] text-slate-500">Tel: {settings?.business_phone}</p>
                  </div>
                  
                  <hr className="border-dashed border-slate-200" />
                  
                  {/* Receipt meta */}
                  <div className="text-[10px] text-slate-500 space-y-0.5">
                    <div className="flex justify-between">
                      <span>Receipt:</span>
                      <span>{lastCreatedOrder.order_number}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Cashier:</span>
                      <span>{user?.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Date:</span>
                      <span>{new Date(lastCreatedOrder.created_at).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Customer:</span>
                      <span>{lastCreatedOrder.customer ? lastCreatedOrder.customer.name : 'Walk-in'}</span>
                    </div>
                  </div>

                  <hr className="border-dashed border-slate-200" />

                  {/* Receipt items */}
                  <div className="text-[10px] space-y-1.5">
                    {lastCreatedOrder.items.map((item: any) => (
                      <div key={item.id} className="flex justify-between">
                        <div className="pr-4">
                          <p className="font-semibold text-slate-800">{item.product?.name}</p>
                          <span className="text-[8px] text-slate-400">{item.quantity} x {formatCurrency(item.unit_price)}</span>
                        </div>
                        <span className="font-semibold shrink-0">{formatCurrency(item.total)}</span>
                      </div>
                    ))}
                  </div>

                  <hr className="border-dashed border-slate-200" />

                  {/* Receipt totals */}
                  <div className="text-[10px] space-y-1 text-slate-700">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>{formatCurrency(lastCreatedOrder.subtotal)}</span>
                    </div>
                    {lastCreatedOrder.discount_amount > 0 && (
                      <div className="flex justify-between text-red-500">
                        <span>Discount</span>
                        <span>-{formatCurrency(lastCreatedOrder.discount_amount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Tax ({lastCreatedOrder.tax_rate}%)</span>
                      <span>{formatCurrency(lastCreatedOrder.tax_amount)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1">
                      <span>Grand Total</span>
                      <span>{formatCurrency(lastCreatedOrder.total)}</span>
                    </div>
                    <div className="flex justify-between text-[8px] text-slate-400">
                      <span className="capitalize">Method: {lastCreatedOrder.payments[0]?.payment_method.replace('_', ' ')}</span>
                      <span>Paid: {formatCurrency(lastCreatedOrder.payments[0]?.amount_paid)}</span>
                    </div>
                    <div className="flex justify-between text-[8px] text-slate-400">
                      <span>Change Given:</span>
                      <span>{formatCurrency(lastCreatedOrder.payments[0]?.change_amount)}</span>
                    </div>
                  </div>

                  <div className="text-center text-[8px] text-slate-400 pt-4">
                    <p className="flex items-center justify-center gap-1 font-semibold text-primary-500">
                      <Sparkles className="h-3 w-3" />
                      <span>Thank you for shopping with us!</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 shrink-0">
                <button
                  onClick={() => setReceiptModalOpen(false)}
                  className="rounded-xl border border-slate-200 py-3 text-xs font-semibold text-slate-500 hover:bg-slate-50"
                >
                  Close Panel
                </button>
                <button
                  onClick={() => window.print()}
                  className="rounded-xl bg-primary-500 py-3 text-xs font-semibold text-white shadow-lg shadow-primary-500/20 hover:bg-primary-600 flex items-center justify-center space-x-1.5"
                >
                  <Printer className="h-4 w-4" />
                  <span>Print Receipt</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default POS;
