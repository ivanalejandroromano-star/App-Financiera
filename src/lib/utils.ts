import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
  }).format(amount);
}

export function parseNumeric(val: string | number): number {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  
  let s = val.toString().trim();
  if (!s) return 0;

  // Handle Argentine formatting: "1.234,56"
  // If dot and comma exist, dot is thousand, comma is decimal
  if (s.includes('.') && s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } 
  // If only comma, it's decimal
  else if (s.includes(',')) {
    s = s.replace(',', '.');
  }
  // If only dot, it could be decimal (1.50) or thousand (1.000)
  else if (s.includes('.')) {
    const parts = s.split('.');
    // If last part has 3 digits, it's likely a thousand separator (e.g. 700.000)
    if (parts[parts.length - 1].length === 3) {
      s = s.replace(/\./g, '');
    }
  }

  const parsed = parseFloat(s);
  return isNaN(parsed) ? 0 : parsed;
}
