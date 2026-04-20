import React from 'react';
import { motion } from 'framer-motion';
import { 
  History, 
  TrendingUp, 
  TrendingDown, 
  AlertCircle,
  BarChart3,
  LineChart as LineChartIcon,
  Sparkles
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend
} from 'recharts';
import { formatCurrency, cn } from '@/src/lib/utils';

export function HistoryView() {
  // Mock data for history (Since we don't have historical data stored yet)
  const historyData = [
    { month: 'Nov', balance: 450000, savings: 80000 },
    { month: 'Dic', balance: 520000, savings: 95000 },
    { month: 'Ene', balance: 480000, savings: 75000 },
    { month: 'Feb', balance: 590000, savings: 120000 },
    { month: 'Mar', balance: 650000, savings: 140000 },
    { month: 'Abr', balance: 710000, savings: 165000 },
  ];

  return (
    <div className="space-y-10 animate-in fade-in transition-all duration-500">
      {/* 📊 Evolution Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="sleek-card rounded-2xl p-8">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-extrabold text-brand-text flex items-center gap-2">
              <LineChartIcon size={20} className="text-brand-primary" />
              Evolución de Patrimonio
            </h3>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historyData}>
                <defs>
                  <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700 }} />
                <YAxis hide />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                  formatter={(val: number) => [formatCurrency(val), 'Saldo']}
                />
                <Area type="monotone" dataKey="balance" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorBalance)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="sleek-card rounded-2xl p-8">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-extrabold text-brand-text flex items-center gap-2">
              <TrendingUp size={20} className="text-emerald-500" />
              Tasa de Ahorro Mensual
            </h3>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={historyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 700 }} />
                <YAxis hide />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                  formatter={(val: number) => [formatCurrency(val), 'Ahorro']}
                />
                <Bar dataKey="savings" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* 🤖 AI Insights (Skeleton for future implementation) */}
      <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="bg-brand-primary/5 border border-brand-primary/20 rounded-3xl p-8 overflow-hidden relative">
         <div className="absolute top-0 right-0 p-8 opacity-5">
            <Sparkles size={120} className="text-brand-primary" />
         </div>
         <div className="relative">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-10 w-10 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary">
                <Sparkles size={20} />
              </div>
              <h3 className="text-lg font-black text-brand-primary tracking-tight">AI Financial Insights</h3>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               {/* BUG 5: Temporarily commented out hardcoded insights */}
               {/*
               <div className="bg-white/80 p-6 rounded-2xl border border-brand-primary/10 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <TrendingUp size={16} className="text-emerald-500" />
                    <h4 className="text-[10px] font-black uppercase text-brand-muted-2 tracking-widest">Patrón de ahorro</h4>
                  </div>
                  <p className="text-sm font-bold text-brand-text leading-relaxed">
                    Tu tasa de ahorro ha incrementado un <span className="text-emerald-600">12%</span> respecto al trimestre anterior. Si mantienes este ritmo, alcanzarás tu meta de fondo de emergencia en 4 meses.
                  </p>
               </div>
               
               <div className="bg-white/80 p-6 rounded-2xl border border-brand-primary/10 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <AlertCircle size={16} className="text-amber-500" />
                    <h4 className="text-[10px] font-black uppercase text-brand-muted-2 tracking-widest">Alerta de gastos</h4>
                  </div>
                  <p className="text-sm font-bold text-brand-text leading-relaxed">
                    Hemos detectado un incremento del <span className="text-amber-600">24%</span> en la categoría de 'Ocio'. Considera revisar tus suscripciones activas para optimizar tu flujo mensual.
                  </p>
               </div>
               */}
               <div className="md:col-span-2 text-center py-8">
                 <p className="text-sm font-bold text-brand-muted-2 italic">
                   AI Insights se activarán cuando haya suficiente historial acumulado.
                 </p>
               </div>
            </div>
         </div>
      </motion.div>
    </div>
  );
}
