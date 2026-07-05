import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  History, 
  Users, 
  Package, 
  Boxes, 
  TrendingUp, 
  Settings, 
  LogOut, 
  Menu, 
  X,
  ChevronRight,
  Store
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const DashboardLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'cashier'] },
    { name: 'POS Screen', path: '/pos', icon: ShoppingCart, roles: ['admin', 'cashier'] },
    { name: 'Sales History', path: '/sales', icon: History, roles: ['admin', 'cashier'] },
    { name: 'Customers', path: '/customers', icon: Users, roles: ['admin', 'cashier'] },
    { name: 'Products', path: '/products', icon: Package, roles: ['admin'] },
    { name: 'Inventory Logs', path: '/inventory', icon: Boxes, roles: ['admin'] },
    { name: 'Reports', path: '/reports', icon: TrendingUp, roles: ['admin'] },
    { name: 'Settings', path: '/settings', icon: Settings, roles: ['admin', 'cashier'] },
  ];

  // Filter routes based on user roles
  const filteredNavItems = navItems.filter(
    item => user && item.roles.includes(user.role)
  );

  return (
    <div className="flex h-screen w-screen bg-slate-50 text-slate-800 overflow-hidden font-sans">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Mobile Sidebar drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-slate-900 text-white lg:hidden"
          >
            <div className="flex h-16 items-center justify-between px-6 border-b border-slate-800">
              <div className="flex items-center space-x-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-500">
                  <Store className="h-5 w-5 text-white" />
                </div>
                <span className="font-semibold text-lg tracking-tight">MetroMart POS</span>
              </div>
              <button onClick={() => setSidebarOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <nav className="flex-1 space-y-1.5 px-4 py-6 overflow-y-auto">
              {filteredNavItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center space-x-3 rounded-xl px-4 py-3 text-sm font-medium transition-all ${
                      isActive 
                        ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/25' 
                        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <item.icon className="h-5 w-5 shrink-0" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="p-4 border-t border-slate-800 bg-slate-950/40">
              <div className="flex items-center space-x-3 px-3 py-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-700 text-sm font-bold text-white uppercase">
                  {user?.name.substring(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{user?.name}</p>
                  <p className="text-xs text-slate-400 capitalize truncate">{user?.role}</p>
                </div>
              </div>
              <button 
                onClick={handleLogout}
                className="mt-3 flex w-full items-center justify-center space-x-2 rounded-xl bg-slate-800 hover:bg-red-500 hover:text-white py-2.5 text-sm font-medium text-slate-300 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar (Permanent) */}
      <aside className="hidden lg:flex w-72 flex-col bg-slate-900 text-slate-300 shrink-0 border-r border-slate-800">
        <div className="flex h-16 items-center px-8 border-b border-slate-800 bg-slate-950/20">
          <div className="flex items-center space-x-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-500">
              <Store className="h-5 w-5 text-white" />
            </div>
            <span className="font-semibold text-lg text-white tracking-tight">MetroMart POS</span>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 px-4 py-6 overflow-y-auto">
          {filteredNavItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center space-x-3 rounded-xl px-4 py-3 text-sm font-medium transition-all ${
                  isActive 
                    ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/25' 
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                <span className="flex-1">{item.name}</span>
                {isActive && <ChevronRight className="h-4 w-4 opacity-75" />}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 bg-slate-950/20">
          <div className="flex items-center space-x-3 px-3 py-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 border border-slate-700 text-sm font-bold text-white uppercase shrink-0">
              {user?.name.substring(0, 2)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
              <p className="text-xs text-slate-400 capitalize truncate">{user?.role}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="mt-3 flex w-full items-center justify-center space-x-2 rounded-xl bg-slate-800 hover:bg-red-500 hover:text-white py-2.5 text-sm font-medium text-slate-300 transition-all border border-slate-700 hover:border-red-500"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Navbar Header */}
        <header className="flex h-16 items-center justify-between px-6 bg-white border-b border-slate-200 shrink-0">
          <div className="flex items-center space-x-4">
            <button 
              onClick={() => setSidebarOpen(true)} 
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-6 w-6" />
            </button>
            <h1 className="text-lg font-semibold text-slate-800 capitalize select-none hidden md:block">
              {location.pathname.substring(1).replace('-', ' ') || 'Dashboard'}
            </h1>
          </div>

          <div className="flex items-center space-x-4">
            <span className="inline-flex items-center rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-700 border border-primary-100 uppercase">
              {user?.role}
            </span>
            <div className="h-6 w-px bg-slate-200"></div>
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-slate-700">{user?.name}</p>
              <p className="text-xs text-slate-400 truncate">{user?.email}</p>
            </div>
          </div>
        </header>

        {/* Content Outlet */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-slate-50">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
