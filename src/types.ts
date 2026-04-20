export interface Income {
  id?: string;
  name: string;
  amount: number;
  month: string;
}

export interface FixedExpense {
  id?: string;
  day: number;
  description: string;
  amount: number;
  month: string;
}

export interface VariableExpense {
  id?: string;
  day: number;
  category: string;
  description: string;
  amount: number;
  month: string;
}

export interface InstallmentPlan {
  id?: string;
  description: string;
  totalAmount: number;
  installmentAmount?: number;
  installments: number;
  startMonth: string;
  bank: string;
}

export interface Subscription {
  id?: string;
  name: string;
  amount: number;
  type: 'pesos' | 'usd';
  dollarRate: number;
  bank: string;
  active: boolean;
}

export type ExchangeType = 'Cripto' | 'Broker' | 'Banco' | 'Billetera virtual';
export type InstrumentType = 'Cripto' | 'Dólar' | 'Acciones' | 'CEDEARs' | 'Bonos' | 'ON' | 'Letras' | 'FCI' | 'Plazo Fijo' | 'Caución' | 'Plazo Fijo UVA';
export type DollarType = 'blue' | 'oficial' | 'tarjeta' | 'crypto' | 'mep' | 'ccl';

export interface USDRate {
  compra: number;
  venta: number;
  casa: string;
  nombre: string;
}

export interface USDRates {
  oficial: USDRate;
  blue: USDRate;
  tarjeta: USDRate;
  crypto: USDRate;
  mep: USDRate;
  ccl: USDRate;
  lastUpdate: string;
}

export interface Exchange {
  id?: string;
  name: string;
  type: ExchangeType;
  operationCurrency: 'ARS' | 'USD' | 'USDT';
  dashboardCurrency: 'ARS' | 'USD';
  dollarReference: DollarType;
  totalBalanceARS?: number;
}

export interface Instrument {
  id?: string;
  name: string;
  ticker: string;
  type: InstrumentType;
  dollarReference: DollarType;
  qty: number;
  ppc: number; // Precio Promedio de Compra (en moneda de operación)
  ppcARS?: number; // Precio Promedio de Compra (compilado en ARS históricamente)
  totalRealizedPnL: number;
  lastPrice?: number;
  lastUpdated?: string;
  hasIntegrityErrors?: boolean;
}

export interface Transaction {
  id?: string;
  type: 'compra' | 'venta' | 'actualizacion' | 'cupon' | 'constitucion' | 'cancelacion';
  date: string;
  quantity?: number;
  price?: number;
  total?: number;
  exchangeRate?: number;
  createdAt?: any; // Timestamp or ISO string
  needsReview?: boolean;
  // Specific fields for diverse instruments
  commission?: number;
  commissionTotal?: number;
  term?: number; // Days
  tna?: number;
  dueDate?: string;
  uvaInitialValue?: number;
  uvaFinalValue?: number;
  uvaQty?: number;
  nominalValue?: number;
  interestEarned?: number;
  realizedPnL?: number;
}

export interface InvestmentVehicle {
  id?: string;
  name: string;
  type: string;
  currency: 'ARS' | 'USD';
  dollarReference: DollarType;
  balance?: number;
  netInvestment?: number;
}

export interface UserSettings {
  pctFixed: number;
  pctVariable: number;
  pctSavings: number;
  // Dynamic lists
  commonFixedExpenses: string[];
  variableCategories: string[];
}

export const CATEGORIES = ['Comida', 'Ocio', 'Animales', 'Salud', 'Trabajo', 'Regalos', 'Casa', 'Ahorro', 'Otros'];

export const CAT_COLORS: Record<string, string> = {
  'Comida': '#10b981',
  'Ocio': '#8b5cf6',
  'Animales': '#f59e0b',
  'Salud': '#3b82f6',
  'Trabajo': '#6366f1',
  'Regalos': '#ec4899',
  'Casa': '#f97316',
  'Ahorro': '#0d9488',
  'Otros': '#64748b'
};

export const COMMON_FIXED_EXPENSES = [
  'Seguro Ivan',
  'Luz',
  'Aysa',
  'Seguro Evelyn',
  'Seguro Casa',
  'Patente FOCUS',
  'Patente ETIOS',
  'ABL',
  'Ps',
  'Monotributo',
  'Gas',
  'Movistar',
  'Internet',
  'Alquiler',
  'Cochera'
];

export const BANKS = ['Galicia', 'Santander', 'BBVA', 'Macro', 'Naranja X', 'Mercado Pago', 'Brubank', 'Personal Pay', 'Otro'];
