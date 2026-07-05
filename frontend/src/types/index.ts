export type UserRole = 'admin' | 'cashier';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  role: UserRole;
  user: User;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode?: string;
  description?: string;
  price: number;
  cost_price: number;
  stock: number;
  low_stock_threshold: number;
  category_id?: string;
  category?: Category;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  order_id: string;
  payment_method: 'cash' | 'card' | 'mobile_wallet';
  amount_paid: number;
  change_amount: number;
  created_at: string;
}

export interface OrderItem {
  id: string;
  product_id: string;
  product?: {
    id: string;
    name: string;
    sku: string;
    price: number;
  };
  quantity: number;
  unit_price: number;
  subtotal: number;
  discount_amount: number;
  total: number;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  customer_id?: string;
  customer?: Customer;
  user_id: string;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  discount_amount: number;
  total: number;
  status: 'completed' | 'refunded';
  items: OrderItem[];
  payments: Payment[];
  created_at: string;
  updated_at: string;
}

export interface InventoryLog {
  id: string;
  product_id: string;
  product?: {
    id: string;
    name: string;
    sku: string;
    stock: number;
  };
  change_quantity: number;
  previous_stock: number;
  new_stock: number;
  type: 'order_sale' | 'stock_adjustment' | 'stock_refund' | 'new_product' | 'stock_inflow';
  reason?: string;
  user_id?: string;
  user?: User;
  created_at: string;
}

export interface Settings {
  id: string;
  business_name: string;
  business_address?: string;
  business_phone?: string;
  tax_rate: number;
  currency: string;
  created_at: string;
  updated_at: string;
}

// Dashboard statistics interface
export interface DashboardStats {
  today_revenue: number;
  today_orders: number;
  today_profit: number;
  monthly_revenue: number;
  monthly_profit: number;
  low_stock_count: number;
  recent_sales: Order[];
  top_products: {
    product_id: string;
    name: string;
    sku: string;
    total_quantity: number;
    total_revenue: number;
  }[];
}

// Chart series interface
export interface SalesChartData {
  period: string;
  revenue: number;
  orders_count: number;
}

export interface ChangePassword {
  current_password: string;
  new_password: string;
}

// Dummy runtime exports to satisfy browser ES module imports for type-only declarations
export const User = {};
export const TokenResponse = {};
export const Category = {};
export const Product = {};
export const Customer = {};
export const Payment = {};
export const OrderItem = {};
export const Order = {};
export const InventoryLog = {};
export const Settings = {};
export const DashboardStats = {};
export const SalesChartData = {};
export const ChangePassword = {};
export const UserRole = {};
