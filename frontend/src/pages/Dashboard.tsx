import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsService } from '../services/reports';
import { 
  DollarSign, 
  ShoppingCart, 
  TrendingUp, 
  AlertTriangle,
  ArrowRight,
  Package
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const Dashboard: React.FC = () => {
  const [chartRange, setChartRange] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  // Fetch Stats
  const { data: stats, isLoading: statsLoading, error: statsError } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: reportsService.getStats,
    refetchInterval: 30000 // Poll every 30s
  });

  // Fetch Chart Data
  const { data: chartData, isLoading: chartLoading } = useQuery({
    queryKey: ['salesChart', chartRange],
    queryFn: () => reportsService.getChart(chartRange),
  });

  if (statsError) {
    return (
      <div className="flex h-96 items-center justify-center rounded-2xl bg-red-50/50 border border-red-100 p-8 text-center">
        <div className="max-w-md">
          <AlertTriangle className="mx-auto h-12 w-12 text-red-500" />
          <h3 className="mt-4 text-lg font-semibold text-slate-800">Error loading dashboard</h3>
          <p className="mt-2 text-sm text-slate-500">Could not retrieve stats. Verify that your API is running and database is active.</p>
        </div>
      </div>
    );
  }

  // Format currency
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  // SVG Chart rendering helper
  const renderAreaChart = () => {
    if (!chartData || chartData.length === 0) {
      return (
        <div className="flex h-64 items-center justify-center text-sm text-slate-400">
          No chart data available
        </div>
      );
    }

    const padding = 40;
    const chartHeight = 240;
    const chartWidth = 600;
    
    // Find min/max for scaling
    const maxVal = Math.max(...chartData.map(d => d.revenue), 100);
    
    // Calculate points
    const points = chartData.map((d, index) => {
      const x = padding + (index * (chartWidth - padding * 2)) / (chartData.length - 1 || 1);
      const y = chartHeight - padding - (d.revenue * (chartHeight - padding * 2)) / maxVal;
      return { x, y, label: d.period, value: d.revenue };
    });
    
    const pathD = points.reduce((acc, p, i) => {
      return i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
    }, '');

    // Area path closing back to x-axis
    const areaD = points.length > 0 
      ? `${pathD} L ${points[points.length - 1].x} ${chartHeight - padding} L ${points[0].x} ${chartHeight - padding} Z` 
      : '';

    return (
      <div className="relative w-full overflow-hidden">
        <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto overflow-visible">
          <defs>
            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
            const y = padding + ratio * (chartHeight - padding * 2);
            const val = maxVal * (1 - ratio);
            return (
              <g key={i} className="opacity-30">
                <line x1={padding} y1={y} x2={chartWidth - padding} y2={y} stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 4" />
                <text x={padding - 8} y={y + 4} textAnchor="end" className="text-[10px] font-medium fill-slate-400">
                  {Math.round(val)}
                </text>
              </g>
            );
          })}

          {/* Gradient Area */}
          <path d={areaD} fill="url(#chartGradient)" />

          {/* Area Stroke */}
          <path d={pathD} fill="none" stroke="#0284c7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

          {/* Data Points */}
          {points.map((p, i) => (
            <g key={i} className="group cursor-pointer">
              <circle cx={p.x} cy={p.y} r="4" fill="#ffffff" stroke="#0284c7" strokeWidth="2" className="transition-all group-hover:r-6" />
              <text x={p.x} y={chartHeight - 12} textAnchor="middle" className="text-[9px] font-semibold fill-slate-400">
                {p.label.substring(5)}
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  };

  return (
    <div className="space-y-8 select-none">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {/* Today's Revenue */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="glass rounded-2xl p-6 shadow-sm flex items-center justify-between"
        >
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-500">Today's Revenue</p>
            <h3 className="text-2xl font-bold text-slate-800">
              {statsLoading ? (
                <div className="h-7 w-28 animate-pulse rounded-md bg-slate-200"></div>
              ) : (
                formatCurrency(stats?.today_revenue || 0)
              )}
            </h3>
            <p className="text-[10px] text-emerald-600 font-semibold flex items-center">
              <TrendingUp className="h-3 w-3 mr-0.5" />
              <span>Profit: {statsLoading ? '...' : formatCurrency(stats?.today_profit || 0)}</span>
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary-500">
            <DollarSign className="h-6 w-6" />
          </div>
        </motion.div>

        {/* Today's Orders */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass rounded-2xl p-6 shadow-sm flex items-center justify-between"
        >
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-500">Today's Orders</p>
            <h3 className="text-2xl font-bold text-slate-800">
              {statsLoading ? (
                <div className="h-7 w-16 animate-pulse rounded-md bg-slate-200"></div>
              ) : (
                stats?.today_orders
              )}
            </h3>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-500">
            <ShoppingCart className="h-6 w-6" />
          </div>
        </motion.div>

        {/* Monthly Revenue */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="glass rounded-2xl p-6 shadow-sm flex items-center justify-between"
        >
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-500">Monthly Revenue</p>
            <h3 className="text-2xl font-bold text-slate-800">
              {statsLoading ? (
                <div className="h-7 w-28 animate-pulse rounded-md bg-slate-200"></div>
              ) : (
                formatCurrency(stats?.monthly_revenue || 0)
              )}
            </h3>
            <p className="text-[10px] text-emerald-600 font-semibold flex items-center">
              <TrendingUp className="h-3 w-3 mr-0.5" />
              <span>Profit: {statsLoading ? '...' : formatCurrency(stats?.monthly_profit || 0)}</span>
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-500">
            <TrendingUp className="h-6 w-6" />
          </div>
        </motion.div>

        {/* Low Stock Alerts */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={`glass rounded-2xl p-6 shadow-sm flex items-center justify-between border-l-4 ${
            stats?.low_stock_count && stats.low_stock_count > 0 ? 'border-l-amber-500 bg-amber-50/20' : 'border-l-transparent'
          }`}
        >
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-500">Low Stock Alert</p>
            <h3 className="text-2xl font-bold text-slate-800">
              {statsLoading ? (
                <div className="h-7 w-12 animate-pulse rounded-md bg-slate-200"></div>
              ) : (
                stats?.low_stock_count
              )}
            </h3>
          </div>
          <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${
            stats?.low_stock_count && stats.low_stock_count > 0 ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-500'
          }`}>
            <AlertTriangle className="h-6 w-6" />
          </div>
        </motion.div>
      </div>

      {/* Sales History Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="glass rounded-2xl p-6 shadow-sm lg:col-span-2 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-800">Sales Overview</h3>
              <p className="text-xs text-slate-400">Aggregated revenue summary charts</p>
            </div>
            
            {/* Filter buttons */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs">
              {(['daily', 'weekly', 'monthly'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setChartRange(r)}
                  className={`rounded-lg px-3 py-1.5 font-medium transition-all cursor-pointer ${
                    chartRange === r 
                      ? 'bg-white text-primary-500 shadow-sm' 
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 flex items-center justify-center">
            {chartLoading ? (
              <div className="w-full h-full animate-pulse flex flex-col space-y-3 justify-center">
                <div className="h-4 w-full bg-slate-200 rounded-md"></div>
                <div className="h-24 w-full bg-slate-200 rounded-md"></div>
                <div className="h-4 w-full bg-slate-200 rounded-md"></div>
              </div>
            ) : (
              renderAreaChart()
            )}
          </div>
        </div>

        {/* Top Selling Products */}
        <div className="glass rounded-2xl p-6 shadow-sm flex flex-col">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-800 font-sans">Top Selling Products</h3>
            <p className="text-xs text-slate-400">Products with highest quantities sold</p>
          </div>
          
          <div className="flex-1 space-y-4">
            {statsLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center space-x-3">
                  <div className="h-10 w-10 animate-pulse rounded-lg bg-slate-200 shrink-0"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-32 animate-pulse rounded-md bg-slate-200"></div>
                    <div className="h-3 w-16 animate-pulse rounded-md bg-slate-200"></div>
                  </div>
                </div>
              ))
            ) : stats?.top_products && stats.top_products.length > 0 ? (
              stats.top_products.map((p, i) => (
                <div key={p.product_id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-slate-100/70 border border-slate-100 transition-all">
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-50 border border-primary-100 text-primary-500 shrink-0 font-bold text-xs">
                      #{i + 1}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">{p.name}</p>
                      <p className="text-xs text-slate-400 truncate">{p.sku}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-4">
                    <p className="text-sm font-semibold text-slate-700">{p.total_quantity} sold</p>
                    <p className="text-xs text-emerald-600 font-medium">{formatCurrency(p.total_revenue)}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                <Package className="h-10 w-10 mb-2 opacity-50" />
                <span className="text-xs font-medium">No sales recorded yet</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Sales Table */}
      <div className="glass rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-800">Recent Transactions</h3>
            <p className="text-xs text-slate-400">Latest checkout sales recorded</p>
          </div>
          <Link to="/sales" className="flex items-center space-x-1.5 text-xs font-semibold text-primary-500 hover:text-primary-600 transition-colors">
            <span>View All Sales</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full border-collapse text-left text-sm text-slate-500">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-6 py-3.5">Order No</th>
                <th className="px-6 py-3.5">Customer</th>
                <th className="px-6 py-3.5">Date</th>
                <th className="px-6 py-3.5">Total Amount</th>
                <th className="px-6 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {statsLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-6 py-4"><div className="h-4 w-28 bg-slate-200 rounded-md"></div></td>
                    <td className="px-6 py-4"><div className="h-4 w-36 bg-slate-200 rounded-md"></div></td>
                    <td className="px-6 py-4"><div className="h-4 w-20 bg-slate-200 rounded-md"></div></td>
                    <td className="px-6 py-4"><div className="h-4 w-16 bg-slate-200 rounded-md"></div></td>
                    <td className="px-6 py-4"><div className="h-4 w-12 bg-slate-200 rounded-md"></div></td>
                  </tr>
                ))
              ) : stats?.recent_sales && stats.recent_sales.length > 0 ? (
                stats.recent_sales.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-slate-800">{order.order_number}</td>
                    <td className="px-6 py-4">{order.customer ? order.customer.name : 'Walk-in Customer'}</td>
                    <td className="px-6 py-4">{new Date(order.created_at).toLocaleDateString()}</td>
                    <td className="px-6 py-4 font-semibold text-slate-800">{formatCurrency(order.total)}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                        order.status === 'completed' 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                          : 'bg-red-50 text-red-700 border border-red-100'
                      }`}>
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-400 font-medium">
                    No transactions recorded today.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
