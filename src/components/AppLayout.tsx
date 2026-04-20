import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LayoutDashboard, 
  Wallet, 
  FileText, 
  ShoppingBag, 
  CreditCard, 
  TrendingUp, 
  History, 
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  X
} from 'lucide-react';
import { useAuth } from './AuthProvider';
import { cn } from '@/src/lib/utils';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

interface LayoutProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  children: React.ReactNode;
}

const MENU_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'income', label: 'Ingresos', icon: Wallet },
  { id: 'fixed', label: 'Gastos Fijos', icon: FileText },
  { id: 'variable', label: 'Gastos Variables', icon: ShoppingBag },
  { id: 'cards', label: 'Tarjeta', icon: CreditCard },
  { id: 'investments', label: 'Inversiones', icon: TrendingUp },
  { id: 'history', label: 'Historial', icon: History },
];

export function AppLayout({ activeTab, setActiveTab, selectedMonth, setSelectedMonth, children }: LayoutProps) {
  const { logout, user } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const adjustMonth = (delta: number) => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const date = new Date(year, month - 1 + delta, 1);
    setSelectedMonth(format(date, 'yyyy-MM'));
  };

  const navMonthLabel = format(parseISO(selectedMonth + '-01'), 'MMMM yyyy', { locale: es });

  return (
    <div className="flex h-screen bg-brand-bg overflow-hidden text-brand-text">
      {/* Sidebar - Desktop */}
      <aside 
        className={cn(
          "hidden md:flex flex-col bg-brand-sidebar transition-all duration-300",
          isSidebarOpen ? "w-64" : "w-20"
        )}
      >
        <div className="p-8 flex items-center gap-3">
          <div className="bg-brand-primary h-8 w-8 rounded-lg flex items-center justify-center text-white font-bold">FF</div>
          <AnimatePresence mode="wait">
            {isSidebarOpen && (
              <motion.h1 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                exit={{ opacity: 0 }}
                className="font-bold text-lg text-white"
              >
                FinanceFlow
              </motion.h1>
            )}
          </AnimatePresence>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all group",
                  isActive 
                    ? "bg-brand-primary/10 text-brand-primary font-semibold" 
                    : "text-brand-muted-2 hover:bg-white/5 hover:text-white/80"
                )}
              >
                <Icon size={18} />
                {isSidebarOpen && <span className="text-sm">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-6">
          <div className="firebase-status bg-white/5 rounded-xl p-4 text-[11px]">
             <p className="text-white/60 mb-1">Estado de Firebase</p>
             <span className="text-amber-500 font-bold">Operativo</span>
          </div>
          <button 
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-4 mt-4 text-red-400 hover:bg-red-400/10 rounded-xl transition-all"
          >
            <LogOut size={18} />
            {isSidebarOpen && <span className="font-medium text-sm">Cerrar Sesión</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Header */}
        <header className="h-16 sm:h-20 flex items-center justify-between px-4 sm:px-6 lg:px-10 border-b border-brand-muted bg-white/50 backdrop-blur-md z-20">
          <div className="flex items-center gap-2 sm:gap-4">
            <button 
              className="md:hidden p-2 hover:bg-white/5 rounded-md text-brand-text"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu size={20} />
            </button>
            <div className="hidden xs:block">
              <h2 className="text-lg sm:text-2xl font-bold capitalize text-brand-text leading-tight truncate max-w-[120px] sm:max-w-none">
                {navMonthLabel}
              </h2>
              <p className="text-brand-muted-2 text-[10px] sm:text-sm hidden sm:block">Vista general de tus finanzas</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-6">
            <div className="flex items-center gap-1 sm:gap-2 bg-white rounded-xl p-0.5 sm:p-1 shadow-sm border border-brand-muted">
              <button 
                onClick={() => adjustMonth(-1)}
                className="p-1 sm:p-1.5 hover:bg-brand-bg rounded-lg transition-colors text-brand-muted-2"
              >
                <ChevronLeft size={16} />
              </button>
              <button 
                onClick={() => setSelectedMonth(format(new Date(), 'yyyy-MM'))}
                className="px-2 sm:px-3 py-1 font-semibold text-[10px] sm:text-xs text-brand-muted-2 hover:text-brand-primary transition-colors uppercase tracking-wider"
              >
                Hoy
              </button>
              <button 
                onClick={() => adjustMonth(1)}
                className="p-1 sm:p-1.5 hover:bg-brand-bg rounded-lg transition-colors text-brand-muted-2"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-6 border-l border-brand-muted">
               <div className="text-right hidden lg:block">
                  <p className="text-sm font-bold text-brand-text">{user?.displayName || 'Usuario'}</p>
                  <p className="text-[11px] text-brand-muted-2 font-bold uppercase tracking-widest">Plan Blaze</p>
               </div>
               <div className="h-8 w-8 sm:h-10 sm:w-10 bg-brand-primary text-white rounded-xl flex items-center justify-center font-bold text-xs sm:text-sm shadow-lg shadow-brand-primary/20 capitalize">
                 {user?.displayName?.slice(0, 2) || 'AD'}
               </div>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-10 scrollbar-hide">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </div>
      </main>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 w-72 bg-brand-card z-50 md:hidden flex flex-col"
            >
              <div className="p-6 flex items-center justify-between">
                <h1 className="font-bold text-xl text-brand-primary">FinanceFlow</h1>
                <button onClick={() => setIsMobileMenuOpen(false)}>
                  <X size={24} />
                </button>
              </div>
              <nav className="flex-1 px-4 space-y-1">
                {MENU_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setIsMobileMenuOpen(false);
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 px-4 py-4 rounded-xl transition-all",
                        activeTab === item.id ? "bg-brand-primary text-white" : "text-brand-muted-2 hover:bg-white/5"
                      )}
                    >
                      <Icon size={20} />
                      <span className="font-medium text-lg">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-white/5">
                <button 
                  onClick={logout}
                  className="w-full flex items-center gap-3 px-4 py-4 text-red-400 rounded-xl"
                >
                  <LogOut size={20} />
                  <span className="font-medium text-lg">Cerrar Sesión</span>
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
