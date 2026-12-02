import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { OddsFormat } from '../types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency: 'MXN' | 'USD' = 'MXN'): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatCompactNumber(num: number): string {
  return new Intl.NumberFormat('es-MX').format(Math.round(num));
}

export function formatOdds(decimalOdds: number, format: OddsFormat = 'decimal'): string {
  const safeOdds = Math.max(1.01, Number(decimalOdds) || 1.01);
  if (format === 'decimal') {
    return safeOdds.toFixed(2);
  }
  if (safeOdds >= 2.0) {
    const american = Math.round((safeOdds - 1) * 100);
    return `+${american}`;
  }
  const american = Math.round(-100 / (safeOdds - 1));
  return `${american}`;
}

export function formatClock(minute: number, second: number, sportId: string): string {
  const secStr = String(second).padStart(2, '0');
  if (sportId === 'football') {
    return `${minute}:${secStr}`;
  }
  if (sportId === 'basketball' || sportId === 'nfl') {
    return `${String(minute).padStart(2, '0')}:${secStr}`;
  }
  if (sportId === 'mma' || sportId === 'boxing' || sportId === 'esports') {
    return `${minute}:${secStr}`;
  }
  return `${minute}'`;
}

export function formatCountdown(totalSeconds: number): string {
  if (totalSeconds <= 0) return 'EN CURSO';
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}
