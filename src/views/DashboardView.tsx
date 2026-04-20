import React, { useState, useMemo } from 'react';
import { 
  BarChart as ReBarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  Legend,
  LabelList,
  LineChart,
  Line,
  AreaChart,
  Area
} from 'recharts';
import { 
  Income, 
  FixedExpense, 
  VariableExpense, 
  InstallmentPlan, 
  Subscription, 
  UserSettings,
  InvestmentVehicle,
  Exchange,
  USDRates,
  CAT_COLORS
} from '@/src/types';
import { formatCurrency, cn } from '@/src/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { 
  TrendingUp, 
  TrendingDown, 
  PiggyBank, 
  Target,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  BarChart as BarChartIcon,
  Calendar,
  Clock,
  ArrowRight,
  ChevronRight,
  Activity,
  CreditCard
} from 'lucide-react';
import { addMonths, format, startOfMonth, parseISO, getDaysInMonth, getDate, lastDayOfMonth, differenceInCalendarDays, startOfDay } from 'date-fns';
import { es } from 'date-fns/locale';

interface Props {
  income: Income[];
  fixedExpenses: FixedExpense[];
  variableExpenses: VariableExpense[];
  plans: InstallmentPlan[];
  subscriptions: Subscription[];
  investments: InvestmentVehicle[];
  exchanges: Exchange[];
  totalSavings: number;
  settings: UserSettings;
  selectedMonth: string;
  rates: USDRates | null;
  onUpdateSettings: (s: UserSettings) => void;
  onImportDemoData: () => void;
  onClearMonth: (month: string) => void;
}

