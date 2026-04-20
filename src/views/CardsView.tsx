import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Trash2, 
  Edit2,
  CreditCard,
  RefreshCcw,
  Calendar,
  DollarSign,
  Building,
  Activity
} from 'lucide-react';
import { InstallmentPlan, Subscription, BANKS, USDRates } from '@/src/types';
import { formatCurrency, cn, parseNumeric } from '@/src/lib/utils';
import { format, differenceInMonths } from 'date-fns';

interface CardsProps {
  plans: InstallmentPlan[];
  subscriptions: Subscription[];
  rates?: USDRates;
  onAddPlan: (data: Omit<InstallmentPlan, 'id'>) => void;
  onUpdatePlan: (id: string, data: Partial<InstallmentPlan>) => void;
  onAddSub: (data: Omit<Subscription, 'id'>) => void;
  onUpdateSub: (id: string, data: Partial<Subscription>) => void;
  onDeletePlan: (id: string) => void;
  onDeleteSub: (id: string) => void;
  selectedMonth: string;
}

export function CardsView({ plans, subscriptions, rates, onAddPlan, onUpdatePlan, onAddSub, onUpdateSub, onDeletePlan, onDeleteSub, selectedMonth }: CardsProps) {
  const [activeTab, setActiveTab] = useState<'planes' | 'existentes' | 'subs'>('planes');
  const currentMonthDate = new Date(selectedMonth + '-01');

  // Plan State
  const [pDesc, setPDesc] = useState('');
  const [pTotal, setPTotal] = useState('');
  const [pInst, setPInst] = useState('');
  const [pStart, setPStart] = useState(selectedMonth);
  const [pBank, setPBank] = useState(BANKS[0]);
  const [pInputMode, setPInputMode] = useState<'total' | 'cuota'>('total');
  const [pCurrentInst, setPCurrentInst] = useState('1');
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);

  // Sub State
  const [sName, setSName] = useState('');
  const [sAmt, setSAmt] = useState('');
  const [sType, setSType] = useState<'pesos' | 'usd'>('pesos');
  const blueRate = rates?.blue?.venta || 0;
  const [sRate, setSRate] = useState(blueRate.toString());
  const [sBank, setSBank] = useState('');
  const [editingSubId, setEditingSubId] = useState<string | null>(null);

  // BUG 10: Pre-populate rate when switching to USD
  const handleTypeChange = (newType: 'pesos' | 'usd') => {
    setSType(newType);
    if (newType === 'usd' && (sRate === '0' || !sRate)) {
      setSRate(blueRate.toString());
    }
  };

  const handleAddPlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pDesc || !pTotal || !pInst) return;
    
    let totalAmt = parseNumeric(pTotal);
    let instAmt = totalAmt / parseInt(pInst);

    if (pInputMode === 'cuota') {
      instAmt = parseNumeric(pTotal);
      totalAmt = instAmt * parseInt(pInst);
    }

    // Calculate startMonth if adding an existing plan
    let finalStartMonth = pStart;
    if (activeTab === 'existentes' || parseInt(pCurrentInst) > 1) {
      const current = new Date(selectedMonth + '-01');
      const start = new Date(current);
      start.setMonth(start.getMonth() - (parseInt(pCurrentInst) - 1));
      finalStartMonth = format(start, 'yyyy-MM');
    }
    
    const planData = { 
      description: pDesc, 
      totalAmount: totalAmt,
      installmentAmount: instAmt,
      installments: parseInt(pInst), 
      startMonth: finalStartMonth, 
      bank: pBank 
    };

    if (editingPlanId) {
      onUpdatePlan(editingPlanId, planData);
      setEditingPlanId(null);
    } else {
      onAddPlan(planData);
    }
    
    setPDesc(''); setPTotal(''); setPInst(''); setPCurrentInst('1');
  };

  const startEditPlan = (plan: InstallmentPlan) => {
    setEditingPlanId(plan.id!);
    setPDesc(plan.description);
    setPTotal(plan.totalAmount.toString());
    setPInst(plan.installments.toString());
    setPStart(plan.startMonth);
    setPBank(plan.bank);
  };

  const handleAddSub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sName || !sAmt) return;
    
    const subData = { 
      name: sName, 
      amount: parseNumeric(sAmt), 
      type: sType, 
      dollarRate: parseNumeric(sRate || '0'), 
      bank: sBank, 
      active: true 
    };

    if (editingSubId) {
      onUpdateSub(editingSubId, subData);
      setEditingSubId(null);
    } else {
      onAddSub(subData);
    }
    
    setSName(''); setSAmt('');
  };

  const startEditSub = (sub: Subscription) => {
    setEditingSubId(sub.id!);
    setSName(sub.name);
    setSAmt(sub.amount.toString());
    setSType(sub.type);
    setSRate(sub.dollarRate.toString());
    setSBank(sub.bank);
  };

  const planSummary = plans.reduce((acc, p) => {
    const start = new Date(p.startMonth + '-01');
    const current = new Date(selectedMonth + '-01');
    const monthsDiff = (current.getFullYear() - start.getFullYear()) * 12 + (current.getMonth() - start.getMonth());
    if (monthsDiff >= 0 && monthsDiff < p.installments) {
      return acc + (p.installmentAmount || p.totalAmount / p.installments);
    }
    return acc;
  }, 0);

  const subSummary = subscriptions
    .filter(s => s.active)
    .reduce((acc, s) => acc + (s.type === 'usd' ? s.amount * s.dollarRate : s.amount), 0);

  const cardTotal = planSummary + subSummary;

  return (
    <div className="space-y-12 animate-in fade-in transition-all duration-500">
      {/* 💳 Totals Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="sleek-card rounded-2xl p-6 bg-gradient-to-br from-brand-primary/5 to-transparent border-l-4 border-brand-primary">
          <div className="text-[10px] font-black text-brand-muted-2 uppercase tracking-widest mb-1">Total Cuotas Mes</div>
          <div className="text-2xl font-black text-brand-text">{formatCurrency(planSummary)}</div>
        </div>
        <div className="sleek-card rounded-2xl p-6 bg-gradient-to-br from-purple-500/5 to-transparent border-l-4 border-purple-500">
          <div className="text-[10px] font-black text-brand-muted-2 uppercase tracking-widest mb-1">Total Suscripciones</div>
          <div className="text-2xl font-black text-brand-text">{formatCurrency(subSummary)}</div>
        </div>
        <div className="sleek-card rounded-2xl p-6 bg-gradient-to-br from-emerald-500/5 to-transparent border-l-4 border-emerald-500">
          <div className="text-[10px] font-black text-brand-muted-2 uppercase tracking-widest mb-1">Total Pagos Tarjeta</div>
          <div className="text-2xl font-black text-brand-text">{formatCurrency(cardTotal)}</div>
        </div>
      </div>

      {/* 📑 Tabs Navigation */}
      <div className="flex p-1.5 bg-brand-bg/50 border border-brand-muted/30 rounded-2xl w-full max-w-lg mx-auto">
        {[
          { id: 'planes', label: 'Planes Nuevos', icon: CreditCard },
          { id: 'existentes', label: 'Cuotas Existentes', icon: Building },
          { id: 'subs', label: 'Suscripciones', icon: RefreshCcw }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all",
              activeTab === tab.id 
                ? "bg-white text-brand-primary shadow-lg shadow-brand-primary/5 border border-brand-muted" 
                : "text-brand-muted-2 hover:text-brand-text"
            )}
          >
            <tab.icon size={14} />
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'planes' && (
          <motion.div 
            key="planes"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            className="space-y-8"
          >
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="sleek-card rounded-2xl p-8">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-xl font-extrabold text-brand-text">{editingPlanId ? 'Editar Plan' : 'Nuevo Plan de Cuotas'}</h2>
                  <p className="text-sm text-brand-muted-2 font-medium">Registra compras que dividirás en cuotas</p>
                </div>
                <button className="bg-brand-bg h-10 w-10 p-0 flex items-center justify-center rounded-xl text-brand-primary shadow-sm border border-brand-muted">
                  <CreditCard size={20} />
                </button>
              </div>

              <div className="flex flex-wrap gap-3 mb-10">
                <button
                  type="button"
                  onClick={() => setPInputMode('total')}
                  className={cn(
                    "px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                    pInputMode === 'total' ? "bg-brand-primary text-white shadow-lg shadow-brand-primary/20" : "bg-brand-bg text-brand-muted-2"
                  )}
                >
                  Monto Total
                </button>
                <button
                  type="button"
                  onClick={() => setPInputMode('cuota')}
                  className={cn(
                    "px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                    pInputMode === 'cuota' ? "bg-brand-primary text-white shadow-lg shadow-brand-primary/20" : "bg-brand-bg text-brand-muted-2"
                  )}
                >
                  Monto Cuota
                </button>
              </div>

              <form onSubmit={handleAddPlan} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="space-y-1.5 lg:col-span-1">
                  <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">Concepto / Comercio</label>
                  <input
                    type="text"
                    placeholder="Ej. Smart TV"
                    value={pDesc}
                    onChange={(e) => setPDesc(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-muted rounded-xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-medium text-brand-text placeholder:text-brand-muted-2/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">{pInputMode === 'total' ? 'Monto Total' : 'Valor Cuota'}</label>
                  <div className="relative">
                    <span className="absolute left-5 top-1/2 -translate-y-1/2 text-brand-muted-2 font-bold">$</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={pTotal}
                      onChange={(e) => setPTotal(e.target.value)}
                      className="w-full bg-brand-bg border border-brand-muted rounded-xl pl-10 pr-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-bold text-brand-text"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">Cant. Cuotas</label>
                  <input
                    type="number"
                    placeholder="Ej. 12"
                    value={pInst}
                    onChange={(e) => setPInst(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-muted rounded-xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-bold text-brand-text"
                  />
                </div>
                <div className="space-y-1.5 font-bold">
                  <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">CUOTA ACTUAL</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="1"
                    value={pCurrentInst}
                    onChange={(e) => setPCurrentInst(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-muted rounded-xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-bold text-brand-text"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">Banco / Tarjeta</label>
                  <select
                    value={pBank}
                    onChange={(e) => setPBank(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-muted rounded-xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-bold text-brand-text appearance-none"
                  >
                    {BANKS.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div className="flex items-end gap-2 lg:col-span-1">
                  <button 
                    type="submit"
                    className="bg-brand-primary text-white flex-1 h-[54px] rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-brand-primary/20 hover:bg-brand-secondary transition-all active:scale-95"
                  >
                    <Plus size={20} /> {editingPlanId ? 'Guardar' : 'Registrar'}
                  </button>
                  {editingPlanId && (
                    <button 
                      type="button"
                      onClick={() => { setEditingPlanId(null); setPDesc(''); setPTotal(''); setPInst(''); }}
                      className="h-[54px] px-4 bg-brand-muted text-brand-muted-2 rounded-xl font-bold hover:bg-brand-muted/80 transition-all"
                    >
                      X
                    </button>
                  )}
                </div>
              </form>
            </motion.div>

            <div className="sleek-card rounded-2xl overflow-hidden">
               <div className="px-8 py-6 border-b border-brand-muted flex flex-wrap items-center justify-between gap-4 bg-brand-bg/10">
                 <h3 className="font-extrabold text-brand-text">Lista de planes registrados</h3>
               </div>
               <div className="overflow-x-auto no-scrollbar">
                 <table className="w-full text-left table-fixed sm:table-auto">
                    <thead className="bg-brand-bg text-brand-muted-2 text-[9px] sm:text-[10px] uppercase tracking-widest font-extrabold">
                      <tr>
                        <th className="px-3 sm:px-8 py-4 w-[40%] sm:w-auto">Descripción</th>
                        <th className="px-2 sm:px-8 py-4 w-[25%] sm:w-auto">Cuota</th>
                        <th className="px-2 sm:px-8 py-4 w-[15%] sm:w-auto hidden xs:table-cell">Total</th>
                        <th className="px-2 sm:px-8 py-4 w-[20%] sm:w-auto text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-muted">
                      {plans.map(plan => {
                         const startDate = new Date(plan.startMonth + '-01');
                         const endDate = new Date(startDate);
                         endDate.setMonth(endDate.getMonth() + plan.installments - 1);
                         const monthsDiff = differenceInMonths(currentMonthDate, startDate);
                         const isPaid = monthsDiff >= plan.installments;
                         const isActive = monthsDiff >= 0 && monthsDiff < plan.installments;
                         return (
                           <tr key={plan.id} className={cn("hover:bg-brand-bg/10 transition-colors", isPaid && "opacity-50")}>
                             <td className="px-3 sm:px-8 py-4 sm:py-5">
                               <div className="font-bold text-brand-text text-xs sm:text-sm truncate">{plan.description}</div>
                               <div className="text-[8px] sm:text-[9px] font-black text-brand-muted-2 uppercase tracking-widest mt-0.5 sm:mt-1">
                                 {plan.installments} cuotas
                               </div>
                             </td>
                             <td className="px-2 sm:px-8 py-4 sm:py-5">
                               <div className="font-black text-brand-text text-xs sm:text-sm truncate">
                                 {formatCurrency(plan.installmentAmount || plan.totalAmount / plan.installments)}
                               </div>
                               <div className="mt-1">
                                 <span className={cn(
                                   "px-2 py-0.5 rounded-full text-[7px] sm:text-[8px] font-black uppercase tracking-widest",
                                   isPaid ? "bg-emerald-100 text-emerald-600" : (isActive ? "bg-amber-100 text-amber-600" : "bg-brand-bg text-brand-muted-2")
                                  )}>
                                   {isPaid ? 'Final' : (isActive ? 'En Curso' : 'Pendiente')}
                                 </span>
                               </div>
                             </td>
                             <td className="px-2 sm:px-8 py-4 sm:py-5 hidden xs:table-cell">
                               <div className="text-[10px] sm:text-[11px] font-bold text-brand-text">{formatCurrency(plan.totalAmount)}</div>
                             </td>
                             <td className="px-2 sm:px-8 py-4 sm:py-5 text-right whitespace-nowrap">
                               <div className="flex justify-end gap-1 sm:gap-2">
                                 <button onClick={() => startEditPlan(plan)} aria-label="Editar Plan" className="p-1.5 sm:p-2 text-brand-muted-2 hover:text-brand-primary lg:bg-brand-bg lg:rounded-lg"><Edit2 size={13} /></button>
                                 <button onClick={() => onDeletePlan(plan.id!)} aria-label="Eliminar Plan" className="p-1.5 sm:p-2 text-brand-muted-2 hover:text-red-500 lg:bg-red-50 lg:rounded-lg"><Trash2 size={13} /></button>
                               </div>
                             </td>
                           </tr>
                         );
                      })}
                    </tbody>
                 </table>
               </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'existentes' && (
          <motion.div 
            key="existentes"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-8"
          >
            <div className="sleek-card rounded-2xl overflow-hidden">
              <div className="px-8 py-6 border-b border-brand-muted bg-brand-bg/10 font-extrabold text-brand-text">
                 Progreso de Cuotas del Mes
              </div>
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left table-fixed sm:table-auto">
                  <thead className="bg-brand-bg text-brand-muted-2 text-[9px] sm:text-[10px] uppercase tracking-widest font-extrabold">
                    <tr>
                      <th className="px-3 sm:px-8 py-4 border-b border-brand-muted w-[45%] sm:w-auto">Descripción</th>
                      <th className="px-2 sm:px-8 py-4 border-b border-brand-muted w-[25%] sm:w-auto">Importe</th>
                      <th className="px-2 sm:px-8 py-4 border-b border-brand-muted w-[30%] sm:w-auto">Progreso</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-muted">
                    {plans.length > 0 ? plans.map((plan) => {
                      const startDate = new Date(plan.startMonth + '-01');
                      const endDate = new Date(startDate);
                      endDate.setMonth(endDate.getMonth() + plan.installments - 1);
                      const monthsDiff = differenceInMonths(currentMonthDate, startDate);
                      const currentInst = monthsDiff + 1;
                      const isPaid = monthsDiff >= plan.installments;
                      const isActive = monthsDiff >= 0 && monthsDiff < plan.installments;
                      
                      if (!isActive && !isPaid) return null;

                      return (
                        <tr key={plan.id} className={cn("transition-colors", isPaid && "hidden")}>
                          <td className="px-3 sm:px-8 py-4 sm:py-5">
                            <div className="font-bold text-brand-text text-sx sm:text-sm truncate">{plan.description}</div>
                            <div className="text-[8px] sm:text-[9px] font-black text-brand-muted-2 uppercase tracking-widest mt-0.5 sm:mt-1">
                               {plan.bank}
                            </div>
                          </td>
                          <td className="px-2 sm:px-8 py-4 sm:py-5">
                             <div className="font-black text-brand-text text-xs sm:text-sm">{formatCurrency(plan.installmentAmount || plan.totalAmount / plan.installments)}</div>
                          </td>
                          <td className="px-2 sm:px-8 py-4 sm:py-5">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                               <div className="flex-1 h-1.5 sm:h-2 bg-brand-bg rounded-full overflow-hidden">
                                  <div className="h-full bg-brand-primary" style={{ width: `${(Math.min(currentInst, plan.installments) / plan.installments) * 100}%` }} />
                               </div>
                               <span className="text-[9px] sm:text-[10px] font-black text-brand-text whitespace-nowrap">{currentInst}/{plan.installments}</span>
                            </div>
                          </td>
                        </tr>
                      );
                    }) : (
                      <tr>
                        <td colSpan={3} className="px-8 py-16 text-center text-brand-muted-2 font-bold uppercase text-[11px] tracking-widest">
                           No hay planes activos
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'subs' && (
          <motion.div 
            key="subs"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-8"
          >
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="sleek-card rounded-2xl p-8">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-xl font-extrabold text-brand-text">{editingSubId ? 'Editar Suscripción' : 'Servicios Recurrentes'}</h2>
                  <p className="text-sm text-brand-muted-2 font-medium">Gestiona Netflix, Spotify, iCloud y otros servicios</p>
                </div>
                <button className="bg-brand-bg h-10 w-10 p-0 flex items-center justify-center rounded-xl text-brand-primary shadow-sm border border-brand-muted">
                  <RefreshCcw size={20} />
                </button>
              </div>

              <form onSubmit={handleAddSub} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                <div className="space-y-1.5 lg:col-span-1">
                  <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">Nombre Servicio</label>
                  <input
                    type="text"
                    placeholder="Ej. Netflix"
                    value={sName}
                    onChange={(e) => setSName(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-muted rounded-xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-medium text-brand-text placeholder:text-brand-muted-2/50"
                  />
                </div>
                <div className="space-y-1.5 lg:col-span-1">
                   <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">Importe y Moneda</label>
                   <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={sAmt}
                      onChange={(e) => setSAmt(e.target.value)}
                      className="w-full bg-brand-bg border border-brand-muted rounded-xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-bold text-brand-text"
                    />
                    <select
                      value={sType}
                      onChange={(e) => handleTypeChange(e.target.value as 'pesos' | 'usd')}
                      className="bg-brand-bg border border-brand-muted rounded-xl px-3 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-bold text-brand-text w-24 appearance-none text-center"
                    >
                      <option value="pesos" className="bg-brand-card">ARS</option>
                      <option value="usd" className="bg-brand-card">USD</option>
                    </select>
                  </div>
                </div>
                
                {sType === 'usd' && (
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">Cotización Blue</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="Cotización"
                      value={sRate}
                      onChange={(e) => setSRate(e.target.value)}
                      className="w-full bg-brand-bg border border-brand-muted rounded-xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-bold text-brand-text"
                    />
                  </div>
                )}
                
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">Medio de Pago</label>
                  <input
                    type="text"
                    placeholder="Banco / Tarjeta"
                    value={sBank}
                    onChange={(e) => setSBank(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-muted rounded-xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-medium text-brand-text placeholder:text-brand-muted-2/50"
                  />
                </div>
                
                <div className="flex items-end gap-2">
                  <button 
                    type="submit"
                    className="bg-brand-primary text-white flex-1 h-[54px] rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-brand-primary/20 hover:bg-brand-secondary transition-all active:scale-95"
                  >
                    <Plus size={20} /> {editingSubId ? 'Guardar' : 'Registrar'}
                  </button>
                  {editingSubId && (
                    <button 
                      type="button"
                      onClick={() => { setEditingSubId(null); setSName(''); setSAmt(''); }}
                      className="h-[54px] px-4 bg-brand-muted text-brand-muted-2 rounded-xl font-bold hover:bg-brand-muted/80 transition-all"
                    >
                      Cancelar
                    </button>
                  )}
                </div>
              </form>
            </motion.div>

            <div className="sleek-card rounded-2xl overflow-hidden">
               <div className="px-8 py-6 border-b border-brand-muted bg-brand-bg/10 font-extrabold text-brand-text">
                  Detalle de Suscripciones
               </div>
               <div className="overflow-x-auto no-scrollbar">
                 <table className="w-full text-left table-fixed sm:table-auto">
                   <thead className="bg-brand-bg text-brand-muted-2 text-[9px] sm:text-[10px] uppercase tracking-widest font-extrabold">
                     <tr>
                       <th className="px-3 sm:px-8 py-4 border-b border-brand-muted w-[40%] sm:w-auto">Servicio</th>
                       <th className="px-2 sm:px-8 py-4 border-b border-brand-muted w-[35%] sm:w-auto text-emerald-600">Equiv. ARS</th>
                       <th className="px-2 sm:px-8 py-4 border-b border-brand-muted w-[25%] sm:w-auto text-right">Acciones</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-brand-muted">
                     {subscriptions.length > 0 ? subscriptions.map((sub) => {
                       const totalArs = sub.type === 'usd' ? sub.amount * sub.dollarRate : sub.amount;
                       return (
                         <tr key={sub.id} className="hover:bg-brand-bg/50 transition-colors">
                           <td className="px-3 sm:px-8 py-4 sm:py-5">
                             <div className="font-bold text-brand-text text-xs sm:text-sm truncate">{sub.name}</div>
                             <div className="text-[8px] sm:text-[10px] font-bold text-brand-muted-2 uppercase mt-0.5">{sub.amount} {sub.type === 'usd' ? 'USD' : 'ARS'}</div>
                           </td>
                           <td className="px-2 sm:px-8 py-4 sm:py-5 font-black text-emerald-600 text-xs sm:text-sm">{formatCurrency(totalArs)}</td>
                           <td className="px-2 sm:px-8 py-4 sm:py-5 text-right whitespace-nowrap">
                             <div className="flex justify-end gap-1 sm:gap-2">
                               <button onClick={() => startEditSub(sub)} aria-label="Editar Suscripción" className="p-1.5 sm:p-2 text-brand-muted-2 hover:text-brand-primary lg:bg-brand-bg lg:rounded-lg transition-all"><Edit2 size={13} /></button>
                               <button onClick={() => onDeleteSub(sub.id!)} aria-label="Eliminar Suscripción" className="p-1.5 sm:p-2 text-brand-muted-2 hover:text-red-500 lg:bg-red-50 lg:rounded-lg transition-all"><Trash2 size={13} /></button>
                             </div>
                           </td>
                         </tr>
                       );
                     }) : (
                       <tr>
                         <td colSpan={3} className="px-8 py-16 text-center text-brand-muted-2 font-bold uppercase text-[11px] tracking-widest">
                            Sin suscripciones
                         </td>
                       </tr>
                     )}
                   </tbody>
                 </table>
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

