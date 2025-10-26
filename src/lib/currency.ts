/**
 * Currency formatting utilities for the invoice system
 * Default currency: SAR (Saudi Riyal)
 */

// Main currency for the system
export const SYSTEM_CURRENCY = 'SAR';

// Currency symbol
export const CURRENCY_SYMBOL = 'ر.س';

// Format currency with Saudi Riyal as default
export function formatCurrency(amount: number, currency: string = SYSTEM_CURRENCY): string {
  // Format for SAR with proper Arabic formatting
  const formatted = new Intl.NumberFormat('ar-SA', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
  
  // Replace currency code with symbol for SAR
  return formatted.replace('SAR', 'ر.س');
}

// Format currency without symbol (just number with decimals)
export function formatCurrencyValue(amount: number): string {
  return new Intl.NumberFormat('ar-SA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// Parse currency string to number
export function parseCurrency(currencyString: string): number {
  const cleanString = currencyString.replace(/[^0-9.-]/g, '');
  return parseFloat(cleanString) || 0;
}

// Get currency info
export function getCurrencyInfo() {
  return {
    code: SYSTEM_CURRENCY,
    symbol: CURRENCY_SYMBOL,
    name: 'Saudi Riyal',
    nameAr: 'ريال سعودي'
  };
}