export function DashboardView({ 
  income, 
  fixedExpenses, 
  variableExpenses, 
  plans, 
  subscriptions, 
  investments,
  exchanges,
  totalSavings,
  settings, 
  selectedMonth, 
  rates,
  onUpdateSettings, 
  onImportDemoData,
  onClearMonth
}: Props) {
  const totalIncome = income.reduce((acc, curr) => acc + curr.amount, 0);

  const totalDebt = plans.reduce((acc, p) => acc + p.totalAmount, 0);
  
  // Calculate active installments for this month
  const activeInstallmentsCount = plans.filter(p => {
    const start = new Date(p.startMonth + '-01');
    const current = new Date(selectedMonth + '-01');
    const monthsDiff = (current.getFullYear() - start.getFullYear()) * 12 + (current.getMonth() - start.getMonth());
    return monthsDiff >= 0 && monthsDiff < p.installments;
  }).reduce((acc, p) => acc + (p.totalAmount / p.installments), 0);

  const totalSubs = subscriptions
    .filter(s => s.active)
    .reduce((acc, s) => {
      const rate = s.dollarRate || (rates?.blue?.venta || 1);
      return acc + (s.type === 'usd' ? s.amount * rate : s.amount);
    }, 0);

  const totalFixedManual = fixedExpenses.reduce((acc, curr) => acc + curr.amount, 0);
  const totalFixed = totalFixedManual + activeInstallmentsCount + totalSubs;
  
  const totalVariable = variableExpenses.filter(e => e.category !== 'Ahorro').reduce((acc, curr) => acc + curr.amount, 0);
  
  const totalSpent = totalFixed + totalVariable;
  const totalPotSavings = totalIncome - totalSpent;

  // Real investment balance from portfolio (filtering only positions > 0)
  const legacyBalance = investments
    .filter(v => (v.balance || 0) > 0)
    .reduce((acc, curr) => acc + (curr.balance || 0), 0);
    
  const exchangeBalance = exchanges.reduce((acc, curr) => acc + (curr.totalBalanceARS || 0), 0);
  
  const portfolioBalance = legacyBalance + exchangeBalance;

  // Available Daily/Weekly
  const monthDate = parseISO(selectedMonth + '-01');
  const isCurrentMonth = format(new Date(), 'yyyy-MM') === selectedMonth;
  
  const end = lastDayOfMonth(monthDate);
  const now = startOfDay(new Date()); 
  
  const localRemaining = isCurrentMonth 
    ? Math.max(1, differenceInCalendarDays(end, now) + 1)
    : getDaysInMonth(monthDate);
    
  // BUG 3: Use 4 weeks fixed for consistent planning as requested
  const numWeeksRemaining = 4;
  
  // Budget Surplus / Available Calculation
  const budgetFixed = totalIncome * (settings.pctFixed / 100);
  const budgetVariable = totalIncome * (settings.pctVariable / 100);
  const budgetSavings = totalIncome * (settings.pctSavings / 100);

  const surplusFixed = budgetFixed - totalFixed;
  const surplusVariable = budgetVariable - totalVariable;
  const surplusSavings = budgetSavings - totalSavings;
  const totalAvailable = surplusFixed + surplusVariable + surplusSavings;
  
  const dailyAvailable = localRemaining > 0 ? totalAvailable / localRemaining : 0;
  const weeklyAvailable = numWeeksRemaining > 0 ? totalAvailable / numWeeksRemaining : 0;

  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number | null>(null);

  // 18-Month Projection
  const projectionData = useMemo(() => {
    const data = [];
    // BUG 1: Start from ACTUAL month (Apr 26)
    const baseDate = startOfMonth(new Date());
    
    for (let i = 0; i < 18; i++) {
      const targetMonthDate = addMonths(baseDate, i);
      
      // Assume income is constant
      const monthIncome = totalIncome;
      
      // Calculate installments for that month
      const activeInstallments = plans.filter(p => {
        const start = new Date(p.startMonth + '-01');
        const monthsDiff = (targetMonthDate.getFullYear() - start.getFullYear()) * 12 + (targetMonthDate.getMonth() - start.getMonth());
        return monthsDiff >= 0 && monthsDiff < p.installments;
      });

      const monthInstallments = activeInstallments.reduce((acc, p) => acc + (p.totalAmount / p.installments), 0);
      
      // Assume Subscriptions are constant
      const monthSubs = totalSubs;
      
      // Fixed manual (assume constant)
      const monthFixedManual = totalFixedManual;

      const totalCommitments = monthInstallments + monthSubs + monthFixedManual;
      const available = monthIncome - totalCommitments;

      // Detailed breakdown
      const details = [
        ...fixedExpenses.map(e => ({ type: 'Fijo', name: e.description, amount: e.amount })),
        ...subscriptions.map(s => ({ type: 'Sub', name: s.name, amount: s.amount })),
        ...activeInstallments.map(p => {
          const start = new Date(p.startMonth + '-01');
          const currentInst = (targetMonthDate.getFullYear() - start.getFullYear()) * 12 + (targetMonthDate.getMonth() - start.getMonth()) + 1;
          return { type: 'Cuota', name: `${p.description} (${currentInst}/${p.installments})`, amount: p.totalAmount / p.installments };
        })
      ];
      
      data.push({
        month: format(targetMonthDate, 'MMM yy', { locale: es }),
        available,
        commitments: totalCommitments,
        installments: monthInstallments,
        income: monthIncome,
        details
      });
    }
    return data;
  }, [selectedMonth, totalIncome, plans, totalSubs, totalFixedManual, fixedExpenses, subscriptions]);

  // Budget calculations
  const stats = [
    { 
      label: 'Sueldo Total', 
      value: totalIncome, 
      budget: totalIncome,
      color: 'blue', 
      icon: TrendingUp,
      desc: 'Ingresos netos del mes'
    },
    { 
      label: `Fijos`, 
      sub: `${settings.pctFixed}%`,
      value: totalFixed, 
      budget: budgetFixed,
      color: 'red', 
      icon: TrendingDown,
      desc: 'Alquiler, servicios, cuotas'
    },
    { 
      label: `Variables`, 
      sub: `${settings.pctVariable}%`,
      value: totalVariable, 
      budget: budgetVariable,
      color: 'amber', 
      icon: Zap,
      desc: 'Comida, ocio, extras'
    },
    { 
      label: `Ahorro`, 
      sub: `${settings.pctSavings}%`,
      value: totalSavings, 
      budget: budgetSavings,
      color: 'emerald', 
      icon: PiggyBank,
      trend: totalSavings >= budgetSavings ? 'up' : 'down',
      desc: 'Capacidad de ahorro ejecutada'
    },
    { 
      label: `Deudas`, 
      sub: 'Total Plan',
      value: totalDebt, 
      budget: 0,
      color: 'indigo', 
      icon: CreditCard,
      desc: 'Suma de cuotas pendientes'
    },
  ];

  const [isEditingSettings, setIsEditingSettings] = useState(false);
  const [localSettings, setLocalSettings] = useState(settings);

  const handleSaveSettings = () => {
    if (localSettings.pctFixed + localSettings.pctVariable + localSettings.pctSavings !== 100) {
      alert("Los porcentajes deben sumar 100%");
      return;
    }
    onUpdateSettings(localSettings);
    setIsEditingSettings(false);
  };

  const categoryData = Object.entries(
    variableExpenses.reduce((acc: any, curr) => {
      acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }))
   .sort((a: any, b: any) => b.value - a.value);

  const budgetChartData = [
    { name: 'Gastado', total: totalSpent },
    { name: 'Ahorro', total: Math.max(0, totalSavings) },
  ];

  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

  const handleClearMonth = () => {
    if (!isConfirmingClear) {
      setIsConfirmingClear(true);
      setTimeout(() => setIsConfirmingClear(false), 5000); // Reset after 5s
      return;
    }
    
    onClearMonth(selectedMonth);
    setIsConfirmingClear(false);
  };

  return (
    <div className="space-y-8 animate-in fade-in transition-all duration-500">
      {/* 💵 Sync Bar */}
      {rates && (
        <div className="flex overflow-x-auto gap-4 py-3 bg-white/50 backdrop-blur-sm border-y border-brand-muted/30 px-2 no-scrollbar -mx-6 sm:mx-0 sm:rounded-2xl sm:border sm:px-4">
          <div className="flex-shrink-0 flex items-center gap-2 pr-4 border-r border-brand-muted/20">
            <span className="text-[9px] font-black text-brand-primary uppercase tracking-widest bg-brand-primary/10 px-2 py-1 rounded">DolarHoy</span>
          </div>
          <div className="flex items-center gap-8">
            {Object.entries(rates).filter(([k]) => k !== 'lastUpdate').map(([key, val]: [string, any]) => (
              <div key={key} className="flex flex-col items-center min-w-[80px]">
                 <span className="text-[9px] font-black text-brand-muted-2 uppercase tracking-tighter mb-0.5">{key}</span>
                 <div className="text-sm font-black text-brand-text font-mono tracking-tight">${val.venta}</div>
                 <div className="text-[9px] font-bold text-brand-muted-2/60">C: ${val.compra}</div>
              </div>
            ))}
          </div>
          <div className="flex-shrink-0 ml-auto flex items-center gap-2 text-emerald-500">
            <div className="h-1 w-1 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[8px] font-black uppercase tracking-widest opacity-60">Sincronizado</span>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-brand-text">Dashboard</h1>
          <p className="text-xs sm:text-sm text-brand-muted-2 font-medium">Análisis de {selectedMonth}</p>
        </div>
        <div className="flex flex-wrap gap-2 sm:gap-3">
          <button 
            onClick={handleClearMonth}
            aria-label="Limpiar datos del mes"
            className={cn(
              "flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-2",
              isConfirmingClear 
                ? "bg-red-600 text-white border-red-600 animate-pulse" 
                : "bg-red-50 text-red-600 border-red-100 hover:bg-red-600 hover:text-white"
            )}
          >
            <TrendingDown size={14} /> 
            {isConfirmingClear ? '¿Confirmar?' : 'Limpiar'}
          </button>
        </div>
      </div>

      {/* 💵 Exchange Rates Header removed as requested, keeping compact top bar */}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          const pct = stat.budget > 0 ? (stat.value / stat.budget) * 100 : 0;
          const isOver = (stat.label === 'Fijos' || stat.label === 'Variables') && stat.value > stat.budget;
          
          return (
            <motion.div 
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="sleek-card rounded-2xl p-6 relative group overflow-hidden"
            >
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-black text-brand-muted-2 uppercase tracking-widest">{stat.label} {stat.sub && <span className="text-brand-primary opacity-60 ml-1">({stat.sub})</span>}</span>
                  <div className={cn(
                    "h-8 w-8 rounded-lg flex items-center justify-center transition-all",
                    pct > 100 ? "bg-red-100 text-red-600" : "bg-brand-bg text-brand-primary group-hover:bg-brand-primary group-hover:text-white"
                  )}>
                    <Icon size={16} />
                  </div>
                </div>
                <div className="text-2xl font-black text-brand-text mb-2">{formatCurrency(stat.value)}</div>
                
                <div className="flex items-center justify-between">
                   <div className="flex items-center gap-1.5">
                      <div className="h-1.5 w-24 bg-brand-bg rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(100, pct)}%` }}
                          className={cn(
                            "h-full rounded-full",
                            pct > 100 ? "bg-red-500" : "bg-brand-primary"
                          )}
                        />
                      </div>
                      <span className={cn(
                        "text-[10px] font-black",
                        pct > 100 ? "text-red-600" : "text-brand-muted-2"
                      )}>{Math.round(pct)}%</span>
                   </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Allowance Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="sleek-card rounded-2xl p-6 bg-gradient-to-br from-brand-primary/5 to-transparent border-l-4 border-brand-primary">
              <div className="flex items-center gap-4 mb-4">
                <div className="h-10 w-10 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                  <Calendar size={20} />
                </div>
                <div>
                  <div className="text-[10px] font-black text-brand-muted-2 uppercase tracking-widest">Disponible Diario</div>
                  <div className="text-xl font-black text-brand-text">{formatCurrency(dailyAvailable)}</div>
                </div>
              </div>
              <p className="text-[10px] text-brand-muted-2 font-medium">Remanente total / {localRemaining} días</p>
            </motion.div>

            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="sleek-card rounded-2xl p-6 bg-gradient-to-br from-emerald-500/5 to-transparent border-l-4 border-emerald-500">
              <div className="flex items-center gap-4 mb-4">
                <div className="h-10 w-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600">
                  <Clock size={20} />
                </div>
                <div>
                  <div className="text-[10px] font-black text-brand-muted-2 uppercase tracking-widest">Disponible Semanal</div>
                  <div className="text-xl font-black text-brand-text">{formatCurrency(weeklyAvailable)}</div>
                </div>
              </div>
              <p className="text-[10px] text-brand-muted-2 font-medium">Dividido en {numWeeksRemaining} semanas</p>
            </motion.div>
          </div>

          {/* Budget Settings Editor */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="sleek-card rounded-2xl p-4 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <h3 className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest">Distribución de Presupuesto</h3>
              {!isEditingSettings ? (
                <button onClick={() => setIsEditingSettings(true)} className="w-full sm:w-auto px-5 py-2.5 bg-brand-primary text-white rounded-xl text-sm font-bold shadow-lg shadow-brand-primary/20 hover:bg-brand-secondary transition-all">Editar %</button>
              ) : (
                <div className="flex gap-2 w-full sm:w-auto">
                  <button onClick={() => setIsEditingSettings(false)} className="flex-1 text-xs font-bold text-brand-muted-2 h-10 px-5 rounded-lg hover:bg-brand-muted transition-colors">Cancelar</button>
                  <button onClick={() => { onUpdateSettings(localSettings); setIsEditingSettings(false); }} className="flex-1 px-5 py-2.5 bg-brand-primary text-white rounded-xl text-sm font-bold shadow-lg shadow-brand-primary/20 hover:bg-brand-secondary transition-all">Guardar</button>
                </div>
              )}
            </div>
            
            <div className="flex flex-wrap gap-4 sm:gap-12">
              {isEditingSettings ? (
                <div className="grid grid-cols-2 xs:flex xs:flex-wrap gap-4 items-end w-full">
                    <div className="flex-1 min-w-[80px]">
                      <label className="text-[10px] text-brand-muted-2 uppercase font-bold block mb-1.5">Fijos</label>
                      <input type="number" value={localSettings.pctFixed} onChange={e => setLocalSettings({...localSettings, pctFixed: parseInt(e.target.value)})} className="w-full bg-brand-bg border border-brand-muted rounded-lg px-3 py-2 text-sm sm:text-base text-brand-text font-bold" />
                    </div>
                    <div className="flex-1 min-w-[80px]">
                      <label className="text-[10px] text-brand-muted-2 uppercase font-bold block mb-1.5">Variables</label>
                      <input type="number" value={localSettings.pctVariable} onChange={e => setLocalSettings({...localSettings, pctVariable: parseInt(e.target.value)})} className="w-full bg-brand-bg border border-brand-muted rounded-lg px-3 py-2 text-sm sm:text-base text-brand-text font-bold" />
                    </div>
                    <div className="flex-1 min-w-[80px]">
                      <label className="text-[10px] text-brand-muted-2 uppercase font-bold block mb-1.5">Ahorro</label>
                      <input type="number" value={localSettings.pctSavings} onChange={e => setLocalSettings({...localSettings, pctSavings: parseInt(e.target.value)})} className="w-full bg-brand-bg border border-brand-muted rounded-lg px-3 py-2 text-sm sm:text-base text-brand-text font-bold" />
                    </div>
                    <div className={cn("col-span-2 xs:col-span-1 text-[10px] font-black px-4 py-2 rounded-lg flex items-center justify-center gap-2", (localSettings.pctFixed + localSettings.pctVariable + localSettings.pctSavings === 100) ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600")}>
                      {localSettings.pctFixed + localSettings.pctVariable + localSettings.pctSavings === 100 ? <ShieldCheck size={12} /> : <Zap size={12} />}
                      Suma: {localSettings.pctFixed + localSettings.pctVariable + localSettings.pctSavings}%
                    </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-red-500" />
                    <span className="text-xs font-bold text-brand-muted-2 uppercase tracking-wide">Fijos: <span className="text-brand-text ml-1 font-black">{settings.pctFixed}%</span></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-amber-500" />
                    <span className="text-xs font-bold text-brand-muted-2 uppercase tracking-wide">Variables: <span className="text-brand-text ml-1 font-black">{settings.pctVariable}%</span></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span className="text-xs font-bold text-brand-muted-2 uppercase tracking-wide">Ahorro: <span className="text-brand-text ml-1 font-black">{settings.pctSavings}%</span></span>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </div>

        <div className="lg:col-span-1">
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="sleek-card rounded-2xl p-8 h-full flex flex-col"
          >
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-lg font-bold text-brand-text">Balance</h3>
                <p className="text-xs text-brand-muted-2 font-medium">Ingresos vs Gastos</p>
              </div>
              <div className="p-3 bg-brand-bg rounded-xl">
                <ShieldCheck size={20} className="text-emerald-500" />
              </div>
            </div>
            
            <div className="flex-1 min-h-[300px] w-full flex items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={budgetChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={8}
                    dataKey="total"
                    stroke="none"
                  >
                    <Cell fill="#ef4444" name="Gastado" />
                    <Cell fill="#10b981" name="Ahorro" />
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #f1f3f9', borderRadius: '12px', boxShadow: '0 10px 30px rgba(0,0,0,0.05)' }}
                    formatter={(value: number) => formatCurrency(value)}
                  />
                  <Legend iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* Category Analysis - Full Width for better visibility */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="sleek-card rounded-2xl p-4 sm:p-8"
        >
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-lg sm:text-xl font-black text-brand-text">Gastos por Categoría</h3>
              <p className="text-[10px] sm:text-sm text-brand-muted-2 font-medium">Distribución detallada de tus gastos variables</p>
            </div>
            <div className="p-2 sm:p-3 bg-brand-bg rounded-xl">
              <BarChartIcon size={18} className="text-brand-primary" aria-label="Análisis por categoría" />
            </div>
          </div>
          
          <div className="h-[300px] sm:h-[400px] w-full mt-4">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <ReBarChart data={categoryData} layout="vertical" margin={{ top: 5, right: 80, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f3f9" horizontal={false} />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#7c8db5', fontSize: 11, fontWeight: 'extrabold' }}
                    width={110}
                  />
                  <Tooltip 
                    cursor={{ fill: 'rgba(67, 94, 190, 0.05)' }} 
                    contentStyle={{ backgroundColor: '#fff', border: 'none', borderRadius: '12px', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
                    formatter={(value: number) => [formatCurrency(value), 'Gastado']}
                  />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={28}>
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CAT_COLORS[entry.name] || '#435ebe'} />
                    ))}
                    <LabelList 
                      dataKey="value" 
                      position="right" 
                      formatter={(v: number) => formatCurrency(v)}
                      style={{ fill: '#1e293b', fontSize: 11, fontWeight: '900' }}
                      offset={12}
                    />
                  </Bar>
                </ReBarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-brand-muted-2">
                <Target size={48} className="opacity-10 mb-4" />
                <p className="text-[11px] font-bold uppercase tracking-widest">Sin registros este mes</p>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Projection Section */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="sleek-card rounded-2xl p-4 sm:p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="text-lg sm:text-xl font-black text-brand-text">Proyección a 18 Meses</h3>
            <p className="text-[10px] sm:text-sm text-brand-muted-2 font-medium">Estimación de disponibilidad financiera futura</p>
          </div>
          <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-xl bg-brand-bg flex items-center justify-center text-brand-primary border border-brand-muted">
             <ArrowRight size={18} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
           <div className="lg:col-span-3 h-[250px] sm:h-[300px]">
             <ResponsiveContainer width="100%" height="100%">
               <AreaChart data={projectionData}>
                 <defs>
                   <linearGradient id="colorAvail" x1="0" y1="0" x2="0" y2="1">
                     <stop offset="5%" stopColor="#435ebe" stopOpacity={0.3}/>
                     <stop offset="95%" stopColor="#435ebe" stopOpacity={0}/>
                   </linearGradient>
                 </defs>
                 <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f3f9" />
                 <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold', fill: '#7c8db5' }} />
                 <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold', fill: '#7c8db5' }} tickFormatter={(val) => `$${val/1000}k`} />
                 <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 40px rgba(0,0,0,0.1)' }} />
                 <Area type="monotone" dataKey="available" stroke="#435ebe" strokeWidth={3} fillOpacity={1} fill="url(#colorAvail)" name="Disp. Libre" />
               </AreaChart>
             </ResponsiveContainer>
           </div>
           
           <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 no-scrollbar">
              {projectionData.map((d, i) => (
                <div key={i} className="space-y-2">
                  <button
                    onClick={() => setSelectedMonthIdx(selectedMonthIdx === i ? null : i)}
                    className={cn(
                      "w-full flex items-center justify-between p-4 rounded-xl transition-all border",
                      d.available < 0 
                        ? "bg-red-50/50 border-red-100 hover:bg-red-50" 
                        : "bg-brand-bg/30 border-brand-muted hover:bg-brand-bg/50",
                      selectedMonthIdx === i && "ring-2 ring-brand-primary border-transparent"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-white rounded-lg shadow-sm">
                        <Calendar size={14} className="text-brand-primary" />
                      </div>
                      <div className="text-left">
                        <div className="text-[10px] font-black uppercase tracking-widest text-brand-muted-2">{d.month}</div>
                        <div className={cn(
                          "text-sm font-bold",
                          d.available < 0 ? "text-red-600" : "text-brand-text"
                        )}>
                          {formatCurrency(d.available)}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <div className="text-right hidden xs:block">
                        <div className="text-[8px] font-black text-brand-muted-2 uppercase italic">Libre</div>
                        <div className="text-[10px] font-bold text-brand-text">
                          {/* BUG 2: Fix zero division */}
                          {d.income > 0 ? ((d.available / d.income) * 100).toFixed(0) : 0}%
                        </div>
                      </div>
                      <ChevronRight size={14} className={cn(
                        "text-brand-muted-2 transition-transform",
                        selectedMonthIdx === i && "rotate-90"
                      )} />
                    </div>
                  </button>

                  <AnimatePresence>
                    {selectedMonthIdx === i && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="p-4 bg-white border border-brand-muted rounded-xl space-y-2.5 shadow-sm">
                          <div className="flex items-center justify-between border-b border-brand-bg pb-2 mb-1">
                             <div className="text-[10px] font-black uppercase tracking-widest text-brand-muted-2 text-left">Desglose de Gastos</div>
                             <div className="text-[10px] font-black text-brand-text">{formatCurrency(d.commitments)}</div>
                          </div>
                          {d.details.length > 0 ? d.details.map((detail, idx) => (
                            <div key={idx} className="flex justify-between items-center py-1 border-b border-brand-bg/50 last:border-0">
                               <div className="flex items-center gap-2 truncate pr-2">
                                  <span className={cn(
                                    "text-[7px] font-black px-1.5 py-0.5 rounded leading-none w-10 text-center",
                                    detail.type === 'Cuota' ? "bg-amber-100 text-amber-600" : (detail.type === 'Sub' ? "bg-purple-100 text-purple-600" : "bg-blue-100 text-blue-600")
                                  )}>{detail.type}</span>
                                  <span className="text-[11px] font-bold text-brand-text truncate">{detail.name}</span>
                               </div>
                               <div className="text-[11px] font-mono font-bold text-red-500 shrink-0">
                                 {formatCurrency(detail.amount)}
                               </div>
                            </div>
                          )) : (
                            <div className="text-center py-4 text-[10px] font-bold text-brand-muted-2 uppercase italic">Sin gastos fijos</div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
           </div>
        </div>
      </motion.div>
    </div>
  );
}
