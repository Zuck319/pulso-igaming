import { INITIAL_CASINO_GAMES } from '../data/casinoData';
import type { CasinoGame, SlotCategory, SlotProvider } from '../types';

/**
 * PULSO Originals — 100% In-House Cryptographic Casino RNG Service
 * --------------------------------------------------------------------------
 * Zero external slot APIs, zero third-party iframes.
 * Uses Web Crypto API (`crypto.getRandomValues`) for fair, unbiased outcomes
 * across Blackjack, Crash, Mines, European Roulette, Dice, and Pulso 777 Slots.
 */

export function secureRandom(): number {
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    window.crypto.getRandomValues(arr);
    return arr[0] / (0xffffffff + 1);
  }
  return Math.random();
}

export function secureInt(min: number, maxInclusive: number): number {
  const span = maxInclusive - min + 1;
  return min + Math.floor(secureRandom() * span);
}

/**
 * Generates a fair Crash point with 1% house edge (99% RTP)
 */
export function generateCrashPoint(): number {
  const r = secureRandom();
  if (r < 0.01) return 1.0; // 1% instant crash
  const raw = 0.99 / (1 - r);
  return Math.min(1000, Math.max(1.01, Number(raw.toFixed(2))));
}

/**
 * Exact combinatorial multiplier for Mines 5x5 (99% RTP)
 */
export function calculateMinesMultiplier(minesCount: number, safeRevealed: number): number {
  if (safeRevealed <= 0) return 1;
  const total = 25;
  let prob = 1;
  for (let i = 0; i < safeRevealed; i++) {
    prob *= (total - minesCount - i) / (total - i);
  }
  if (prob <= 0) return 1;
  return Number((0.99 / prob).toFixed(2));
}

class SlotsService {
  private games: CasinoGame[] = INITIAL_CASINO_GAMES;

  public getCatalog(filters?: {
    provider?: SlotProvider;
    category?: SlotCategory;
    search?: string;
  }): CasinoGame[] {
    return this.games.filter((g) => {
      if (filters?.provider && filters.provider !== 'Todos' && g.provider !== filters.provider) {
        return false;
      }
      if (
        filters?.category &&
        filters.category !== 'Todos' &&
        !g.categories.includes(filters.category)
      ) {
        return false;
      }
      if (filters?.search && filters.search.trim().length > 0) {
        const q = filters.search.toLowerCase();
        return (
          g.title.toLowerCase().includes(q) ||
          g.provider.toLowerCase().includes(q) ||
          g.themeTag.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }
}

export const slotsService = new SlotsService();
