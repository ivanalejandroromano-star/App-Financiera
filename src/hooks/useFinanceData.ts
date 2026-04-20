import { useState, useEffect } from 'react';
import { 
  collection, 
  onSnapshot, 
  query, 
  where, 
  doc, 
  getDoc, 
  setDoc, 
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  writeBatch
} from 'firebase/firestore';
import { db } from '@/src/lib/firebase';
import { useAuth } from '@/src/components/AuthProvider';
import { 
  Income, 
  FixedExpense, 
  VariableExpense, 
  InstallmentPlan, 
  Subscription, 
  Exchange,
  Instrument,
  Transaction,
  InvestmentVehicle,
  UserSettings 
} from '@/src/types';
import { parseNumeric } from '@/src/lib/utils';

export function useFinanceData(selectedMonth: string) {
  const { user } = useAuth();
  const [income, setIncome] = useState<Income[]>([]);
  const [fixedExpenses, setFixedExpenses] = useState<FixedExpense[]>([]);
  const [variableExpenses, setVariableExpenses] = useState<VariableExpense[]>([]);
  const [plans, setPlans] = useState<InstallmentPlan[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [investments, setInvestments] = useState<InvestmentVehicle[]>([]);
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [totalSavings, setTotalSavings] = useState(0);
  const [settings, setSettings] = useState<UserSettings>({ 
    pctFixed: 50, 
    pctVariable: 30, 
    pctSavings: 20,
    commonFixedExpenses: [
      'Seguro Ivan', 'Luz', 'Aysa', 'Seguro Evelyn', 'Seguro Casa', 
      'Patente FOCUS', 'Patente ETIOS', 'ABL', 'Ps', 'Monotributo', 
      'Gas', 'Movistar', 'Internet', 'Alquiler', 'Cochera'
    ],
    variableCategories: ['Comida', 'Ocio', 'Animales', 'Salud', 'Trabajo', 'Regalos', 'Casa', 'Ahorro', 'Otros']
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const userId = user.uid;
    const unsubscribes: (() => void)[] = [];

    // Legacy Investments
    unsubscribes.push(onSnapshot(collection(db, 'users', userId, 'investments'), (snap) => {
      setInvestments(snap.docs.map(d => ({ id: d.id, ...d.data() } as InvestmentVehicle)));
    }));

    // New Exchanges
    unsubscribes.push(onSnapshot(collection(db, 'users', userId, 'exchanges'), (snap) => {
      setExchanges(snap.docs.map(d => ({ id: d.id, ...d.data() } as Exchange)));
    }));

    // Monthly data
    const incomeQuery = query(collection(db, 'users', userId, 'income'), where('month', '==', selectedMonth));
    unsubscribes.push(onSnapshot(incomeQuery, (snap) => {
      setIncome(snap.docs.map(d => ({ id: d.id, ...d.data() } as Income)));
    }));

    const fixedQuery = query(collection(db, 'users', userId, 'fixed_expenses'), where('month', '==', selectedMonth));
    unsubscribes.push(onSnapshot(fixedQuery, (snap) => {
      setFixedExpenses(snap.docs.map(d => ({ id: d.id, ...d.data() } as FixedExpense)));
    }));

    const variableQuery = query(collection(db, 'users', userId, 'variable_expenses'), where('month', '==', selectedMonth));
    unsubscribes.push(onSnapshot(variableQuery, (snap) => {
      setVariableExpenses(snap.docs.map(d => ({ id: d.id, ...d.data() } as VariableExpense)));
    }));

    // Global data
    unsubscribes.push(onSnapshot(collection(db, 'users', userId, 'installment_plans'), (snap) => {
      setPlans(snap.docs.map(d => ({ id: d.id, ...d.data() } as InstallmentPlan)));
    }));

    unsubscribes.push(onSnapshot(collection(db, 'users', userId, 'subscriptions'), (snap) => {
      setSubscriptions(snap.docs.map(d => ({ id: d.id, ...d.data() } as Subscription)));
    }));

    unsubscribes.push(onSnapshot(doc(db, 'users', userId, 'settings', 'config'), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setSettings({
          pctFixed: data.pctFixed ?? 50,
          pctVariable: data.pctVariable ?? 30,
          pctSavings: data.pctSavings ?? 20,
          commonFixedExpenses: data.commonFixedExpenses ?? [
            'Seguro Ivan', 'Luz', 'Aysa', 'Seguro Evelyn', 'Seguro Casa', 
            'Patente FOCUS', 'Patente ETIOS', 'ABL', 'Ps', 'Monotributo', 
            'Gas', 'Movistar', 'Internet', 'Alquiler', 'Cochera'
          ],
          variableCategories: data.variableCategories ?? ['Comida', 'Ocio', 'Animales', 'Salud', 'Trabajo', 'Regalos', 'Casa', 'Ahorro', 'Otros']
        });
      } else {
        // Init settings if missing
        setDoc(doc(db, 'users', userId, 'settings', 'config'), { 
          pctFixed: 50, 
          pctVariable: 30, 
          pctSavings: 20,
          commonFixedExpenses: [
            'Seguro Ivan', 'Luz', 'Aysa', 'Seguro Evelyn', 'Seguro Casa', 
            'Patente FOCUS', 'Patente ETIOS', 'ABL', 'Ps', 'Monotributo', 
            'Gas', 'Movistar', 'Internet', 'Alquiler', 'Cochera'
          ],
          variableCategories: ['Comida', 'Ocio', 'Animales', 'Salud', 'Trabajo', 'Regalos', 'Casa', 'Ahorro', 'Otros']
        });
      }
      setLoading(false);
    }));

    return () => unsubscribes.forEach(unsub => unsub());
  }, [user, selectedMonth]);

  // Savings calculation logic
  // Logic: Sum all investment "purchases" (suscripcion, compra, constitucion) made in the selected month
  useEffect(() => {
    if (!user) {
      setTotalSavings(0);
      return;
    }

    const calculateMonthlySavings = async () => {
      try {
        let totalMonthSavings = 0;
        const currentMonthPrefix = selectedMonth;

        // 1. Process Legacy Investment Vehicles
        for (const vehicle of investments) {
          const txCollection = collection(db, 'users', user.uid, 'investments', vehicle.id!, 'transactions');
          const txQuery = query(txCollection, where('type', '==', 'suscripcion'));
          const txDocs = await getDocs(txQuery);
          
          txDocs.forEach(doc => {
            const tx = doc.data();
            if (tx.date?.startsWith(currentMonthPrefix)) {
              let amountVal = parseNumeric(tx.amount);
              if (vehicle.currency === 'USD') {
                const rate = parseNumeric(tx.exchangeRate) || 1;
                // SANITY GUARD: If result > 15M and amount > 50k, likely already Pesos
                if (amountVal > 50000 && rate > 100 && amountVal * rate > 15000000) {
                  // Keep as is
                } else {
                  amountVal *= rate;
                }
              }
              totalMonthSavings += amountVal;
            }
          });

          const instrumentsColl = collection(db, 'users', user.uid, 'investments', vehicle.id!, 'instruments');
          const instrumentsDocs = await getDocs(instrumentsColl);
          
          for (const instDoc of instrumentsDocs.docs) {
            const instTxColl = collection(db, 'users', user.uid, 'investments', vehicle.id!, 'instruments', instDoc.id, 'transactions');
            const instTxQuery = query(instTxColl, where('type', '==', 'suscripcion'));
            const instTxDocs = await getDocs(instTxQuery);
            
            instTxDocs.forEach(doc => {
              const tx = doc.data();
              if (tx.date?.startsWith(currentMonthPrefix)) {
                let amountVal = parseNumeric(tx.amount);
                if (vehicle.currency === 'USD') {
                  const rate = parseNumeric(tx.exchangeRate) || 1;
                  if (amountVal > 50000 && rate > 100 && amountVal * rate > 15000000) {
                    // Keep as is
                  } else {
                    amountVal *= rate;
                  }
                }
                totalMonthSavings += amountVal;
              }
            });
          }
        }

        // 2. Process Modern Exchanges
        for (const exchange of exchanges) {
          const exchangeInstrumentsColl = collection(db, 'users', user.uid, 'exchanges', exchange.id!, 'instruments');
          const exchangeInstrumentsDocs = await getDocs(exchangeInstrumentsColl);
          
          for (const instDoc of exchangeInstrumentsDocs.docs) {
            const exTxColl = collection(instDoc.ref, 'transactions');
            const exTxQuery = query(exTxColl, where('type', 'in', ['compra', 'constitucion']));
            const exTxDocs = await getDocs(exTxQuery);
            
            exTxDocs.forEach(doc => {
              const tx = doc.data();
              if (tx.date?.startsWith(currentMonthPrefix)) {
                let totalVal = parseNumeric(tx.total);
                if (exchange.operationCurrency !== 'ARS') {
                  const rate = parseNumeric(tx.exchangeRate) || 1;
                  // SANITY GUARD for the billion dollar bug
                  if (totalVal > 50000 && rate > 100 && totalVal * rate > 15000000) {
                    // Keep as is, it's already Pesos
                  } else {
                    totalVal *= rate;
                  }
                }
                totalMonthSavings += totalVal;
              }
            });
          }
        }

        // 3. Add manual "Ahorro" entries from Variable Expenses
        const manualSavings = variableExpenses
          .filter(exp => exp.category === 'Ahorro' && exp.month === selectedMonth)
          .reduce((acc, exp) => acc + (parseNumeric(exp.amount)), 0);

        setTotalSavings(totalMonthSavings + manualSavings);
      } catch (error) {
        console.error("Error specifically in monthly savings calculation:", error);
      }
    };

    calculateMonthlySavings();
  }, [user, investments, exchanges, variableExpenses, selectedMonth]);

  const addIncome = (data: Omit<Income, 'id'>) => addDoc(collection(db, 'users', user!.uid, 'income'), data);
  const addFixed = (data: Omit<FixedExpense, 'id'>) => addDoc(collection(db, 'users', user!.uid, 'fixed_expenses'), data);
  const addVariable = (data: Omit<VariableExpense, 'id'>) => addDoc(collection(db, 'users', user!.uid, 'variable_expenses'), data);
  const addPlan = (data: Omit<InstallmentPlan, 'id'>) => addDoc(collection(db, 'users', user!.uid, 'installment_plans'), data);
  const addSub = (data: Omit<Subscription, 'id'>) => addDoc(collection(db, 'users', user!.uid, 'subscriptions'), data);
  const addInvestment = (data: Omit<InvestmentVehicle, 'id'>) => addDoc(collection(db, 'users', user!.uid, 'investments'), data);

  const updateIncome = (id: string, data: Partial<Income>) => updateDoc(doc(db, 'users', user!.uid, 'income', id), data);
  const updateFixed = (id: string, data: Partial<FixedExpense>) => updateDoc(doc(db, 'users', user!.uid, 'fixed_expenses', id), data);
  const updateVariable = (id: string, data: Partial<VariableExpense>) => updateDoc(doc(db, 'users', user!.uid, 'variable_expenses', id), data);
  const updatePlan = (id: string, data: Partial<InstallmentPlan>) => updateDoc(doc(db, 'users', user!.uid, 'installment_plans', id), data);
  const updateSub = (id: string, data: Partial<Subscription>) => updateDoc(doc(db, 'users', user!.uid, 'subscriptions', id), data);

  const deleteItem = (coll: string, id: string) => deleteDoc(doc(db, 'users', user!.uid, coll, id));

  return {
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
    actions: {
      addIncome, 
      addFixed, 
      addVariable, 
      addPlan, 
      addSub, 
      addInvestment, 
      addExchange: (data: Omit<Exchange, 'id'>) => addDoc(collection(db, 'users', user!.uid, 'exchanges'), data),
      updateIncome,
      updateFixed,
      updateVariable,
      updatePlan,
      updateSub,
      updateExchange: (id: string, data: Partial<Exchange>) => updateDoc(doc(db, 'users', user!.uid, 'exchanges', id), data),
      deleteItem,
      clearMonthData: async (month: string) => {
        const userId = user!.uid;
        const batch = writeBatch(db);
        
        const collections = ['income', 'fixed_expenses', 'variable_expenses'];
        
        for (const collName of collections) {
          const q = query(collection(db, 'users', userId, collName), where('month', '==', month));
          const snap = await getDocs(q);
          snap.forEach(d => {
            batch.delete(d.ref);
          });
        }

        await batch.commit();
      },
      bulkAddFixed: async (items: string[], month: string) => {
        const batch = items.map(desc => addDoc(collection(db, 'users', user!.uid, 'fixed_expenses'), {
          day: 1,
          description: desc,
          amount: 0,
          month
        }));
        await Promise.all(batch);
      },
      importDemoData: async () => {
        const userId = user!.uid;
        const month = "2026-04";

        const demoIncome = [
          { name: "Cole", amount: 600000, month: "2026-04" },
          { name: "Extra mes anterior", amount: 202000, month: "2026-04" },
          { name: "ROIVLE", amount: 2700000, month: "2026-04" }
        ];

        const demoFixed = [
          { day: 1, description: "Seguro Ivan", amount: 132456.54, month: "2026-04" },
          { day: 1, description: "Luz", amount: 89068.99, month: "2026-04" },
          { day: 1, description: "Aysa", amount: 46497.63, month: "2026-04" },
          { day: 1, description: "Seguro Evelyn", amount: 141936.45, month: "2026-04" },
          { day: 1, description: "Seguro Casa", amount: 30748.97, month: "2026-04" },
          { day: 1, description: "Patente FOCUS", amount: 32877.40, month: "2026-04" },
          { day: 1, description: "Patente ETIOS", amount: 26261.90, month: "2026-04" },
          { day: 1, description: "ABL", amount: 39246.94, month: "2026-04" },
          { day: 1, description: "Ps", amount: 11000.00, month: "2026-04" },
          { day: 6, description: "Monotributo", amount: 93889.60, month: "2026-04" }
        ];

        const demoVariable = [
          { day: 16, category: "Comida", description: "Willy", amount: 21000, month: "2026-04" },
          { day: 16, category: "Comida", description: "Samurai Tarjeta", amount: 80000, month: "2026-04" },
          { day: 16, category: "Comida", description: "Comida", amount: 21150, month: "2026-04" },
          { day: 13, category: "Comida", description: "Chipa", amount: 7400, month: "2026-04" },
          { day: 11, category: "Comida", description: "Polaco + Verduleria", amount: 15900, month: "2026-04" },
          { day: 10, category: "Comida", description: "Comida viernes peso", amount: 20000, month: "2026-04" },
          { day: 9, category: "Comida", description: "Chocolate", amount: 6000, month: "2026-04" },
          { day: 9, category: "Trabajo", description: "X3 libros ninechain", amount: 30100, month: "2026-04" },
          { day: 9, category: "Comida", description: "Pollo ntonio", amount: 120000, month: "2026-04" },
          { day: 8, category: "Trabajo", description: "Impresion cirsoc...", amount: 39100, month: "2026-04" },
          { day: 4, category: "Trabajo", description: "Diesel kangoo", amount: 50000, month: "2026-04" },
          { day: 4, category: "Animales", description: "Estudio Pinky", amount: 65000, month: "2026-04" },
          { day: 4, category: "Ocio", description: "Baci nona", amount: 30000, month: "2026-04" },
          { day: 4, category: "Ocio", description: "Huevo tizi", amount: 27000, month: "2026-04" },
          { day: 3, category: "Ocio", description: "Samurai willy (verificar reembolso)", amount: 107650, month: "2026-04" },
          { day: 3, category: "Animales", description: "Aglutinante", amount: 19600, month: "2026-04" },
          { day: 3, category: "Casa", description: "Nafta", amount: 71700, month: "2026-04" },
          { day: 1, category: "Suscripciones", description: "Suscripciones", amount: 210293.57, month: "2026-04" },
          { day: 3, category: "Ocio", description: "Maru botana +rosca", amount: 86000, month: "2026-04" },
          { day: 3, category: "Regalos", description: "Helado", amount: 62000, month: "2026-04" },
          { day: 2, category: "Casa", description: "Yerba, arroz y fideos", amount: 8000, month: "2026-04" },
          { day: 2, category: "Comida", description: "Verduleria tortugas", amount: 4500, month: "2026-04" },
          { day: 1, category: "Animales", description: "Old prince equilibrium x1", amount: 40700, month: "2026-04" }
        ];

        const demoPlans = [
          { description: "Platos", bank: "Otro", totalAmount: 418939.98, installments: 6, startMonth: "2025-12" },
          { description: "ElectronicaFLA", bank: "Galicia", totalAmount: 122998.98, installments: 6, startMonth: "2025-12" },
          { description: "Pantalla inalámbrica", bank: "Galicia", totalAmount: 201780.00, installments: 18, startMonth: "2025-12" },
          { description: "ElectronicaFL", bank: "Galicia", totalAmount: 189000.00, installments: 3, startMonth: "2026-03" },
          { description: "Gastos pago unico Comafi", bank: "Galicia", totalAmount: 67124.85, installments: 1, startMonth: "2026-04" },
          { description: "Sodimac", bank: "SANTANDER", totalAmount: 452557.17, installments: 9, startMonth: "2026-01" },
          { description: "Pago unico santander", bank: "Galicia", totalAmount: 80286.84, installments: 1, startMonth: "2026-04" },
          { description: "Emanuel (noseques)", bank: "Comafi", totalAmount: 46512.00, installments: 6, startMonth: "2025-12" },
          { description: "MSG (noseques)", bank: "Comafi", totalAmount: 89998.98, installments: 6, startMonth: "2025-12" },
          { description: "Puerto Madryn viaje", bank: "Comafi", totalAmount: 1316669.35, installments: 9, startMonth: "2025-12" }
        ];

        const promises = [
          ...demoIncome.map(i => addDoc(collection(db, 'users', userId, 'income'), i)),
          ...demoFixed.map(f => addDoc(collection(db, 'users', userId, 'fixed_expenses'), f)),
          ...demoVariable.map(v => addDoc(collection(db, 'users', userId, 'variable_expenses'), v)),
          ...demoPlans.map(p => addDoc(collection(db, 'users', userId, 'installment_plans'), p))
        ];

        await Promise.all(promises);
      },
      updateSettings: (s: UserSettings) => updateDoc(doc(db, 'users', user!.uid, 'settings', 'config'), s as any)
    }
  };
}
