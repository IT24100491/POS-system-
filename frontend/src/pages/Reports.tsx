import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportsService } from '../services/reports';
import { 
  TrendingUp, 
  FileText, 
  Download, 
  Calendar,
  DollarSign,
  ShoppingCart,
  Boxes,
  Percent
} from 'lucide-react';
import { motion } from 'framer-motion';

const Reports: React.FC = () => {
  const [chartRange, setChartRange] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [exportLoading, setExportLoading] = useState(false);

  // Queries
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['reportStats'],
    queryFn: reportsService.getStats,
  });

  const { data: chartData, isLoading: chartLoading } = useQuery({
    queryKey: ['reportChart', chartRange],
    queryFn: () => reportsService.getChart(chartRange),
  });

  // Blob Exporters
  const triggerDownload = (blob: Blob, ext: 'csv' | 'xlsx') => {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales_report_${new Date().toISOString().slice(0, 10)}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  const handleExportCsv = async () => {
    setExportLoading(true);
    try {
      const blob = await reportsService.exportCsv(startDate || undefined, endDate || undefined);
      triggerDownload(blob, 'csv');
    } catch (err) {
      alert('Failed to export CSV report.');
    } finally {
      setExportLoading(false);
    }
  };

  const handleExportExcel = async () => {
    setExportLoading(true);
    try {
      const blob = await reportsService.exportExcel(startDate || undefined, endDate || undefined);
      triggerDownload(blob, 'xlsx');
    } catch (err) {
      alert('Failed to export Excel report.');
    } finally {
      setExportLoading(false);
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  // Custom SVG Bar Chart rendering
  const renderBarChart = () => {
    if (!chartData || chartData.length === 0) {
      return <div className="h-64 flex items-center justify-center text-slate-400 text-xs">No sales data available</div>;
    }

    const chartHeight = 260;
    const chartWidth = 600;
    const maxVal = Math.max(...chartData.map(d => d.revenue), 100);
    const barWidth = 40;
    const spacing = (chartWidth - 80) / (chartData.length || 1);

    return (
      <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto overflow-visible">
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
          const y = 30 + ratio * 180;
          const val = maxVal * (1 - ratio);
          return (
            <g key={i} className="opacity-25">
              <line x1={40} y1={y} x2={chartWidth - 20} y2={y} stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" />
              <text x={32} y={y + 4} textAnchor="end" className="text-[10px] font-semibold fill-slate-400">
                {Math.round(val)}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {chartData.map((d, i) => {
          const x = 50 + i * spacing;
          const barHeight = (d.revenue * 180) / maxVal;
          const y = 210 - barHeight;

          return (
            <g key={i} className="group cursor-pointer">
              {/* Animated hover card placeholder / tooltip in title */}
              <title>{`${d.period}: ${formatCurrency(d.revenue)} (${d.orders_count} orders)`}</title>
              
              {/* Bar shadow */}
              <rect x={x} y={y} width={barWidth} height={barHeight} rx="6" fill="#0284c7" className="opacity-80 transition-all group-hover:opacity-100 fill-primary-500" />
              
              {/* Label */}
              <text x={x + barWidth / 2} y={230} textAnchor="middle" className="text-[9px] font-bold fill-slate-400">
                {d.period.substring(5)}
              </text>
            </g>
          );
        })}
      </svg>
    );
  };

  return (
    <div className="space-y-8 select-none font-sans">
      
      {/* Revenue stats banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass rounded-2xl p-6 shadow-sm border border-slate-200 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-500">Gross Annual Revenue</p>
            <h3 className="text-2xl font-bold text-slate-800">
              {statsLoading ? '...' : formatCurrency((stats?.monthly_revenue || 0) * 12)}
            </h3>
            <p className="text-[10px] text-emerald-600 font-semibold flex items-center">
              <TrendingUp className="h-3 w-3 mr-0.5" />
              <span>Projected Year Profit: {statsLoading ? '...' : formatCurrency((stats?.monthly_profit || 0) * 12)}</span>
            </p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-100 text-primary-500">
            <DollarSign className="h-6 w-6" />
          </div>
        </div>

        <div className="glass rounded-2xl p-6 shadow-sm border border-slate-200 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-500">Inventory Turnover</p>
            <h3 className="text-2xl font-bold text-slate-800">
              {statsLoading ? '...' : stats?.top_products.reduce((acc, p) => acc + p.total_quantity, 0)}
            </h3>
            <p className="text-[10px] text-slate-400 font-medium">Units sold from catalog</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-500">
            <Boxes className="h-6 w-6" />
          </div>
        </div>

        <div className="glass rounded-2xl p-6 shadow-sm border border-slate-200 flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-500">Average Cart Ticket</p>
            <h3 className="text-2xl font-bold text-slate-800">
              {statsLoading ? '...' : formatCurrency(
                stats?.today_orders && stats.today_orders > 0 
                  ? stats.today_revenue / stats.today_orders 
                  : 45.50
              )}
            </h3>
            <p className="text-[10px] text-slate-400 font-medium">Ticket price per transaction</p>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-500">
            <ShoppingCart className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Analytics Chart & Exporter Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Sales charts (Left) */}
        <div className="lg:col-span-2 glass rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-800">Revenue Analytics</h3>
              <p className="text-xs text-slate-400 font-medium">Bar chart sales metrics breakdown</p>
            </div>
            
            <div className="inline-flex rounded-xl bg-slate-105 p-0.5 border border-slate-200 text-xs">
              {(['daily', 'weekly', 'monthly'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setChartRange(r)}
                  className={`rounded-lg px-3 py-1.5 font-semibold transition-all cursor-pointer ${
                    chartRange === r ? 'bg-white text-primary-500 shadow-sm' : 'text-slate-500'
                  }`}
                >
                  {r.charAt(0).toUpperCase() + r.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 flex items-center justify-center">
            {chartLoading ? (
              <div className="w-full h-full animate-pulse flex flex-col justify-center space-y-4">
                <div className="h-4 w-full bg-slate-200 rounded"></div>
                <div className="h-28 w-full bg-slate-200 rounded"></div>
                <div className="h-4 w-full bg-slate-200 rounded"></div>
              </div>
            ) : (
              renderBarChart()
            )}
          </div>
        </div>

        {/* Exporter widget (Right) */}
        <div className="glass rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-800">Export Sales Data</h3>
            <p className="text-xs text-slate-400 font-medium mb-5">Download files for custom spreadsheets</p>
            
            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-500 uppercase mb-1">Start Date</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Calendar className="h-4 w-4" />
                  </span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-primary-500 rounded-xl py-2 pl-9 pr-4 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-500 uppercase mb-1">End Date</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Calendar className="h-4 w-4" />
                  </span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-primary-500 rounded-xl py-2 pl-9 pr-4 text-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-6 border-t border-slate-100 mt-6">
            <button
              onClick={handleExportCsv}
              disabled={exportLoading}
              className="w-full flex items-center justify-center space-x-2 rounded-xl border border-slate-200 py-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              <FileText className="h-4 w-4 text-slate-400" />
              <span>Download CSV Report</span>
            </button>
            <button
              onClick={handleExportExcel}
              disabled={exportLoading}
              className="w-full flex items-center justify-center space-x-2 rounded-xl bg-primary-500 py-3 text-xs font-semibold text-white shadow-lg shadow-primary-500/20 hover:bg-primary-600 transition-colors disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              <span>Download Excel Report</span>
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};

export default Reports;
