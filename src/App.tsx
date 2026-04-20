import React, { useState } from 'react';
import { AuthProvider } from './components/AuthProvider';
import { AppLayout } from './components/AppLayout';
import { useFinanceData } from './hooks/useFinanceData';
import { useUSDRates } from './hooks/useUSDRates';
import { DashboardView } from './views/DashboardView';
import { IncomeView, FixedExpensesView, VariableExpensesView } from './views/TransactionViews';
import { CardsView } from './views/CardsView';
import { InvestmentsView } from './views/InvestmentsView';
import { HistoryView } from './views/HistoryView';
import { format } from 'date-fns';
import { Loader2 } from 'lucide-react';

function AppContent() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  
  const { 
    income, 
    fixedExpenses, 
    variableExpenses, 
    plans, 
    subscriptions, 
    investments, 
    exchanges,
    totalSavings,
    settings,
    loading,
    actions 
  } = useFinanceData(selectedMonth);

  const { rates, loading: ratesLoading } = useUSDRates();
  const [showRetry, setShowRetry] = useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (loading) setShowRetry(true);
    }, 7000);
    return () => clearTimeout(timer);
  }, [loading]);

  if (loading || ratesLoading) {
    return (
      <div className="flex flex-col h-screen items-center justify-center bg-brand-bg text-brand-primary gap-4">
        <Loader2 className="h-12 w-12 animate-spin" />
        {showRetry && (
          <div className="text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
            <p className="text-sm font-medium text-brand-muted-2 mb-4">La conexión está tardando más de lo esperado...</p>
            <button 
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-brand-primary text-white rounded-xl font-bold text-sm shadow-lg shadow-brand-primary/20"
            >
              Reintentar Conexión
            </button>
          </div>
        )}
      </div>
    );
  }

  const totalIncome = income.reduce((acc, curr) => acc + curr.amount, 0);
  const budgetFixed = totalIncome * (settings.pctFixed / 100);
  const budgetVariable = totalIncome * (settings.pctVariable / 100);

  // Reusable calculations for installments and subscriptions
  const activeInstallmentsCount = plans.filter(p => {
    const start = new Date(p.startMonth + '-01');
    const current = new Date(selectedMonth + '-01');
    const monthsDiff = (current.getFullYear() - start.getFullYear()) * 12 + (current.getMonth() - start.getMonth());
    return monthsDiff >= 0 && monthsDiff < p.installments;
  }).reduce((acc, p) => acc + (p.totalAmount / p.installments), 0);

  const totalSubs = subscriptions
    .filter(s => s.active)
    .reduce((acc, s) => acc + (s.type === 'usd' ? s.amount * s.dollarRate : s.amount), 0);
  
  const activeSubsCount = subscriptions.filter(s => s.active).length;


  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardView 
            income={income}
            fixedExpenses={fixedExpenses}
            variableExpenses={variableExpenses}
            plans={plans}
            subscriptions={subscriptions}
            investments={investments}
            exchanges={exchanges}
            totalSavings={totalSavings}
            settings={settings}
            selectedMonth={selectedMonth}
            rates={rates}
            onUpdateSettings={actions.updateSettings}
            onImportDemoData={actions.importDemoData}
            onClearMonth={actions.clearMonthData}
          />
        );
      case 'income':
        return (
          <IncomeView 
            items={income} 
            settings={settings}
            onAdd={actions.addIncome} 
            onUpdate={actions.updateIncome}
            onDelete={(id) => actions.deleteItem('income', id)} 
            selectedMonth={selectedMonth} 
          />
        );
      case 'fixed':
        return (
          <FixedExpensesView 
            items={fixedExpenses} 
            onAdd={actions.addFixed} 
            onUpdate={actions.updateFixed}
            onDelete={(id) => actions.deleteItem('fixed_expenses', id)} 
            onBulkAdd={actions.bulkAddFixed}
            selectedMonth={selectedMonth} 
            budget={budgetFixed}
            totalIncome={totalIncome}
            installmentsTotal={activeInstallmentsCount}
            subscriptionsTotal={totalSubs}
            subscriptionsCount={activeSubsCount}
            settings={settings}
            onUpdateSettings={actions.updateSettings}
          />
        );
      case 'variable':
        return (
          <VariableExpensesView 
            items={variableExpenses} 
            onAdd={actions.addVariable} 
            onUpdate={actions.updateVariable}
            onDelete={(id) => actions.deleteItem('variable_expenses', id)} 
            selectedMonth={selectedMonth} 
            budget={budgetVariable}
            settings={settings}
            onUpdateSettings={actions.updateSettings}
          />
        );
      case 'cards':
        return (
          <CardsView 
            plans={plans} 
            subscriptions={subscriptions} 
            rates={rates}
            onAddPlan={actions.addPlan} 
            onUpdatePlan={actions.updatePlan}
            onAddSub={actions.addSub} 
            onUpdateSub={actions.updateSub}
            onDeletePlan={(id) => actions.deleteItem('installment_plans', id)} 
            onDeleteSub={(id) => actions.deleteItem('subscriptions', id)}
            selectedMonth={selectedMonth}
          />
        );
      case 'investments':
        return (
          <InvestmentsView 
            exchanges={exchanges} 
            legacyVehicles={investments}
            rates={rates}
            onAddExchange={actions.addExchange} 
            onDeleteExchange={(id) => actions.deleteItem('exchanges', id)}
            onAddInvestment={actions.addInvestment}
            onDeleteInvestment={(id) => actions.deleteItem('investments', id)}
          />
        );
      case 'history':
        return (
          <HistoryView />
        );
      default:
        return null;
    }
  };

  return (
    <AppLayout 
      activeTab={activeTab} 
      setActiveTab={setActiveTab} 
      selectedMonth={selectedMonth} 
      setSelectedMonth={setSelectedMonth}
    >
      {renderContent()}
    </AppLayout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
