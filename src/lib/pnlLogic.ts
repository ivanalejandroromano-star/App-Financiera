import { Transaction, Exchange } from '@/src/types';

/**
 * Checks if the exchange operations involve a foreign currency cost basis (e.g. USD).
 * Currently focuses on Bitso, Binance or any USD operation currency.
 */
export function isForeignCurrencyCost(exchangeProps?: { operationCurrency: string }) {
  if (!exchangeProps) return false;
  return exchangeProps.operationCurrency === 'USD' || exchangeProps.operationCurrency === 'USDT';
}

export interface PnLBaseStats {
  qty: number;
  ppc: number;
  ppcARS: number;
  totalRealizedPnL: number;
  hasIntegrityErrors: boolean;
  lastPrice: number;
  needsReviewTxIds: string[];
}

/**
 * Pure function to calculate PnL and stats for an instrument.
 * Handles stable ordering requirements and historical ARS conversion fix.
 */
export function calculateInstrumentPnL(txs: Transaction[], isForeign: boolean): PnLBaseStats {
  let qty = 0;
  let totalCost = 0;
  let totalCostARS = 0;
  let totalRealizedPnL = 0;
  let hasIntegrityErrors = false;
  const needsReviewTxIds: string[] = [];

  // Sort logic is already handled by the caller to ensure UI consistency 
  // but we assume txs are ordered correctly here.

  for (const tx of txs) {
    const tQty = tx.quantity || 0;
    const tPrice = tx.price || 0;
    const tRate = tx.exchangeRate || 1;

    // Task 7: Missing rate for non-ARS ops
    if (isForeign && (!tx.exchangeRate || tx.exchangeRate === 0)) {
       needsReviewTxIds.push(tx.id!);
       continue; // Exclude from calculation
    }

    const tTotal = tx.total || (tQty * tPrice);
    const tTotalARS = isForeign ? tTotal * tRate : tTotal;

    if (tx.type === 'compra' || tx.type === 'constitucion') {
      qty += tQty;
      totalCost += tTotal;
      totalCostARS += tTotalARS;
    } else if (tx.type === 'venta' || tx.type === 'cancelacion') {
      // Validate sale <= holding
      if (tQty > qty + 0.00000001) {
        hasIntegrityErrors = true;
        continue;
      }

      const ppcARS = qty > 0 ? totalCostARS / qty : 0;
      const ppc = qty > 0 ? totalCost / qty : 0;

      // Realized PnL always in ARS
      const pnlARS = tTotalARS - (ppcARS * tQty);
      totalRealizedPnL += pnlARS;

      qty -= tQty;
      totalCost = qty > 0 ? ppc * qty : 0;
      totalCostARS = qty > 0 ? ppcARS * qty : 0;
    }
  }

  const ppc = qty > 0 ? totalCost / qty : 0;
  const ppcARS = qty > 0 ? totalCostARS / qty : 0;

  // Last Price logic (Task 2)
  let lastPrice = 0;
  const lastUpdate = [...txs].reverse().find(t => t.type === 'actualizacion');
  if (lastUpdate && lastUpdate.price) {
    lastPrice = lastUpdate.price;
  } else {
    const lastOp = [...txs].reverse().find(t => t.type === 'compra' || t.type === 'venta' || t.type === 'constitucion');
    if (lastOp && lastOp.price) {
      lastPrice = lastOp.price;
    }
  }

  return {
    qty,
    ppc,
    ppcARS,
    totalRealizedPnL,
    hasIntegrityErrors,
    lastPrice,
    needsReviewTxIds
  };
}
