import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Trash2, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Activity,
  Calendar,
  DollarSign,
  Briefcase,
  PieChart,
  Globe,
  Coins,
  Wallet,
  ArrowRightLeft,
  ChevronRight,
  Info,
  Edit2,
  AlertTriangle,
  RefreshCw,
  Building2,
  CreditCard,
  Banknote
} from 'lucide-react';
import { 
  Exchange, 
  Instrument, 
  Transaction, 
  ExchangeType, 
  InstrumentType, 
  DollarType, 
  USDRates,
  InvestmentVehicle
} from '@/src/types';
import { formatCurrency, cn, parseNumeric } from '@/src/lib/utils';
import { isForeignCurrencyCost, calculateInstrumentPnL } from '@/src/lib/pnlLogic';
import { collection, onSnapshot, addDoc, deleteDoc, doc, query, orderBy, updateDoc, getDocs, writeBatch, getDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { db } from '@/src/lib/firebase';
import { useAuth } from '@/src/components/AuthProvider';



interface InvestmentsProps {
  exchanges: Exchange[];
  legacyVehicles: InvestmentVehicle[];
  rates: USDRates | null;
  onAddExchange: (data: Omit<Exchange, 'id'>) => void;
  onDeleteExchange: (id: string) => void;
  onAddInvestment: (data: Omit<InvestmentVehicle, 'id'>) => void;
  onDeleteInvestment: (id: string) => void;
}

const EXCHANGE_TYPES: ExchangeType[] = ['Cripto', 'Broker', 'Banco', 'Billetera virtual'];
const INSTRUMENT_TYPES: InstrumentType[] = ['Cripto', 'Dólar', 'Acciones', 'CEDEARs', 'Bonos', 'ON', 'Letras', 'FCI', 'Plazo Fijo', 'Caución', 'Plazo Fijo UVA'];

const EXCHANGE_INSTRUMENT_MAP: Record<ExchangeType, InstrumentType[]> = {
  'Cripto': ['Cripto', 'Dólar'],
  'Broker': ['Acciones', 'CEDEARs', 'Bonos', 'ON', 'Letras', 'FCI', 'Caución', 'Dólar'],
  'Banco': ['Dólar', 'Plazo Fijo', 'Plazo Fijo UVA', 'FCI'],
  'Billetera virtual': ['Dólar', 'FCI', 'Cripto'],
};
const DOLLAR_TYPES: { id: DollarType; label: string }[] = [
  { id: 'blue', label: 'Dólar Blue' },
  { id: 'oficial', label: 'Dólar Oficial' },
  { id: 'mep', label: 'Dólar MEP' },
  { id: 'crypto', label: 'Dólar Cripto (USDT)' },
  { id: 'tarjeta', label: 'Dólar Tarjeta' },
  { id: 'ccl', label: 'Contado con Liqui' },
];

export function InvestmentsView({ exchanges, legacyVehicles, rates, onAddExchange, onDeleteExchange, onAddInvestment, onDeleteInvestment }: InvestmentsProps) {
  const { user } = useAuth();
  const [selectedExchangeId, setSelectedExchangeId] = useState<string | null>(null);
  const [instruments, setInstruments] = useState<Instrument[]>([]);
  const [selectedInstrumentId, setSelectedInstrumentId] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loadingInst, setLoadingInst] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);

  const selectedExchange = exchanges.find(e => e.id === selectedExchangeId);
  const selectedInstrument = instruments.find(i => i.id === selectedInstrumentId);

  // Form states
  const [editingExchangeId, setEditingExchangeId] = useState<string | null>(null);
  const [editingInstrumentId, setEditingInstrumentId] = useState<string | null>(null);

  const [eName, setEName] = useState('');
  const [eType, setEType] = useState<ExchangeType>('Cripto');
  const [eOpCur, setEOpCur] = useState<'ARS' | 'USD' | 'USDT'>('ARS');
  const [eDashCur, setEDashCur] = useState<'ARS' | 'USD'>('ARS');
  const [eDolRef, setEDolRef] = useState<DollarType>('blue');

  const [iName, setIName] = useState('');
  const [iTicker, setITicker] = useState('');
  const [iType, setIType] = useState<InstrumentType>('Cripto');
  const [iDolRef, setIDolRef] = useState<DollarType>('blue');
  const [isRebalancing, setIsRebalancing] = useState(false);

  // BUG 6: Start editing helper
  const startEditExchange = (ex: Exchange) => {
    setEditingExchangeId(ex.id!);
    setEName(ex.name);
    setEType(ex.type);
    setEOpCur(ex.operationCurrency);
    setEDolRef(ex.dollarReference as any || 'blue');
  };

  // BUG 7: Deletion with validation
  const handleDeleteExchangeClick = async (id: string) => {
    if (!window.confirm('¿Estás seguro de eliminar este Exchange? Se validará que no tenga instrumentos activos.')) return;
    
    try {
      const q = query(collection(db, 'users', user!.uid, 'exchanges', id, 'instruments'));
      const snap = await getDocs(q);
      if (!snap.empty) {
        alert('No se puede eliminar: El exchange tiene instrumentos asociados. Elimina los instrumentos primero.');
        return;
      }
      onDeleteExchange(id);
      if (selectedExchangeId === id) setSelectedExchangeId(null);
    } catch (err) {
      console.error(err);
      alert('Error al intentar eliminar el exchange.');
    }
  };

  const handleDeleteInstrument = async (instId: string) => {
    if (!selectedExchangeId) return;
    if (!window.confirm('¿Estás seguro de eliminar este instrumento? Se perderá todo el historial de transacciones.')) return;
    
    try {
      await deleteDoc(doc(db, 'users', user!.uid, 'exchanges', selectedExchangeId, 'instruments', instId));
      if (selectedInstrumentId === instId) setSelectedInstrumentId(null);
    } catch (err) {
      console.error(err);
      alert('Error al eliminar instrumento.');
    }
  };

  const [txType, setTxType] = useState<Transaction['type']>('compra');
  const [txDate, setTxDate] = useState(new Date().toISOString().split('T')[0]);
  const [txQty, setTxQty] = useState('');
  const [txPrice, setTxPrice] = useState('');
  const [txTotal, setTxTotal] = useState('');
  const [txRate, setTxRate] = useState(rates ? (rates[selectedInstrument?.dollarReference || 'blue']?.venta?.toString() || '1') : '1');
  
  // Specific fields
  const [txTna, setTxTna] = useState('');
  const [txDueDate, setTxDueDate] = useState('');
  const [txUvaInit, setTxUvaInit] = useState('');
  const [txUvaFinal, setTxUvaFinal] = useState('');
  const [txComm, setTxComm] = useState(''); // %
  const [txTerm, setTxTerm] = useState(''); // Days
  const [txNominal, setTxNominal] = useState('');

  const [editingTxId, setEditingTxId] = useState<string | null>(null);

  // Reset
  const resetTxForm = () => {
    setTxType('compra');
    setTxDate(new Date().toISOString().split('T')[0]);
    setTxQty('');
    setTxPrice('');
    setTxTotal('');
    setTxRate(rates ? (rates[selectedInstrument?.dollarReference || 'blue']?.venta?.toString() || '1') : '1');
    setTxTna('');
    setTxDueDate('');
    setTxUvaInit('');
    setTxUvaFinal('');
    setTxComm('');
    setTxTerm('');
    setTxNominal('');
    setEditingTxId(null);
  };

  // Sync rate when instrument or type changes
  useEffect(() => {
    if (rates && selectedInstrument) {
      setTxRate(rates[selectedInstrument.dollarReference as DollarType]?.venta?.toString() || '1');
    }
  }, [selectedInstrument, rates]);

  // Handle auto-calculations within form
  useEffect(() => {
    if (['compra', 'venta', 'constitucion', 'cancelacion', 'actualizacion'].includes(txType)) {
      const q = parseNumeric(txQty);
      const p = parseNumeric(txPrice);
      const c = parseNumeric(txComm);

      let baseTotal = q * p;
      if (q > 0 && p > 0) {
        // TASK 8: Commissions for ALL types
        if (txType === 'compra' || txType === 'constitucion') baseTotal = baseTotal * (1 + c / 100);
        else if (txType === 'venta' || txType === 'cancelacion') baseTotal = baseTotal * (1 - c / 100);
        
        setTxTotal(baseTotal.toFixed(2));
      }
    }
  }, [txQty, txPrice, txComm, txType]);

  const handleDeleteTx = async (txId: string) => {
    if (!selectedExchangeId || !selectedInstrumentId) return;
    if (!window.confirm('¿Eliminar este movimiento? El saldo del instrumento se recalculará.')) return;
    
    try {
      await deleteDoc(doc(db, 'users', user!.uid, 'exchanges', selectedExchangeId, 'instruments', selectedInstrumentId, 'transactions', txId));
      // Trigger recalculation (done via onSnapshot listeners and instrument health checks)
      await rebalanceInstrument(selectedInstrumentId);
    } catch (err) {
      console.error(err);
    }
  };

  const handleRecalculateAll = async () => {
    if (isRebalancing || instruments.length === 0 || !selectedExchangeId || !user) return;
    setIsRebalancing(true);
    try {
      const exchangeDoc = await getDoc(doc(db, 'users', user.uid, 'exchanges', selectedExchangeId));
      if (!exchangeDoc.exists()) return;
      const exchangeData = exchangeDoc.data() as Exchange;

      await Promise.all(instruments.map(i => rebalanceInstrument(i.id!, exchangeData)));
      alert('Recálculo de todos los instrumentos finalizado con éxito.');
    } catch (err) {
      console.error(err);
      alert('Error durante el recálculo masivo.');
    } finally {
      setIsRebalancing(false);
    }
  };

  // TAREA B: Migrar datos antiguos
  const handleMigrateLegacyTxns = async () => {
    if (!user || !selectedExchangeId) return;
    if (!window.confirm('Esto rellena createdAt en transacciones viejas y recalcula todos los instrumentos. ¿Continuar?')) return;

    setIsRebalancing(true);
    let fixed = 0;
    try {
      const instSnap = await getDocs(collection(db, 'users', user.uid, 'exchanges', selectedExchangeId, 'instruments'));
      for (const instDoc of instSnap.docs) {
        const txSnap = await getDocs(collection(instDoc.ref, 'transactions'));
        // agrupar por date, mantener orden del snapshot dentro del grupo
        const byDate: Record<string, typeof txSnap.docs> = {};
        txSnap.docs.forEach(d => {
          const date = (d.data() as Transaction).date || '1970-01-01';
          (byDate[date] ||= []).push(d);
        });
        for (const [date, docs] of Object.entries(byDate)) {
          for (let i = 0; i < docs.length; i++) {
            const d = docs[i];
            if ((d.data() as any).createdAt) continue;
            const synthetic = new Date(date + 'T12:00:00Z');
            synthetic.setSeconds(synthetic.getSeconds() + i);
            await updateDoc(d.ref, { createdAt: Timestamp.fromDate(synthetic) });
            fixed++;
          }
        }
        await rebalanceInstrument(instDoc.id);
      }
      alert(`Migración completada. Transacciones corregidas: ${fixed}. Instrumentos recalculados.`);
    } catch (e) {
      console.error(e);
      alert('Error en la migración. Ver consola.');
    } finally {
      setIsRebalancing(false);
    }
  };

  const rebalanceInstrument = async (instId: string, providedExchangeData?: Exchange) => {
    if (!selectedExchangeId || !user) return;
    
    let exchangeData = providedExchangeData;
    if (!exchangeData) {
      const exchangeDoc = await getDoc(doc(db, 'users', user.uid, 'exchanges', selectedExchangeId));
      if (!exchangeDoc.exists()) return;
      exchangeData = exchangeDoc.data() as Exchange;
    }
    
    const isForeign = isForeignCurrencyCost(exchangeData);

    const snap = await getDocs(collection(db, 'users', user.uid, 'exchanges', selectedExchangeId, 'instruments', instId, 'transactions'));
    
    // TAREA A: Fallback robusto capturando index original
    const indexed = snap.docs.map((d, i) => ({
      id: d.id,
      _origIndex: i,
      ...(d.data() as Omit<Transaction, 'id'>)
    }));

    indexed.sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      const getMillis = (val: any) => {
        if (!val) return 0;
        if (val.toMillis) return val.toMillis();
        return new Date(val).getTime();
      };
      const ta = getMillis(a.createdAt);
      const tb = getMillis(b.createdAt);
      if (ta !== tb) return ta - tb;
      // TASK A Fallback
      return a._origIndex - b._origIndex;
    });

    const txs = indexed.map(({_origIndex, ...t}) => t as Transaction);
    
    // TAREA 1-7: Centralized Logic
    const results = calculateInstrumentPnL(txs, isForeign);

    // Update transactions that need review
    for (const txId of results.needsReviewTxIds) {
      const tx = txs.find(t => t.id === txId);
      if (tx && !tx.needsReview) {
        await updateDoc(doc(db, 'users', user.uid, 'exchanges', selectedExchangeId, 'instruments', instId, 'transactions', txId), { needsReview: true });
      }
    }

    await updateDoc(doc(db, 'users', user.uid, 'exchanges', selectedExchangeId, 'instruments', instId), {
      qty: results.qty,
      ppc: results.ppc,
      ppcARS: results.ppcARS,
      totalRealizedPnL: results.totalRealizedPnL,
      lastPrice: results.lastPrice,
      hasIntegrityErrors: results.hasIntegrityErrors,
      lastUpdated: new Date().toISOString()
    });
  };

  // Fetch Instruments
  useEffect(() => {
    if (!user || !selectedExchangeId) {
      setInstruments([]);
      setSelectedInstrumentId(null);
      return;
    }
    setLoadingInst(true);
    const q = query(collection(db, 'users', user.uid, 'exchanges', selectedExchangeId, 'instruments'), orderBy('name', 'asc'));
    return onSnapshot(q, (snap) => {
      setInstruments(snap.docs.map(d => ({ id: d.id, ...d.data() } as Instrument)));
      setLoadingInst(false);
    });
  }, [user, selectedExchangeId]);

  // Effect to sync exchange balance to Firestore (for Dashboard accuracy)
  useEffect(() => {
    const syncExchangeBalance = async () => {
      if (!user || !selectedExchangeId || !selectedExchange || loadingInst || instruments.length === 0) return;
      
      const totalARS = instruments.reduce((acc, inst) => {
        const rate = (rates && inst.dollarReference !== 'crypto') ? (rates[inst.dollarReference as DollarType]?.venta || 1) : 1;
        const price = inst.lastPrice || 0;
        const valOp = inst.qty * price;
        
        if (selectedExchange.operationCurrency === 'USD' || selectedExchange.operationCurrency === 'USDT') {
           // If op currency is USD, valOp is in USD. We need ARS.
           // For crypto, we usually have price in USD too.
           const cryptoRate = rates?.blue?.venta || 1; // Fallback for crypto -> ARS
           const conversionRate = inst.dollarReference === 'crypto' ? cryptoRate : rate;
           return acc + (valOp * conversionRate);
        }
        return acc + valOp;
      }, 0);

      // Avoid unnecessary updates
      if (Math.abs(totalARS - (selectedExchange.totalBalanceARS || 0)) > 10) {
         try {
           await updateDoc(doc(db, 'users', user.uid, 'exchanges', selectedExchangeId), {
             totalBalanceARS: totalARS,
             lastSync: new Date().toISOString()
           });
         } catch (e) {
           console.error("Balance sync failed:", e);
         }
      }
    };

    const timeout = setTimeout(syncExchangeBalance, 1000); // Debounce
    return () => clearTimeout(timeout);
  }, [instruments, rates, selectedExchangeId, user, selectedExchange, loadingInst]);

  // Fetch Transactions
  useEffect(() => {
    if (!user || !selectedExchangeId || !selectedInstrumentId) {
      setTransactions([]);
      return;
    }
    const q = query(
      collection(db, 'users', user.uid, 'exchanges', selectedExchangeId, 'instruments', selectedInstrumentId, 'transactions'), 
      orderBy('date', 'desc')
    );
    return onSnapshot(q, (snap) => {
      setTransactions(snap.docs.map(d => ({ id: d.id, ...d.data() } as Transaction)));
    });
  }, [user, selectedExchangeId, selectedInstrumentId]);

  const handleMigration = async () => {
    if (!user || isMigrating) return;
    setIsMigrating(true);
    try {
      const batch = writeBatch(db);
      for (const v of legacyVehicles) {
        // Create Exchange
        const exRef = doc(collection(db, 'users', user.uid, 'exchanges'));
        batch.set(exRef, {
          name: v.name,
          type: v.type === 'Crypto' ? 'Cripto' : (v.type === 'Dolares' ? 'Billetera virtual' : 'Broker'),
          operationCurrency: v.currency,
          dashboardCurrency: 'ARS',
          dollarReference: v.dollarReference,
          totalBalanceARS: v.balance || 0
        });

        // If it had instruments, migrate them
        const instSnap = await getDocs(collection(db, 'users', user.uid, 'investments', v.id!, 'instruments'));
        for (const instDoc of instSnap.docs) {
          const instData = instDoc.data();
          const targetInstRef = doc(collection(exRef, 'instruments'));
          
          // TASK D: Corregir migración
          let instType: InstrumentType = 'Acciones';
          if (v.type === 'Crypto') instType = 'Cripto';
          else if (instData.type === 'Cedears') instType = 'CEDEARs';
          else instType = 'Acciones';

          const dolRef = instType === 'Cripto' ? 'crypto' : (instType === 'CEDEARs' ? 'ccl' : v.dollarReference);

          batch.set(targetInstRef, {
            name: instData.name,
            ticker: instData.symbol || '',
            type: instType,
            dollarReference: dolRef,
            qty: instData.balance || 0,
            ppc: instData.netInvestment && instData.balance ? instData.netInvestment / instData.balance : 0,
            ppcARS: 0,
            totalRealizedPnL: 0,
            lastPrice: instData.lastPrice || 0,
            lastUpdated: new Date().toISOString()
          });
          
          // Migrate Transactions
          const txSnap = await getDocs(collection(instDoc.ref, 'transactions'));
          txSnap.forEach(tDoc => {
            const tData = tDoc.data();
            const targetTxRef = doc(collection(targetInstRef, 'transactions'));
            batch.set(targetTxRef, {
              type: tData.type === 'suscripcion' ? 'compra' : (tData.type === 'rescate' ? 'venta' : 'actualizacion'),
              date: tData.date,
              quantity: tData.quantity || 0,
              price: tData.pricePerUnit || 0,
              total: tData.amount || 0,
              exchangeRate: tData.exchangeRate || 1,
              createdAt: serverTimestamp()
            });
          });
        }
        
        // If it was 'Dolares', it has direct transactions
        if (v.type === 'Dolares') {
           const targetInstRef = doc(collection(exRef, 'instruments'));
           batch.set(targetInstRef, {
             name: 'Dólares',
             ticker: 'USD',
             type: 'Dólar',
             dollarReference: v.dollarReference,
             qty: v.balance || 0,
             ppc: 0,
             totalRealizedPnL: 0
           });
           const txSnap = await getDocs(collection(db, 'users', user.uid, 'investments', v.id!, 'transactions'));
           txSnap.forEach(tDoc => {
             const tData = tDoc.data();
             const targetTxRef = doc(collection(targetInstRef, 'transactions'));
             batch.set(targetTxRef, {
               type: tData.type === 'suscripcion' ? 'compra' : (tData.type === 'rescate' ? 'venta' : 'actualizacion'),
               date: tData.date,
               quantity: tData.quantity || 0,
               price: tData.pricePerUnit || 0,
               total: tData.amount || 0,
               exchangeRate: tData.exchangeRate || 1
             });
           });
        }
      }
      await batch.commit();
      alert('Migración completada. Ahora puedes borrar los activos viejos.');
    } catch (e) {
      console.error(e);
    } finally {
      setIsMigrating(false);
    }
  };

  const handleUpdateExchange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExchangeId || !eName) return;
    await updateDoc(doc(db, 'users', user!.uid, 'exchanges', editingExchangeId), {
      name: eName,
      type: eType,
      operationCurrency: eOpCur,
    });
    setEditingExchangeId(null);
    setEName('');
  };

  const handleUpdateInstrument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExchangeId || !editingInstrumentId || !iName) return;
    await updateDoc(doc(db, 'users', user!.uid, 'exchanges', selectedExchangeId, 'instruments', editingInstrumentId), {
      name: iName,
      ticker: iTicker.toUpperCase(),
      type: iType,
      dollarReference: iType === 'Cripto' ? 'crypto' : (iDolRef || selectedExchange?.dollarReference || 'blue'),
    });
    setEditingInstrumentId(null);
    setIName('');
  };

  const handleAddExchange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eName) return;
    onAddExchange({
      name: eName,
      type: eType,
      operationCurrency: eOpCur,
      dashboardCurrency: eDashCur,
      dollarReference: eDolRef
    });
    setEName('');
  };

  const handleAddInstrument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedExchangeId || !selectedExchange) return;
    if (!iName) return;

    const allowedTypes = EXCHANGE_INSTRUMENT_MAP[selectedExchange.type];
    if (!allowedTypes.includes(iType)) {
      alert(`El instrumento ${iType} no es válido para un exchange de tipo ${selectedExchange.type}.`);
      return;
    }

    try {
      const ticker = (iTicker || iName).toUpperCase().slice(0, 10);
      await addDoc(collection(db, 'users', user!.uid, 'exchanges', selectedExchangeId, 'instruments'), {
        name: iName,
        ticker,
        type: iType,
        dollarReference: iType === 'Cripto' ? 'crypto' : (iDolRef || selectedExchange?.dollarReference || 'blue'),
        qty: 0,
        ppc: 0,
        ppcARS: 0,
        totalRealizedPnL: 0,
        lastPrice: iType === 'Dólar' ? 1 : 0,
        createdAt: serverTimestamp() // TASK 1: Use serverTimestamp
      });
      setIName(''); 
      setITicker('');
    } catch (err) {
      console.error("Error creating instrument:", err);
      alert("Error al crear el instrumento. Por favor, intenta de nuevo.");
    }
  };

  const calculateNewPPC = (currQty: number, currPPC: number, txQty: number, txTotal: number) => {
    if (currQty + txQty <= 0) return 0;
    return (currQty * currPPC + txTotal) / (currQty + txQty);
  };

  const handleAddTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExchangeId || !selectedInstrumentId || !selectedInstrument || !selectedExchange) return;

    const qty = parseNumeric(txQty);
    const price = parseNumeric(txPrice);
    const total = parseNumeric(txTotal);
    const rate = parseNumeric(txRate);
    const comm = parseNumeric(txComm);
    const isForeign = isForeignCurrencyCost(selectedExchange);

    // TASK 4a & 7: Validations
    if ((txType === 'venta' || txType === 'cancelacion') && qty > selectedInstrument.qty) {
      alert(`No podés vender más de ${selectedInstrument.qty} unidades.`);
      return;
    }

    if (isForeign && rate <= 0) {
      alert("El campo Cambio es obligatorio para operaciones en divisas.");
      return;
    }

    const txData: any = {
      type: txType,
      date: txDate,
      quantity: qty,
      price: price,
      total: total,
      exchangeRate: rate,
      commission: comm,
      commissionTotal: (qty * price) * (comm / 100),
      createdAt: serverTimestamp(), 
    };

    if (txTna !== '') txData.tna = parseNumeric(txTna);
    if (txDueDate) txData.dueDate = txDueDate;
    if (txTerm !== '') txData.term = parseNumeric(txTerm);
    if (txUvaInit !== '') txData.uvaInitialValue = parseNumeric(txUvaInit);
    if (txUvaFinal !== '') txData.uvaFinalValue = parseNumeric(txUvaFinal);
    if (txNominal !== '') txData.nominalValue = parseNumeric(txNominal);

    try {
      const txColl = collection(db, 'users', user!.uid, 'exchanges', selectedExchangeId, 'instruments', selectedInstrumentId, 'transactions');
      
      if (editingTxId) {
        await updateDoc(doc(txColl, editingTxId), txData);
      } else {
        await addDoc(txColl, txData);
      }

      // Rebalance instrument instead of manual math to handle all edge cases and edits
      await rebalanceInstrument(selectedInstrumentId);
      
      // Reset
      resetTxForm();
    } catch (err) {
      console.error(err);
      alert("Error al guardar la operación.");
    }
  };

  const currentStats = useMemo(() => {
    if (!selectedInstrument || !selectedExchange) return null;
    const currentRate = rates ? (rates[selectedInstrument.dollarReference as DollarType]?.venta || 1) : 1;
    const price = selectedInstrument.lastPrice || 0;
    const valOp = selectedInstrument.qty * price;
    
    // TASK 5: Unified currency logic
    const isForeign = isForeignCurrencyCost(selectedExchange);
    const valARS = isForeign ? valOp * currentRate : valOp;

    // TASK 6: PPC ARS must be historical.
    // If ppcARS is 0/missing on a foreign op, we show a warning or fallback to current (but warn)
    const hasPpcARS = selectedInstrument.ppcARS !== undefined && selectedInstrument.ppcARS > 0;
    
    const costARS = selectedInstrument.qty * (
      hasPpcARS 
        ? selectedInstrument.ppcARS 
        : (isForeign ? selectedInstrument.ppc * currentRate : selectedInstrument.ppc)
    );
    
    const unrealizedPnLARS = valARS - costARS;
    
    return {
      valOp,
      valARS,
      costARS,
      unrealizedPnL: unrealizedPnLARS,
      unrealizedPnLPct: costARS > 0 ? (unrealizedPnLARS / costARS) * 100 : 0,
      realizedPnL: selectedInstrument.totalRealizedPnL,
      currentRate,
      lastUpdated: selectedInstrument.lastUpdated,
      needsRecalc: isForeign && !hasPpcARS && selectedInstrument.qty > 0
    };
  }, [selectedInstrument, rates, selectedExchange]);

  // Auto-sync Crypto Prices frequently
  useEffect(() => {
    if (!user || !selectedExchangeId || instruments.length === 0) return;
    
    const cryptoInsts = instruments.filter(i => i.type === 'Cripto');
    if (cryptoInsts.length === 0) return;

    const updateCryptoPrices = async () => {
      console.log('Sincronizando precios de cripto...');
      for (const inst of cryptoInsts) {
        try {
          const symbol = inst.ticker.toLowerCase();
          const response = await fetch(`/api/crypto-price/${symbol}`);
          if (!response.ok) continue;
          const data = await response.json();
          
          // Defensively find the price in different possible return paths
          const price = data[symbol]?.usd || data[inst.name.toLowerCase()]?.usd || (Object.values(data)[0] as any)?.usd;
          
          if (price && (price !== inst.lastPrice)) {
            await updateDoc(doc(db, 'users', user.uid, 'exchanges', selectedExchangeId, 'instruments', inst.id!), {
              lastPrice: price,
              lastUpdated: new Date().toISOString()
            });
          }
        } catch (e) {
          console.warn("Error updating crypto price:", e);
        }
      }
    };

    updateCryptoPrices();
    const interval = setInterval(updateCryptoPrices, 60000); // Every 60s
    return () => clearInterval(interval);
  }, [instruments.length, selectedExchangeId]);

  // Update Exchange Total Balance
  useEffect(() => {
    if (!user || !selectedExchangeId || instruments.length === 0) return;
    
    let totalARS = 0;
    instruments.forEach(inst => {
      const currentRate = rates ? (rates[inst.dollarReference as DollarType]?.venta || 1) : 1;
      const price = inst.lastPrice || 0;
      const valOp = inst.qty * price;
      
      let valARS = valOp;
      if (selectedExchange?.operationCurrency === 'USD' || selectedExchange?.operationCurrency === 'USDT') {
        valARS = valOp * currentRate;
      }
      totalARS += valARS;
    });

    if (Math.abs((selectedExchange?.totalBalanceARS || 0) - totalARS) > 1) {
      updateDoc(doc(db, 'users', user.uid, 'exchanges', selectedExchangeId), {
        totalBalanceARS: totalARS
      });
    }
  }, [instruments, rates, selectedExchangeId]);

  return (
    <div className="space-y-10 selection:bg-brand-primary/20">
      {/* Migration Alert */}
      {legacyVehicles.length > 0 && (
        <motion.div 
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          className="bg-amber-50 border-2 border-amber-200 p-6 rounded-3xl flex flex-col sm:flex-row items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4 text-amber-700">
             <div className="h-12 w-12 bg-amber-100 rounded-full flex items-center justify-center"><AlertTriangle /></div>
             <div>
                <h4 className="font-black text-sm uppercase tracking-tight">Migración Pendiente</h4>
                <p className="text-xs font-bold opacity-70">Detectamos datos en el formato anterior. ¿Deseas migrarlos a la nueva estructura?</p>
             </div>
          </div>
          <button 
            disabled={isMigrating}
            onClick={handleMigration}
            className="whitespace-nowrap bg-amber-600 text-white font-black px-6 py-3 rounded-2xl text-xs uppercase tracking-widest hover:bg-amber-700 transition-all flex items-center gap-2 shadow-lg shadow-amber-600/20"
          >
            {isMigrating ? <RefreshCw className="animate-spin" size={16}/> : <Building2 size={16}/>}
            {isMigrating ? 'Migrando...' : 'Migrar Ahora'}
          </button>
        </motion.div>
      )}

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
         <aside className="lg:col-span-3 space-y-6">
            <div className="sleek-card rounded-3xl p-6 bg-white shadow-sm border border-brand-muted/30">
               <h3 className="text-xs font-black text-brand-text uppercase tracking-widest mb-6 flex items-center gap-2">
                 <Globe className="text-brand-primary" size={18}/> Exchanges
               </h3>
               
               <form onSubmit={handleAddExchange} className="space-y-4 mb-8">
                  <input placeholder="Nombre" value={eName} onChange={e => setEName(e.target.value)} className="w-full bg-brand-bg/50 px-4 py-3 rounded-xl text-xs font-bold outline-none" />
                  <div className="grid grid-cols-2 gap-2">
                    <select value={eType} onChange={e => setEType(e.target.value as any)} className="bg-brand-bg/50 px-3 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest outline-none">
                      {EXCHANGE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <select value={eOpCur} onChange={e => setEOpCur(e.target.value as any)} className="bg-brand-bg/50 px-3 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest outline-none">
                      <option value="ARS">ARS</option>
                      <option value="USD">USD</option>
                      <option value="USDT">USDT</option>
                    </select>
                  </div>
                  <button className="w-full bg-brand-primary text-white font-black py-3 rounded-2xl text-[10px] uppercase tracking-widest shadow-xl shadow-brand-primary/20">Crear Exchange</button>
               </form>

               <div className="space-y-2">
                 {exchanges.map(ex => (
                   <div key={ex.id} className="group relative">
                     <button 
                       onClick={() => setSelectedExchangeId(ex.id!)} 
                       className={cn(
                         "w-full p-4 rounded-2xl text-left transition-all", 
                         selectedExchangeId === ex.id 
                           ? "bg-brand-primary text-white" 
                           : "bg-brand-bg/40 hover:bg-white border border-transparent hover:border-brand-muted"
                       )}
                     >
                        <div className="text-xs font-black">{ex.name}</div>
                        <div className="text-[9px] font-bold uppercase opacity-60">{ex.type}</div>
                     </button>
                     <div className="absolute top-1/2 -translate-y-1/2 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={(e) => { e.stopPropagation(); startEditExchange(ex); }} 
                          aria-label="Editar Exchange"
                          className={cn("p-1.5 rounded-lg border shadow-sm transition-colors", selectedExchangeId === ex.id ? "bg-white/20 border-white/30 text-white" : "bg-white border-brand-muted text-brand-primary hover:bg-brand-bg")}
                        >
                          <Edit2 size={10}/>
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleDeleteExchangeClick(ex.id!); }} 
                          aria-label="Eliminar Exchange"
                          className={cn("p-1.5 rounded-lg border shadow-sm transition-colors", selectedExchangeId === ex.id ? "bg-white/20 border-white/30 text-white" : "bg-white border-brand-muted text-red-500 hover:bg-red-50")}
                        >
                          <Trash2 size={10}/>
                        </button>
                      </div>
                   </div>
                 ))}
               </div>

               {legacyVehicles.length > 0 && (
                 <div className="mt-10 pt-10 border-t border-brand-bg">
                    <h4 className="text-[10px] font-black text-brand-muted-2 uppercase tracking-widest mb-4 text-brand-primary">ACTIVOS</h4>
                    <div className="space-y-2">
                       {legacyVehicles.map(v => (
                         <div key={v.id} className="flex items-center gap-2">
                            <div className="flex-1 p-3 bg-brand-bg/20 rounded-xl border border-dashed border-brand-muted/30">
                               <div className="text-[10px] font-black text-brand-text">{v.name}</div>
                               <div className="text-[9px] font-bold text-brand-muted-2 uppercase">{formatCurrency(v.balance || 0)}</div>
                            </div>
                            <button onClick={() => onDeleteInvestment(v.id!)} className="p-2 text-red-400 hover:bg-red-50 rounded-lg"><Trash2 size={14}/></button>
                         </div>
                       ))}
                    </div>
                 </div>
               )}
            </div>
         </aside>

         <main className="lg:col-span-9 space-y-8">
            {!selectedExchange ? (
              <div className="h-[400px] flex flex-col items-center justify-center text-center p-8 bg-brand-bg/10 rounded-[40px] border-4 border-dashed border-brand-muted/20">
                 <Briefcase size={48} className="text-brand-muted opacity-20 mb-4" />
                 <h2 className="text-xl font-black text-brand-text opacity-30">Selecciona un Exchange</h2>
              </div>
            ) : (
              <motion.div key={selectedExchangeId} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
                 <div className="flex flex-col md:flex-row items-center justify-between gap-6 bg-white p-8 rounded-[40px] shadow-sm border border-brand-muted/40">
                    <div>
                       <h2 className="text-4xl font-black text-brand-text tracking-tight mb-2">{selectedExchange.name}</h2>
                        <div className="mt-4 p-4 bg-brand-primary/5 border border-brand-primary/10 rounded-2xl flex items-center justify-between gap-4">
                           <div className="flex items-center gap-3">
                              <Info size={16} className="text-brand-primary" />
                              <p className="text-[9px] font-medium text-brand-muted-2 leading-relaxed">
                                <strong className="text-brand-primary uppercase">Guía de Auditoría:</strong> Si ves saldos o PnL irreales (ej. BTC 20,182), elimina transacciones erróneas en el historial abajo.
                              </p>
                           </div>
                        <div className="flex gap-2">
                           <button 
                             onClick={handleRecalculateAll} 
                             disabled={isRebalancing}
                             className={cn(
                               "px-4 py-2 text-white text-[9px] font-black uppercase rounded-xl shadow-lg transition-all flex items-center gap-2",
                               isRebalancing ? "bg-brand-muted cursor-not-allowed" : "bg-brand-primary shadow-brand-primary/20 hover:bg-brand-secondary active:scale-95"
                             )}
                           >
                             {isRebalancing ? <RefreshCw size={10} className="animate-spin" /> : null}
                             {isRebalancing ? 'Calculando...' : 'Recalcular todo'}
                           </button>
                           <button 
                             onClick={handleMigrateLegacyTxns} 
                             disabled={isRebalancing}
                             className={cn(
                               "px-4 py-2 text-white text-[9px] font-black uppercase rounded-xl shadow-lg transition-all flex items-center gap-2",
                               isRebalancing ? "bg-brand-muted cursor-not-allowed" : "bg-amber-600 shadow-amber-600/20 hover:bg-amber-700 active:scale-95"
                             )}
                           >
                              {isRebalancing ? <RefreshCw size={10} className="animate-spin" /> : null}
                              Migrar datos antiguos
                           </button>
                        </div>
                        </div>
                       <div className="flex gap-4 text-[10px] font-black text-brand-muted-2 uppercase tracking-widest">
                          <span>{selectedExchange.type}</span>
                          <span>Moneda: {selectedExchange.operationCurrency}</span>
                       </div>
                    </div>
                    
                    <form onSubmit={handleAddInstrument} className="flex gap-2">
                       <input placeholder="Instrumento" value={iName} onChange={e => setIName(e.target.value)} className="bg-brand-bg px-4 py-2 text-xs font-black rounded-xl outline-none"/>
                       <select value={iType} onChange={e => setIType(e.target.value as any)} className="bg-brand-bg px-2 py-2 rounded-xl text-[9px] font-black uppercase outline-none">
                          {(selectedExchange ? EXCHANGE_INSTRUMENT_MAP[selectedExchange.type] : INSTRUMENT_TYPES).map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                       </select>
                       <button className="h-10 w-10 bg-brand-primary text-white rounded-xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all"><Plus/></button>
                    </form>
                 </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
                    {instruments.length > 0 ? instruments.map(inst => (
                      <div 
                        key={inst.id} 
                        onClick={() => setSelectedInstrumentId(inst.id!)} 
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedInstrumentId(inst.id!); } }}
                        className={cn(
                          "group relative p-4 rounded-3xl font-black transition-all border-2 text-left cursor-pointer", 
                          selectedInstrumentId === inst.id 
                            ? "bg-brand-primary text-white border-brand-primary shadow-lg shadow-brand-primary/20" 
                            : "bg-white text-brand-text border-brand-muted/40 hover:border-brand-primary",
                          inst.hasIntegrityErrors && "border-red-500 bg-red-50"
                        )}
                      >
                         <div className="text-[11px] truncate mb-1 flex items-center gap-1">
                           {inst.name}
                           {inst.hasIntegrityErrors && <AlertTriangle size={10} className="text-red-500" />}
                         </div>
                         <div className="flex items-center justify-between gap-1">
                            <span className="text-[8px] opacity-60 font-mono tracking-tighter uppercase">{inst.ticker}</span>
                            <span className="text-[7px] bg-brand-bg px-1.5 py-0.5 rounded text-brand-muted-2 uppercase tracking-tighter shrink-0">
                              {inst.dollarReference}
                           </span>
                         </div>
                         
                         {/* Balance quick view if exists */}
                         {inst.qty > 0 && (
                           <div className="mt-2 text-[10px] font-mono opacity-80">
                             {inst.qty % 1 === 0 ? inst.qty : inst.qty.toFixed(4)} <span className="text-[7px] opacity-60">un.</span>
                           </div>
                         )}

                         <div className="flex gap-1 absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingInstrumentId(inst.id!);
                              setIName(inst.name);
                              setITicker(inst.ticker);
                              setIType(inst.type);
                              setIDolRef(inst.dollarReference as any);
                            }}
                            aria-label="Editar"
                            className="h-7 w-7 bg-white rounded-full border border-brand-muted shadow-sm flex items-center justify-center text-brand-primary"
                          >
                            <Edit2 size={10} />
                          </button>
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleDeleteInstrument(inst.id!); }} 
                            aria-label="Eliminar"
                            className="h-7 w-7 bg-white rounded-full border border-brand-muted shadow-sm flex items-center justify-center text-red-500"
                          >
                            <Trash2 size={10} />
                          </button>
                        </div>
                      </div>
                    )) : (
                      <div className="col-span-full py-12 text-center bg-brand-bg/10 rounded-[30px] border-2 border-dashed border-brand-muted/20">
                         <p className="text-xs font-black text-brand-muted-2 uppercase tracking-widest">Sin instrumentos en este exchange</p>
                      </div>
                    )}
                  </div>

                 {selectedInstrument && (
                   <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
                      <div className="xl:col-span-4 space-y-6">
                         <div className="sleek-card rounded-[40px] p-8 bg-brand-text text-white relative shadow-2xl">
                            <span className="text-[10px] font-black uppercase opacity-40">Valuación Actual</span>
                            <div className="text-3xl font-black font-mono mt-2 mb-8">{formatCurrency(currentStats?.valARS || 0)}</div>
                            {selectedInstrument.hasIntegrityErrors && (
                              <div className="mb-4 p-3 bg-red-500/20 text-red-200 rounded-2xl flex items-center gap-3 border border-red-500/40">
                                <AlertTriangle size={18}/>
                                <span className="text-[10px] font-black uppercase tracking-wider">⚠ Errores de integridad — revisar historial</span>
                              </div>
                            )}
                            <div className="grid grid-cols-2 gap-4">
                               <div><div className="text-[9px] font-bold opacity-40">TENENCIA</div><div className="text-sm font-black font-mono">{selectedInstrument.qty.toLocaleString()}</div></div>
                               <div><div className="text-[9px] font-bold opacity-40">PPC</div><div className="text-sm font-black font-mono">{selectedInstrument.ppc.toLocaleString()}</div></div>
                            </div>
                         </div>
                         <div className="sleek-card rounded-[40px] p-8 bg-white border border-brand-muted shadow-sm">
                            <div className="text-[10px] font-black text-brand-muted-2 uppercase mb-1">PnL No Realizado</div>
                            <div className={cn("text-xl font-black font-mono", (currentStats?.unrealizedPnL || 0) >= 0 ? "text-emerald-500" : "text-red-500")}>{(currentStats?.unrealizedPnLPct || 0).toFixed(2)}%</div>
                               <div className="text-[10px] font-bold text-brand-muted-2 mt-1">
                                 {formatCurrency(currentStats?.unrealizedPnL || 0)}
                               </div>
                               {currentStats?.lastUpdated && (
                                 <div className="mt-4 pt-4 border-t border-brand-bg flex items-center gap-2 opacity-40">
                                   <RefreshCw size={10} className="animate-spin-slow" />
                                   <span className="text-[8px] font-black uppercase">Sincronizado: {new Date(currentStats.lastUpdated).toLocaleTimeString()}</span>
                                 </div>
                               )}
                         </div>
                      </div>

                      <div className="xl:col-span-8 space-y-8">
                         <div className="sleek-card rounded-[40px] p-8 bg-white border border-brand-muted shadow-sm">
                             <div className="flex items-center justify-between mb-8">
                                <h3 className="text-sm font-black text-brand-text uppercase">Registrar Operación</h3>
                                {editingTxId && <button onClick={resetTxForm} className="text-[10px] font-black text-red-500 uppercase">Cancelar Edición</button>}
                             </div>
                            <form onSubmit={handleAddTx} className="space-y-6">
                               <div className="grid grid-cols-2 gap-2">
                                  <select value={txType} onChange={e => setTxType(e.target.value as any)} className="bg-brand-bg px-4 py-3 rounded-xl text-[10px] font-black uppercase text-brand-text outline-none focus:ring-1 focus:ring-brand-primary appearance-none">
                                     <option value="compra">Compra / Inversión</option>
                                     <option value="venta">Venta / Rescate</option>
                                     <option value="actualizacion">Actualización Valor</option>
                                     <option value="constitucion">Constitución</option>
                                     <option value="cancelacion">Cancelación</option>
                                  </select>
                                  <input type="date" value={txDate} onChange={e => setTxDate(e.target.value)} className="bg-brand-bg px-4 py-3 rounded-xl text-[10px] font-black uppercase outline-none focus:ring-1 focus:ring-brand-primary" />
                               </div>

                               <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                  {/* Contextual Qty Label */}
                                  <div className="space-y-1">
                                     <label className="text-[9px] font-black text-brand-muted-2 uppercase ml-1">
                                        {selectedInstrument?.type === 'Bono' || selectedInstrument?.type === 'ON' ? 'Nominales' : 
                                         selectedInstrument?.type === 'FCI' ? 'Cuotapartes' : 
                                         selectedInstrument?.type === 'PF UVA' ? 'UVA Qty' : 'Cantidad'}
                                     </label>
                                     <input type="text" inputMode="decimal" value={txQty} onChange={e => setTxQty(e.target.value)} placeholder="0.00" className="w-full bg-brand-bg px-4 py-3 rounded-xl text-xs font-bold outline-none" />
                                  </div>
                                  
                                  <div className="space-y-1">
                                     <label className="text-[9px] font-black text-brand-muted-2 uppercase ml-1">Precio Unit ({selectedExchange?.operationCurrency || 'ARS'})</label>
                                     <input type="text" inputMode="decimal" value={txPrice} onChange={e => setTxPrice(e.target.value)} placeholder="0.00" className="w-full bg-brand-bg px-4 py-3 rounded-xl text-xs font-bold outline-none" />
                                  </div>

                                  {/* Commission % - shown for non-fixed-term instruments */}
                                  {!['Plazo Fijo', 'Caución', 'Plazo Fijo UVA'].includes(selectedInstrument?.type || '') && (txType === 'compra' || txType === 'venta') && (
                                    <div className="space-y-1">
                                      <label className="text-[9px] font-black text-brand-muted-2 uppercase ml-1">Comisión %</label>
                                      <input type="text" inputMode="decimal" value={txComm} onChange={e => setTxComm(e.target.value)} placeholder="0.00%" className="w-full bg-brand-bg px-4 py-3 rounded-xl text-xs font-bold outline-none" />
                                    </div>
                                  )}

                                  {/* Total (Auto-calculated but editable) */}
                                  <div className="space-y-1 col-span-full">
                                     <label className="text-[9px] font-black text-brand-muted-2 uppercase ml-1 text-brand-primary">Total Operación ({selectedExchange?.operationCurrency || 'ARS'})</label>
                                     <input type="text" inputMode="decimal" value={txTotal} onChange={e => setTxTotal(e.target.value)} placeholder="Total" className="w-full bg-brand-bg px-4 py-3 rounded-xl text-sm font-black border-2 border-brand-primary/20 text-brand-primary outline-none" />
                                  </div>

                                  {/* Exchange Rate */}
                                  <div className="space-y-1">
                                     <label className="text-[9px] font-black text-brand-muted-2 uppercase ml-1">Cambio ({selectedInstrument?.dollarReference})</label>
                                     <input type="text" inputMode="decimal" value={txRate} onChange={e => setTxRate(e.target.value)} placeholder="1.00" className="w-full bg-brand-bg px-4 py-3 rounded-xl text-xs font-bold outline-none" />
                                  </div>

                                  {/* Fixed Income / Term Specific Fields */}
                                  {(txType === 'constitucion' || (['Plazo Fijo', 'Caución', 'Plazo Fijo UVA'].includes(selectedInstrument?.type || '') && txType === 'compra')) && (
                                    <>
                                      <div className="space-y-1">
                                        <label className="text-[9px] font-black text-brand-muted-2 uppercase ml-1">TNA %</label>
                                        <input type="text" inputMode="decimal" value={txTna} onChange={e => setTxTna(e.target.value)} placeholder="0%" className="w-full bg-brand-bg px-4 py-3 rounded-xl text-xs font-bold outline-none" />
                                      </div>
                                      <div className="space-y-1">
                                        <label className="text-[9px] font-black text-brand-muted-2 uppercase ml-1">Plazo (Días)</label>
                                        <input type="text" inputMode="decimal" value={txTerm} onChange={e => setTxTerm(e.target.value)} placeholder="30" className="w-full bg-brand-bg px-4 py-3 rounded-xl text-xs font-bold outline-none" />
                                      </div>
                                      <div className="space-y-1">
                                        <label className="text-[9px] font-black text-brand-muted-2 uppercase ml-1">Vencimiento</label>
                                        <input type="date" value={txDueDate} onChange={e => setTxDueDate(e.target.value)} className="w-full bg-brand-bg px-4 py-3 rounded-xl text-[10px] font-bold outline-none shadow-sm" />
                                      </div>
                                    </>
                                  )}
                                  
                                  {/* UVA Specific */}
                                  {selectedInstrument?.type === 'PF UVA' && txType === 'constitucion' && (
                                     <div className="space-y-1">
                                        <label className="text-[9px] font-black text-brand-muted-2 uppercase ml-1">UVA Inicial</label>
                                        <input type="text" inputMode="decimal" value={txUvaInit} onChange={e => setTxUvaInit(e.target.value)} placeholder="0.00" className="w-full bg-brand-bg px-4 py-3 rounded-xl text-xs font-bold outline-none" />
                                     </div>
                                  )}
                                  {selectedInstrument?.type === 'PF UVA' && txType === 'cancelacion' && (
                                     <div className="space-y-1">
                                        <label className="text-[9px] font-black text-brand-muted-2 uppercase ml-1">UVA Final</label>
                                        <input type="text" inputMode="decimal" value={txUvaFinal} onChange={e => setTxUvaFinal(e.target.value)} placeholder="0.00" className="w-full bg-brand-bg px-4 py-3 rounded-xl text-xs font-bold outline-none" />
                                     </div>
                                  )}
                               </div>
                               <button type="submit" className="w-full bg-brand-primary text-white font-black py-4 rounded-2xl uppercase tracking-widest shadow-xl shadow-brand-primary/20 hover:bg-brand-secondary transition-all active:scale-95">
                                 {editingTxId ? 'Guardar Cambios' : 'Confirmar Movimiento'}
                               </button>
                            </form>
                         </div>

                         <div className="sleek-card rounded-[40px] bg-white border border-brand-muted overflow-hidden shadow-sm">
                             <div className="p-6 border-b border-brand-bg flex items-center justify-between">
                                <span className="font-black text-xs uppercase text-brand-muted-2 tracking-widest">Historial de Movimientos</span>
                             </div>
                            <div className="divide-y divide-brand-bg max-h-[400px] overflow-y-auto">
                                {transactions.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(tx => (
                                  <div key={tx.id} className={cn(
                                    "p-6 flex items-center justify-between group transition-all",
                                    tx.needsReview ? "bg-amber-50 hover:bg-amber-100" : "hover:bg-brand-bg/30"
                                  )}>
                                     <div className="flex items-center gap-4">
                                        <div className={cn(
                                          "h-10 w-10 rounded-xl flex items-center justify-center font-black text-[10px]", 
                                          tx.type === 'compra' || tx.type === 'constitucion' ? "bg-emerald-50 text-emerald-600" : 
                                          tx.type === 'venta' || tx.type === 'cancelacion' ? "bg-red-50 text-red-600" : "bg-blue-50 text-blue-600"
                                        )}>
                                           {tx.type === 'compra' || tx.type === 'constitucion' ? 'BUY' : tx.type === 'venta' || tx.type === 'cancelacion' ? 'SEL' : 'ACT'}
                                        </div>
                                        <div>
                                           <div className="text-[10px] font-black uppercase tracking-tight flex items-center gap-2">
                                             {tx.type}
                                             {tx.needsReview && (
                                               <div className="flex items-center gap-1 text-amber-600" title="Falta tipo de cambio">
                                                 <AlertTriangle size={10} />
                                                 <span className="text-[7px] font-black uppercase tracking-tight">Revisar</span>
                                               </div>
                                             )}
                                           </div>
                                           <div className="text-[9px] text-brand-muted-2 font-bold">{tx.date}</div>
                                        </div>
                                     </div>
                                     <div className="flex items-center gap-6">
                                        <div className="text-right">
                                           <div className="text-sm font-black font-mono">{formatCurrency(tx.total || 0)}</div>
                                           <div className="text-[8px] text-brand-muted-2 uppercase">{tx.quantity?.toLocaleString()} UN.</div>
                                            <div className="text-[8px] font-bold opacity-60 text-right">@ {formatCurrency(tx.price || 0)} / UN</div>
                                        </div>
                                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                           <button 
                                             onClick={() => {
                                               setEditingTxId(tx.id!);
                                               setTxType(tx.type);
                                               setTxDate(tx.date);
                                               setTxQty(tx.quantity || '');
                                               setTxPrice(tx.price || '');
                                               setTxTotal(tx.total || '');
                                               setTxRate(tx.exchangeRate?.toString() || '1');
                                               setTxTna(tx.tna || '');
                                               setTxDueDate(tx.dueDate || '');
                                               setTxTerm(tx.term || '');
                                               setTxUvaInit(tx.uvaInitialValue || '');
                                               setTxUvaFinal(tx.uvaFinalValue || '');
                                               setTxComm(tx.commission || '');
                                               setTxNominal(tx.nominalValue || '');
                                             }}
                                             className="p-1 px-2 bg-brand-bg rounded-lg text-brand-muted-2 hover:text-brand-primary"
                                           >
                                              <Edit2 size={12} />
                                           </button>
                                           <button onClick={() => handleDeleteTx(tx.id!)} className="p-1 px-2 bg-red-50 rounded-lg text-red-400 hover:text-red-600">
                                              <Trash2 size={12} />
                                           </button>
                                        </div>
                                     </div>
                                  </div>
                                ))}
                             </div>
                            </div>
                         </div>
                      </div>
                  )}
              </motion.div>
            )}
         </main>
      </div>
      {/* Edit Exchange Modal */}
      <AnimatePresence>
        {editingExchangeId && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white rounded-[32px] p-8 w-full max-w-md shadow-2xl">
              <h3 className="text-xl font-black text-brand-text mb-6">Editar Exchange</h3>
              <form onSubmit={handleUpdateExchange} className="space-y-4">
                <input placeholder="Nombre" value={eName} onChange={e => setEName(e.target.value)} className="w-full bg-brand-bg px-4 py-3 rounded-xl text-sm font-bold border border-brand-muted" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={eType} onChange={e => setEType(e.target.value as any)} className="bg-brand-bg px-3 py-3 rounded-xl text-xs font-black uppercase border border-brand-muted">
                    {EXCHANGE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                  <select value={eOpCur} onChange={e => setEOpCur(e.target.value as any)} className="bg-brand-bg px-3 py-3 rounded-xl text-xs font-black uppercase border border-brand-muted">
                    <option value="ARS">ARS</option>
                    <option value="USD">USD</option>
                    <option value="USDT">USDT</option>
                  </select>
                </div>
                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={() => setEditingExchangeId(null)} className="flex-1 py-3 font-black text-brand-muted-2 text-xs uppercase">Cancelar</button>
                  <button type="submit" className="flex-[2] bg-brand-primary text-white py-3 rounded-xl font-black text-xs uppercase shadow-lg shadow-brand-primary/20">Guardar Cambios</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Instrument Modal */}
      <AnimatePresence>
        {editingInstrumentId && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white rounded-[32px] p-8 w-full max-w-md shadow-2xl">
              <h3 className="text-xl font-black text-brand-text mb-6">Editar Instrumento</h3>
              <form onSubmit={handleUpdateInstrument} className="space-y-4">
                <input placeholder="Nombre" value={iName} onChange={e => setIName(e.target.value)} className="w-full bg-brand-bg px-4 py-3 rounded-xl text-sm font-bold border border-brand-muted" />
                <div className="grid grid-cols-2 gap-2">
                  <input placeholder="Ticker" value={iTicker} onChange={e => setITicker(e.target.value)} className="bg-brand-bg px-4 py-3 rounded-xl text-sm font-bold border border-brand-muted uppercase" />
                  <select value={iType} onChange={e => setIType(e.target.value as any)} className="bg-brand-bg px-3 py-3 rounded-xl text-xs font-black uppercase border border-brand-muted">
                    {(selectedExchange ? EXCHANGE_INSTRUMENT_MAP[selectedExchange.type] : INSTRUMENT_TYPES).map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <select value={iDolRef} onChange={e => setIDolRef(e.target.value as any)} className="w-full bg-brand-bg px-4 py-3 rounded-xl text-xs font-black uppercase border border-brand-muted">
                  {DOLLAR_TYPES.map(d => <option key={d.id} value={d.id}>{d.label}</option>)}
                </select>
                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={() => setEditingInstrumentId(null)} className="flex-1 py-3 font-black text-brand-muted-2 text-xs uppercase">Cancelar</button>
                  <button type="submit" className="flex-[2] bg-brand-primary text-white py-3 rounded-xl font-black text-xs uppercase shadow-lg shadow-brand-primary/20">Guardar Cambios</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
