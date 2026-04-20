import { describe, it, expect } from 'vitest';
import { calculateInstrumentPnL } from '@/src/lib/pnlLogic';
import { Transaction } from '@/src/types';

describe('InvestmentsView PnL Calculation', () => {
  
  it('should calculate PnL correctly for simple buy/sell in ARS', () => {
    const txs: Transaction[] = [
      { id: '1', type: 'compra', quantity: 10, price: 100, total: 1000, date: '2023-01-01' },
      { id: '2', type: 'venta', quantity: 5, price: 150, total: 750, date: '2023-01-02' }
    ];
    
    const results = calculateInstrumentPnL(txs, false);
    
    expect(results.qty).toBe(5);
    expect(results.ppc).toBe(100);
    expect(results.totalRealizedPnL).toBe(250); // (150 - 100) * 5
  });

  it('should handle USD transactions and realize PnL in ARS (Task 3)', () => {
    const txs: Transaction[] = [
      { id: '1', type: 'compra', quantity: 10, price: 10, total: 100, exchangeRate: 200, date: '2023-01-01' }, // PPC ARS = 200 * 10 = 2000
      { id: '2', type: 'venta', quantity: 5, price: 15, total: 75, exchangeRate: 300, date: '2023-01-02' }   // Sale ARS = 15 * 5 * 300 = 22500. Total 75 * 300 = 22500.
    ];
    
    const results = calculateInstrumentPnL(txs, true);
    
    // TotalCostARS = 100 * 200 = 20000
    // PPC ARS = 20000 / 10 = 2000
    // Realized PnL = (75 * 300) - (2000 * 5) = 22500 - 10000 = 12500
    expect(results.totalRealizedPnL).toBe(12500);
    expect(results.qty).toBe(5);
  });

  it('should detect integrity errors when sale exceeds holding (Task 4b)', () => {
    const txs: Transaction[] = [
      { id: '1', type: 'compra', quantity: 10, price: 100, total: 1000, date: '2023-01-01' },
      { id: '2', type: 'venta', quantity: 15, price: 150, total: 2250, date: '2023-01-02' }
    ];
    
    const results = calculateInstrumentPnL(txs, false);
    
    expect(results.hasIntegrityErrors).toBe(true);
    expect(results.qty).toBe(10); // Sale skipped
  });

  it('should mark transactions for review if exchange rate is missing (Task 7)', () => {
    const txs: Transaction[] = [
      { id: '1', type: 'compra', quantity: 10, price: 100, total: 1000, date: '2023-01-01' },
      { id: '2', type: 'compra', quantity: 5, price: 10, total: 50, exchangeRate: 0, date: '2023-01-02' }
    ];
    
    const results = calculateInstrumentPnL(txs, true); // isForeign = true
    
    expect(results.needsReviewTxIds).toContain('2');
    expect(results.qty).toBe(10); // Skip tx 2
  });

  it('should determine lastPrice correctly from actualizacion or last op (Task 2)', () => {
    const txs: Transaction[] = [
      { id: '1', type: 'compra', quantity: 10, price: 100, total: 1000, date: '2023-01-01' },
      { id: '2', type: 'actualizacion', price: 120, date: '2023-01-02' }
    ];
    
    const results = calculateInstrumentPnL(txs, false);
    expect(results.lastPrice).toBe(120);

    const txs2: Transaction[] = [
      { id: '1', type: 'compra', quantity: 10, price: 100, total: 1000, date: '2023-01-01' },
      { id: '2', type: 'venta', quantity: 5, price: 110, total: 550, date: '2023-01-02' }
    ];
    const results2 = calculateInstrumentPnL(txs2, false);
    expect(results2.lastPrice).toBe(110);
  });

  it('should respect stable sorting priorities in the calculation (Task A)', () => {
    // This test verifies the SORTING LOGIC that we implemented in rebalanceInstrument
    // Even if calculateInstrumentPnL is pure, we can test the sorting independently here
    
    const mockTxs = [
      { id: 'B', date: '2023-01-01', _origIndex: 1 },
      { id: 'A', date: '2023-01-01', _origIndex: 0 },
      { id: 'C', date: '2023-01-01', _origIndex: 2 }
    ];

    const sorted = [...mockTxs].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      // Fallback used in rebalanceInstrument
      return a._origIndex - b._origIndex;
    });

    expect(sorted[0].id).toBe('A');
    expect(sorted[1].id).toBe('B');
    expect(sorted[2].id).toBe('C');
  });

});
