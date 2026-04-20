import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Trash2, 
  Edit2,
  Wallet,
  Calendar,
  DollarSign,
  Tag,
  CreditCard,
  Briefcase,
  FileText, 
  ShoppingCart,
  CheckCircle2, 
  Circle, 
  AlertCircle,
  Settings,
  X
} from 'lucide-react';
import { Income, FixedExpense, VariableExpense, UserSettings, CAT_COLORS, BANKS } from '@/src/types';
import { formatCurrency, cn, parseNumeric } from '@/src/lib/utils';

interface IncomeProps {
  items: Income[];
  settings: UserSettings;
  onAdd: (data: Omit<Income, 'id'>) => void;
  onUpdate: (id: string, data: Partial<Income>) => void;
  onDelete: (id: string) => void;
  selectedMonth: string;
}

export function IncomeView({ items, settings, onAdd, onUpdate, onDelete, selectedMonth }: IncomeProps) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const QUICK_INCOME = ['ROIVLE', 'Cole', 'Extra', 'Freelance'];

  const handleAdd = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!name || !amount) return;
    
    if (editingId) {
      onUpdate(editingId, { name, amount: parseNumeric(amount) });
      setEditingId(null);
    } else {
      onAdd({ name, amount: parseNumeric(amount), month: selectedMonth });
    }
    
    setName('');
    setAmount('');
  };

  const startEdit = (item: Income) => {
    setEditingId(item.id!);
    setName(item.name);
    setAmount(item.amount.toString());
  };

  const total = items.reduce((acc, curr) => acc + curr.amount, 0);

  const distribution = [
    { label: 'Gastos Fijos', pct: settings.pctFixed, color: 'bg-red-500', amount: total * (settings.pctFixed / 100) },
    { label: 'Gastos Variables', pct: settings.pctVariable, color: 'bg-amber-500', amount: total * (settings.pctVariable / 100) },
    { label: 'Inversión/Ahorro', pct: settings.pctSavings, color: 'bg-emerald-500', amount: total * (settings.pctSavings / 100) },
  ];

  return (
    <div className="space-y-8 animate-in fade-in transition-all duration-500">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="sleek-card rounded-2xl p-4 sm:p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-brand-text">{editingId ? 'Editar Ingreso' : 'Agregar Ingreso'}</h2>
            <p className="text-xs sm:text-sm text-brand-muted-2">Sueldos, honorarios o ingresos extra</p>
          </div>
          <button className="bg-brand-bg h-10 w-10 p-0 flex items-center justify-center rounded-xl text-brand-primary">
             <Wallet size={20} />
          </button>
        </div>

        <form onSubmit={handleAdd} className="space-y-6">
          <div className="flex flex-wrap gap-2 sm:gap-3 mb-2">
            {QUICK_INCOME.map(q => (
              <button
                key={q}
                type="button"
                onClick={() => !name && setName(q)}
                className={cn(
                  "px-3 sm:px-4 py-2 rounded-xl text-[10px] sm:text-xs font-black border transition-all",
                  name === q 
                    ? "bg-brand-primary text-white border-brand-primary" 
                    : "bg-brand-bg text-brand-muted-2 border-brand-muted hover:border-brand-primary/50"
                )}
              >
                {q}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          <div className="sm:col-span-2 space-y-1.5">
            <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">Origen / Concepto</label>
            <input
              type="text"
              placeholder="Ej. Salario Mensual"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-brand-bg border border-brand-muted rounded-xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-medium text-brand-text placeholder:text-brand-muted-2/50 text-sm"
            />
          </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">Importe</label>
              <div className="relative">
                <span className="absolute left-5 top-1/2 -translate-y-1/2 text-brand-muted-2 font-bold">$</span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-brand-bg border border-brand-muted rounded-xl pl-10 pr-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-bold text-emerald-600 text-sm"
                />
              </div>
            </div>
          <div className="flex items-end gap-2">
            <button 
              type="submit"
              className="bg-brand-primary text-white flex-1 h-[54px] rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-brand-primary/20 hover:bg-brand-secondary transition-all text-sm"
            >
              <Plus size={20} /> {editingId ? 'Guardar' : 'Registrar'}
            </button>
            {editingId && (
              <button 
                type="button"
                onClick={() => { setEditingId(null); setName(''); setAmount(''); }}
                className="h-[54px] px-4 bg-brand-muted text-brand-muted-2 rounded-xl font-bold hover:bg-brand-muted/80 transition-all text-sm"
              >
                X
              </button>
            )}
          </div>
        </div>
      </form>

        <div className="mt-8 pt-8 border-t border-brand-muted/50">
           <div className="flex items-center justify-between mb-4">
             <h4 className="text-[11px] font-black text-brand-muted-2 uppercase tracking-widest">Distribución del Presupuesto Total</h4>
             <span className="text-sm font-black text-brand-text">Sobre {formatCurrency(total)}</span>
           </div>
           
           <div className="flex h-3 w-full rounded-full overflow-hidden mb-6 bg-brand-bg">
              {distribution.map(item => (
                <div 
                  key={item.label}
                  className={cn("h-full transition-all duration-1000", item.color)}
                  style={{ width: `${item.pct}%` }}
                />
              ))}
           </div>
           
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {distribution.map(item => (
                <div key={item.label} className="p-4 rounded-2xl bg-brand-bg border border-brand-muted/30">
                  <div className="flex items-center gap-2 mb-2">
                    <div className={cn("h-2 w-2 rounded-full", item.color)} />
                    <span className="text-[10px] font-black text-brand-muted-2 uppercase">{item.label} ({item.pct}%)</span>
                  </div>
                  <div className="text-xl font-black text-brand-text">{formatCurrency(item.amount)}</div>
                </div>
              ))}
           </div>
        </div>
      </motion.div>

      <div className="sleek-card rounded-2xl overflow-hidden">
        <div className="px-8 py-6 border-b border-brand-muted flex items-center justify-between h-20">
          <h3 className="font-extrabold text-brand-text">Detalle de Ingresos</h3>
          <div className="flex items-center gap-3">
             <span className="text-[11px] font-bold text-brand-muted-2 uppercase tracking-widest">Total:</span>
             <span className="text-xl font-black text-emerald-600 font-mono">{formatCurrency(total)}</span>
          </div>
        </div>
        
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left table-fixed sm:table-auto">
            <thead className="bg-brand-bg text-brand-muted-2 text-[9px] sm:text-[10px] uppercase tracking-widest font-extrabold">
              <tr>
                <th className="px-3 sm:px-8 py-4 border-b border-brand-muted w-1/2 sm:w-auto">Concepto</th>
                <th className="px-3 sm:px-8 py-4 border-b border-brand-muted w-1/4 sm:w-auto">Importe</th>
                <th className="px-3 sm:px-8 py-4 border-b border-brand-muted text-right w-1/4 sm:w-auto">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-muted">
              {items.length > 0 ? items.map((item) => (
                <tr key={item.id} className="hover:bg-brand-bg/50 transition-colors">
                  <td className="px-3 sm:px-8 py-4 sm:py-5 font-bold text-brand-text text-sm truncate">{item.name}</td>
                  <td className="px-3 sm:px-8 py-4 sm:py-5 text-emerald-600 font-black text-sm">{formatCurrency(item.amount)}</td>
                  <td className="px-3 sm:px-8 py-4 sm:py-5 text-right space-x-1 sm:space-x-2">
                    <button 
                      onClick={() => startEdit(item)}
                      className="p-1.5 sm:p-2 text-brand-muted-2 hover:text-brand-primary hover:bg-brand-primary/10 rounded-lg transition-all"
                    >
                      <Edit2 size={14} className="sm:w-4 sm:h-4" />
                    </button>
                    <button 
                      onClick={() => onDelete(item.id!)}
                      className="p-1.5 sm:p-2 text-brand-muted-2 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                    >
                      <Trash2 size={14} className="sm:w-4 sm:h-4" />
                    </button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={3} className="px-8 py-16 text-center text-brand-muted-2 font-bold uppercase text-[10px] tracking-widest">
                     No se encontraron registros
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// --------------------------------------------------------------------------------

interface FixedProps {
  items: FixedExpense[];
  onAdd: (data: Omit<FixedExpense, 'id'>) => void;
  onUpdate: (id: string, data: Partial<FixedExpense>) => void;
  onDelete: (id: string) => void;
  onBulkAdd: (items: string[], month: string) => void;
  selectedMonth: string;
  budget: number;
  totalIncome: number;
  installmentsTotal: number;
  subscriptionsTotal: number;
  subscriptionsCount: number;
  settings: UserSettings;
  onUpdateSettings: (s: UserSettings) => void;
}

export function FixedExpensesView({ 
  items, 
  onAdd, 
  onUpdate,
  onDelete, 
  onBulkAdd, 
  selectedMonth, 
  budget,
  totalIncome,
  installmentsTotal,
  subscriptionsTotal,
  subscriptionsCount,
  settings,
  onUpdateSettings
}: FixedProps) {
  const [day, setDay] = useState(new Date().getDate().toString());
  const [desc, setDesc] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [isManagingTemplates, setIsManagingTemplates] = useState(false);
  const [newTemplate, setNewTemplate] = useState('');

  const commonFixedExpenses = settings.commonFixedExpenses || [];

  const handleAddTemplate = () => {
    if (!newTemplate) return;
    onUpdateSettings({
      ...settings,
      commonFixedExpenses: [...commonFixedExpenses, newTemplate]
    });
    setNewTemplate('');
  };

  const handleDeleteTemplate = (temp: string) => {
    onUpdateSettings({
      ...settings,
      commonFixedExpenses: commonFixedExpenses.filter(t => t !== temp)
    });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const finalDesc = showCustom ? customDesc : desc;
    if (!finalDesc || !amount) return;
    
    if (editingId) {
      onUpdate(editingId, { day: parseInt(day), description: finalDesc, amount: parseNumeric(amount) });
      setEditingId(null);
    } else {
      onAdd({ day: parseInt(day), description: finalDesc, amount: parseNumeric(amount), month: selectedMonth });
    }
    
    setDesc('');
    setCustomDesc('');
    setAmount('');
    setShowCustom(false);
  };

  const startEdit = (item: FixedExpense) => {
    setEditingId(item.id!);
    setDay(item.day.toString());
    if (commonFixedExpenses.includes(item.description)) {
      setDesc(item.description);
      setShowCustom(false);
    } else {
      setShowCustom(true);
      setCustomDesc(item.description);
      setDesc('OTHER');
    }
    setAmount(item.amount.toString());
  };

  const totalManual = items.reduce((acc, curr) => acc + curr.amount, 0);
  const totalExpenses = totalManual + installmentsTotal + subscriptionsTotal;

  const QUICK_FIXED = commonFixedExpenses.slice(0, 7);

  // Running balance logic - Starts from Budget as seen in user image
  const sortedItems = [...items].sort((a,b) => a.day - b.day);
  let currentBalance = budget - installmentsTotal - subscriptionsTotal;

  // Control de pendientes
  const registeredDescriptions = items.map(i => i.description.toLowerCase());
  const pending = commonFixedExpenses.filter(e => !registeredDescriptions.includes(e.toLowerCase()));

  return (
    <div className="space-y-8 animate-in fade-in transition-all duration-500">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="lg:col-span-2 sleek-card rounded-2xl p-4 sm:p-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-brand-text">{editingId ? 'Editar Gasto' : 'Registrar Gasto Fijo'}</h2>
              <p className="text-xs sm:text-sm text-brand-muted-2 font-medium">Cuentas mensuales obligatorias</p>
            </div>
            <button className="bg-brand-bg h-10 w-10 p-0 flex items-center justify-center rounded-xl text-red-500 shadow-sm border border-brand-muted">
               <FileText size={20} />
            </button>
          </div>

          <form onSubmit={handleAdd} className="space-y-6">
            <div className="flex flex-wrap gap-2 mb-2">
              {QUICK_FIXED.map(q => (
                <button
                  key={q}
                  type="button"
                  onClick={() => { if(!desc) setDesc(q); setShowCustom(false); }}
                  className={cn(
                    "px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-[9px] sm:text-[10px] font-black border uppercase transition-all",
                    desc === q && !showCustom
                      ? "bg-brand-primary text-white border-brand-primary" 
                      : "bg-brand-bg text-brand-muted-2 border-brand-muted hover:border-brand-primary/40"
                  )}
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">Día Vencimiento</label>
                <input
                  type="number"
                  min="1" max="31"
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                  className="w-full bg-brand-bg border border-brand-muted rounded-xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-bold text-brand-text text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">Concepto</label>
                <select
                  value={showCustom ? 'OTHER' : desc}
                  onChange={(e) => {
                    if (e.target.value === 'OTHER') {
                      setShowCustom(true);
                      setDesc('');
                    } else {
                      setShowCustom(false);
                      setDesc(e.target.value);
                    }
                  }}
                  className="w-full bg-brand-bg border border-brand-muted rounded-xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-bold text-brand-text appearance-none text-sm"
                >
                  <option value="">Seleccionar...</option>
                  {commonFixedExpenses.map(c => (
                    <option key={c} value={c} className="bg-brand-card">{c}</option>
                  ))}
                  <option value="OTHER" className="bg-brand-card text-brand-primary">Otro concepto...</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">Importe</label>
                <div className="relative">
                  <span className="absolute left-5 top-1/2 -translate-y-1/2 text-brand-muted-2 font-bold">$</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-muted rounded-xl pl-10 pr-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-bold text-red-600 font-mono text-sm"
                  />
                </div>
              </div>
            </div>

            <AnimatePresence>
              {showCustom && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="space-y-1.5">
                  <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">Descripción Personalizada</label>
                  <input
                    type="text"
                    placeholder="Escribe el nombre del gasto..."
                    value={customDesc}
                    onChange={(e) => setCustomDesc(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-muted rounded-xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-medium text-brand-text text-sm"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex gap-4">
              {editingId && (
                <button 
                  type="button"
                  onClick={() => { setEditingId(null); setDesc(''); setAmount(''); setDay(new Date().getDate().toString()); }}
                  className="flex-1 h-[54px] rounded-xl font-bold bg-brand-muted text-brand-muted-2 hover:bg-brand-muted/80 transition-all text-sm"
                >
                  X
                </button>
              )}
              <button 
                type="submit"
                className="bg-brand-primary text-white flex-[3] h-[54px] rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-brand-primary/20 hover:bg-brand-secondary transition-all active:scale-95 text-sm"
              >
                <Plus size={20} /> {editingId ? 'Guardar' : 'Registrar'}
              </button>
            </div>
          </form>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="sleek-card rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <AlertCircle size={18} className="text-amber-500" />
              <h3 className="font-extrabold text-brand-text text-sm">Control de Pagos</h3>
            </div>
            <button 
              onClick={() => setIsManagingTemplates(!isManagingTemplates)}
              className={cn("p-2 rounded-lg transition-all", isManagingTemplates ? "bg-brand-primary text-white" : "bg-brand-bg text-brand-muted-2 hover:text-brand-primary")}
            >
              <Settings size={14} />
            </button>
          </div>
          
          {isManagingTemplates ? (
            <div className="flex-1 flex flex-col gap-4 animate-in fade-in duration-300">
               <div className="flex gap-2">
                 <input 
                    placeholder="Nuevo concepto..." 
                    value={newTemplate} 
                    onChange={e => setNewTemplate(e.target.value)}
                    className="flex-1 bg-brand-bg px-3 py-2 rounded-xl text-xs font-bold outline-none border border-brand-muted"
                 />
                 <button onClick={handleAddTemplate} className="bg-brand-primary text-white h-10 w-10 flex items-center justify-center rounded-xl"><Plus size={16}/></button>
               </div>
               <div className="flex-1 overflow-y-auto space-y-2 max-h-[220px] pr-2 custom-scrollbar">
                  {commonFixedExpenses.map(t => (
                    <div key={t} className="flex justify-between items-center p-2.5 bg-brand-bg rounded-lg border border-brand-muted/30 hover:border-brand-primary/30 transition-all">
                      <span className="text-[10px] font-bold text-brand-text truncate pr-2">{t}</span>
                      <button onClick={() => {
                           if(window.confirm(`¿Eliminar "${t}" de la lista de conceptos?`)) {
                             handleDeleteTemplate(t);
                           }
                         }} className="text-red-400 hover:text-red-600 p-1"
                       >
                         <Trash2 size={14}/>
                       </button>
                    </div>
                  ))}
               </div>
               <button onClick={() => setIsManagingTemplates(false)} className="w-full py-3 bg-brand-text text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-brand-text/10 hover:bg-brand-text/90 transition-all">Finalizar</button>
            </div>
          ) : (
            <>
              {items.length === 0 && (
                <button 
                  onClick={() => onBulkAdd(commonFixedExpenses, selectedMonth)}
                  className="mb-6 w-full py-3 bg-brand-primary/10 text-brand-primary border border-brand-primary/20 rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-brand-primary hover:text-white transition-all flex items-center justify-center gap-2"
                >
                  <Plus size={14} /> Cargar Lista de {selectedMonth}
                </button>
              )}

              <div className="flex-1 space-y-2 overflow-y-auto max-h-[280px] custom-scrollbar pr-2">
                {commonFixedExpenses.map(expense => {
                  const isPaid = registeredDescriptions.includes(expense.toLowerCase());
                  return (
                    <div 
                      key={expense} 
                      className={cn(
                        "flex items-center justify-between p-3 rounded-xl border transition-all",
                        isPaid ? "bg-emerald-50 border-emerald-100 opacity-60" : "bg-brand-bg border-brand-muted"
                      )}
                    >
                      <span className={cn("text-xs font-bold", isPaid ? "text-emerald-700" : "text-brand-text")}>
                        {expense}
                      </span>
                      {isPaid ? (
                        <CheckCircle2 size={16} className="text-emerald-500" />
                      ) : (
                        <Circle size={16} className="text-brand-muted-2" />
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="mt-6 pt-4 border-t border-brand-muted flex items-center justify-between">
                <div className="text-[10px] font-black text-brand-muted-2 uppercase tracking-widest">Progreso</div>
                <div className="text-[10px] font-black text-brand-text uppercase tracking-widest">
                  {commonFixedExpenses.length - pending.length} / {commonFixedExpenses.length}
                </div>
              </div>
              <div className="w-full bg-brand-bg h-1.5 rounded-full mt-2 overflow-hidden border border-brand-muted/40">
                  <div 
                    className="bg-emerald-500 h-full transition-all duration-500" 
                    style={{ width: `${commonFixedExpenses.length > 0 ? ((commonFixedExpenses.length - pending.length) / commonFixedExpenses.length) * 100 : 0}%` }}
                  />
              </div>
            </>
          )}
        </motion.div>
      </div>

      <div className="sleek-card rounded-2xl overflow-hidden">
        <div className="px-8 py-6 border-b border-brand-muted flex flex-wrap items-center justify-between gap-4">
          <h3 className="font-extrabold text-brand-text">Lista de gastos fijos</h3>
          <div className="flex items-center gap-6">
             <div className="flex items-center gap-2">
               <span className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest">Total:</span>
               <span className="text-sm font-black text-red-600 font-mono">{formatCurrency(totalExpenses)}</span>
             </div>
             <div className="flex items-center gap-2">
               <span className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest">Presupuesto:</span>
               <span className="text-sm font-black text-brand-text font-mono">{formatCurrency(budget)}</span>
             </div>
             <div className="flex items-center gap-2">
               <span className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest">Restante:</span>
               <span className={cn(
                 "text-sm font-black font-mono",
                 (budget - totalExpenses) >= 0 ? "text-emerald-500" : "text-red-500"
               )}>
                 {formatCurrency(budget - totalExpenses)}
               </span>
             </div>
          </div>
        </div>
        
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left table-fixed sm:table-auto">
            <thead className="bg-[#1e293b] text-brand-muted-2 text-[9px] sm:text-[10px] uppercase tracking-widest font-extrabold">
              <tr>
                <th className="px-2 sm:px-8 py-3 border-b border-brand-muted/50 w-[12%] sm:w-auto">DIA</th>
                <th className="px-1 sm:px-8 py-3 border-b border-brand-muted/50 w-[48%] sm:w-auto">DESCRIP</th>
                <th className="px-1 sm:px-8 py-3 border-b border-brand-muted/50 w-[30%] sm:w-auto">IMPORTE</th>
                <th className="px-2 sm:px-8 py-3 border-b border-brand-muted/50 w-[20%] sm:w-auto hidden xs:table-cell">SALDO</th>
                <th className="px-2 sm:px-8 py-3 border-b border-brand-muted/50 text-right w-[10%] sm:w-auto">ACC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-muted/30">
              {/* Auto Rows */}
              <tr className="bg-brand-primary/5">
                <td className="px-2 sm:px-8 py-3 sm:py-4 text-brand-muted-2 font-bold text-[10px] sm:text-base text-center sm:text-left">—</td>
                <td className="px-1 sm:px-8 py-3 sm:py-4 font-bold text-brand-text text-[10px] sm:text-base truncate">[Auto] Tarjetas</td>
                <td className="px-1 sm:px-8 py-3 sm:py-4 text-red-600 font-black text-[10px] sm:text-base">{formatCurrency(installmentsTotal)}</td>
                <td className="px-2 sm:px-8 py-3 sm:py-4 text-brand-muted-2 text-xs hidden xs:table-cell">—</td>
                <td className="px-2 sm:px-8 py-3 sm:py-4 text-right">—</td>
              </tr>
              <tr className="bg-brand-primary/5">
                <td className="px-2 sm:px-8 py-3 sm:py-4 text-brand-muted-2 font-bold text-[10px] sm:text-base text-center sm:text-left">—</td>
                <td className="px-1 sm:px-8 py-3 sm:py-4 font-bold text-brand-text text-[10px] sm:text-base truncate">[Auto] Subs ({subscriptionsCount})</td>
                <td className="px-1 sm:px-8 py-3 sm:py-4 text-red-600 font-black text-[10px] sm:text-base">{formatCurrency(subscriptionsTotal)}</td>
                <td className="px-2 sm:px-8 py-3 sm:py-4 text-brand-muted-2 text-xs hidden xs:table-cell">—</td>
                <td className="px-2 sm:px-8 py-3 sm:py-4 text-right">—</td>
              </tr>

              {/* Dynamic Rows */}
              {sortedItems.map((item) => {
                currentBalance -= item.amount;
                return (
                  <tr key={item.id} className="hover:bg-brand-bg/50 transition-colors">
                    <td className="px-2 sm:px-8 py-4 sm:py-5 text-brand-muted-2 font-bold text-[10px] sm:text-base text-center sm:text-left">{item.day}</td>
                    <td className="px-1 sm:px-8 py-4 sm:py-5 font-bold text-brand-text text-[10px] sm:text-base truncate">{item.description}</td>
                    <td className="px-1 sm:px-8 py-4 sm:py-5 text-red-600 font-black text-[10px] sm:text-base">{formatCurrency(item.amount)}</td>
                    <td className="px-2 sm:px-8 py-4 sm:py-5 text-brand-text font-black text-[10px] sm:text-base hidden xs:table-cell">{formatCurrency(currentBalance)}</td>
                    <td className="px-2 sm:px-8 py-4 sm:py-5 text-right whitespace-nowrap">
                      <div className="flex justify-end gap-1 sm:gap-2">
                        <button 
                          onClick={() => startEdit(item)}
                          className="p-1.5 sm:p-2 bg-brand-muted/50 text-brand-muted-2 hover:text-brand-primary rounded-lg transition-all"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button 
                          onClick={() => onDelete(item.id!)}
                          className="p-1.5 sm:p-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-all"
                        >
                          <Trash2 size={13} strokeWidth={2.5} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-8 py-16 text-center text-brand-muted-2 font-bold uppercase text-[11px] tracking-widest">
                     No se encontraron registros manuales
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface VariableProps {
  items: VariableExpense[];
  onAdd: (data: Omit<VariableExpense, 'id'>) => void;
  onUpdate: (id: string, data: Partial<VariableExpense>) => void;
  onDelete: (id: string) => void;
  selectedMonth: string;
  budget: number;
  settings: UserSettings;
  onUpdateSettings: (s: UserSettings) => void;
}

export function VariableExpensesView({ items, onAdd, onUpdate, onDelete, selectedMonth, budget, settings, onUpdateSettings }: VariableProps) {
  const categories = settings.variableCategories || [];
  const [day, setDay] = useState(new Date().getDate().toString());
  const [category, setCategory] = useState(categories[0] || 'Otros');
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [isManagingCats, setIsManagingCats] = useState(false);
  const [newCat, setNewCat] = useState('');

  const handleAddCat = () => {
    if (!newCat) return;
    onUpdateSettings({
      ...settings,
      variableCategories: [...categories, newCat]
    });
    setNewCat('');
  };

  const handleDeleteCat = (cat: string) => {
    onUpdateSettings({
      ...settings,
      variableCategories: categories.filter(c => c !== cat)
    });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount) return;
    
    if (editingId) {
      onUpdate(editingId, { day: parseInt(day), category, description: desc, amount: parseNumeric(amount) });
      setEditingId(null);
    } else {
      onAdd({ day: parseInt(day), category, description: desc, amount: parseNumeric(amount), month: selectedMonth });
    }
    
    setDesc('');
    setAmount('');
  };

  const startEdit = (item: VariableExpense) => {
    setEditingId(item.id!);
    setDay(item.day.toString());
    setCategory(item.category);
    setDesc(item.description);
    setAmount(item.amount.toString());
  };

  const total = items.reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <div className="space-y-8 animate-in fade-in transition-all duration-500">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="sleek-card rounded-2xl p-4 sm:p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-brand-text">Gastos Variables</h2>
            <p className="text-xs sm:text-sm text-brand-muted-2 font-medium">Consumos del día a día</p>
          </div>
          <div className="flex gap-2">
             <button 
                onClick={() => setIsManagingCats(!isManagingCats)}
                className={cn("h-10 w-10 flex items-center justify-center rounded-xl transition-all border", isManagingCats ? "bg-brand-primary text-white border-brand-primary" : "bg-brand-bg text-brand-muted-2 hover:text-brand-primary border-brand-muted")}
             >
                <Settings size={20} />
             </button>
             <button className="bg-brand-bg h-10 w-10 p-0 flex items-center justify-center rounded-xl text-amber-500 shadow-sm border border-brand-muted pointer-events-none">
                <ShoppingCart size={20} />
             </button>
          </div>
        </div>

        {isManagingCats && (
          <div className="mb-8 p-6 bg-brand-bg rounded-2xl border border-brand-muted animate-in slide-in-from-top-4 duration-300">
             <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-black text-brand-text uppercase">Administrar Categorías</h4>
                <button onClick={() => setIsManagingCats(false)}><X size={16}/></button>
             </div>
             <div className="flex gap-2 mb-4">
                <input 
                   placeholder="Nueva categoría..." 
                   value={newCat} 
                   onChange={e => setNewCat(e.target.value)}
                   className="flex-1 bg-white px-4 py-2 rounded-xl text-xs font-bold outline-none border border-brand-muted"
                />
                <button onClick={handleAddCat} className="bg-brand-primary text-white px-4 rounded-xl font-bold text-xs">Agregar</button>
             </div>
             <div className="flex flex-wrap gap-2">
                {categories.map(c => (
                  <div key={c} className="flex items-center gap-2 px-3 py-1.5 bg-white rounded-lg border border-brand-muted group">
                     <span className="text-[10px] font-bold text-brand-text">{c}</span>
                     <button 
                       onClick={() => {
                         if(window.confirm(`¿Eliminar la categoría "${c}"?`)) {
                           handleDeleteCat(c);
                         }
                       }} 
                       className="text-red-400 hover:text-red-600 transition-colors"
                     >
                       <Trash2 size={12}/>
                     </button>
                  </div>
                ))}
             </div>
          </div>
        )}

        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-6">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">Día</label>
            <input
              type="number"
              placeholder="Día"
              min="1" max="31"
              value={day}
              onChange={(e) => setDay(e.target.value)}
              className="w-full bg-brand-bg border border-brand-muted rounded-xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-bold text-brand-text placeholder:text-brand-muted-2/50 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">Categoría</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-brand-bg border border-brand-muted rounded-xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-bold text-brand-text appearance-none text-sm"
            >
              {categories.map(c => <option key={c} value={c} className="bg-brand-card">{c}</option>)}
            </select>
          </div>
          <div className="space-y-1.5 lg:col-span-1">
            <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">Descripción</label>
            <input
              type="text"
              placeholder="Ej. Supermercado"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className="w-full bg-brand-bg border border-brand-muted rounded-xl px-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-medium text-brand-text placeholder:text-brand-muted-2/50 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest ml-1">Importe</label>
            <div className="relative">
              <span className="absolute left-5 top-1/2 -translate-y-1/2 text-brand-muted-2 font-bold">$</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-brand-bg border border-brand-muted rounded-xl pl-10 pr-5 py-3.5 focus:outline-none focus:ring-2 focus:ring-brand-primary/20 transition-all font-bold text-brand-text text-sm"
              />
            </div>
          </div>
        <div className="flex gap-4 sm:col-span-2 lg:col-span-1 items-end">
          {editingId && (
            <button 
              type="button"
              onClick={() => { setEditingId(null); setDesc(''); setAmount(''); setDay(new Date().getDate().toString()); }}
              className="flex-1 h-[54px] rounded-xl font-bold bg-brand-muted text-brand-muted-2 hover:bg-brand-muted/80 transition-all text-sm"
            >
              X
            </button>
          )}
          <button 
            type="submit"
            className="bg-brand-primary text-white flex-[3] h-[54px] rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-brand-primary/20 hover:bg-brand-secondary transition-all active:scale-95 text-sm"
          >
            <Plus size={20} /> {editingId ? 'Guardar' : 'Registrar'}
          </button>
        </div>
      </form>
    </motion.div>

      <div className="sleek-card rounded-2xl overflow-hidden">
        <div className="px-8 py-6 border-b border-brand-muted flex flex-wrap items-center justify-between gap-4">
          <h3 className="font-extrabold text-brand-text">Historial de Gastos</h3>
          <div className="flex items-center gap-6">
             <div className="flex flex-col items-end">
               <span className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest">Gasto Total:</span>
               <span className="text-xl font-black text-amber-500 font-mono">{formatCurrency(total)}</span>
             </div>
             <div className="w-px h-10 bg-brand-muted" />
             <div className="flex flex-col items-end">
               <span className="text-[10px] font-bold text-brand-muted-2 uppercase tracking-widest">Presupuesto Restante:</span>
               <span className={cn(
                 "text-xl font-black font-mono",
                 (budget - total) >= 0 ? "text-emerald-600" : "text-red-600 underline decoration-2 underline-offset-4"
               )}>
                 {formatCurrency(budget - total)}
               </span>
             </div>
          </div>
        </div>
        
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left table-fixed sm:table-auto">
            <thead className="bg-brand-bg text-brand-muted-2 text-[9px] sm:text-[10px] uppercase tracking-widest font-extrabold">
              <tr>
                <th className="px-2 sm:px-8 py-4 border-b border-brand-muted w-[12%] sm:w-auto">Día</th>
                <th className="px-1 sm:px-8 py-4 border-b border-brand-muted w-[30%] sm:w-auto">Cat</th>
                <th className="px-1 sm:px-8 py-4 border-b border-brand-muted w-[40%] sm:w-auto">Concepto</th>
                <th className="px-1 sm:px-8 py-4 border-b border-brand-muted w-[25%] sm:w-auto">Monto</th>
                <th className="px-2 sm:px-8 py-4 border-b border-brand-muted text-right w-[15%] sm:w-auto">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-muted">
              <AnimatePresence mode="popLayout">
                {items.length > 0 ? items.sort((a,b) => b.day - a.day).map((item) => (
                  <motion.tr 
                    key={item.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="hover:bg-brand-bg/50 transition-colors"
                  >
                    <td className="px-2 sm:px-8 py-4 sm:py-5 text-brand-muted-2 font-bold text-[10px] sm:text-base">{item.day}</td>
                    <td className="px-1 sm:px-8 py-4 sm:py-5">
                      <span 
                        className="px-1.5 sm:px-3 py-0.5 sm:py-1 rounded-full font-bold text-[8px] sm:text-[9px] uppercase tracking-widest truncate block max-w-[45px] sm:max-w-none text-center"
                        style={{ backgroundColor: `${CAT_COLORS[item.category]}15`, color: CAT_COLORS[item.category] }}
                      >
                        {item.category.slice(0, 3)}
                      </span>
                    </td>
                    <td className="px-1 sm:px-8 py-4 sm:py-5 font-bold text-brand-text text-[10px] sm:text-base truncate">{item.description || '—'}</td>
                    <td className="px-1 sm:px-8 py-4 sm:py-5 text-brand-text font-black text-[10px] sm:text-base">{formatCurrency(item.amount)}</td>
                    <td className="px-2 sm:px-8 py-4 sm:py-5 text-right whitespace-nowrap">
                      <div className="flex justify-end gap-1 sm:gap-2">
                        <button 
                          onClick={() => startEdit(item)}
                          className="p-1 sm:p-2 bg-brand-muted/50 text-brand-muted-2 hover:text-brand-primary rounded-lg transition-all"
                        >
                          <Edit2 size={12} />
                        </button>
                        <button 
                          onClick={() => onDelete(item.id!)}
                          className="p-1 sm:p-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-all"
                        >
                          <Trash2 size={12} strokeWidth={2.5} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                )) : (
                  <tr>
                    <td colSpan={5} className="px-8 py-16 text-center text-brand-muted-2 font-bold uppercase text-[11px] tracking-widest">
                       Sin gastos este mes.
                    </td>
                  </tr>
                )}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
