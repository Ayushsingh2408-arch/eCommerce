import { createInitialState } from '../data/seedData.js';

const STORAGE_KEY = 'novacart_srs_db_v1';

/**
 * In-memory fallback when localStorage is unavailable (e.g., Node test runner).
 */
let memoryFallback = null;

function hasLocalStorage() {
  try {
    return typeof globalThis.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export async function loadDatabase() {
  if (hasLocalStorage()) {
    try {
      const raw = globalThis.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && Array.isArray(parsed.products)) {
          return parsed;
        }
      }
    } catch {
      // Corrupted storage falls back cleanly to initial state
    }
  } else if (memoryFallback) {
    return memoryFallback;
  }

  const initial = await createInitialState();
  saveDatabase(initial);
  return initial;
}

export function saveDatabase(state) {
  if (hasLocalStorage()) {
    try {
      globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors gracefully
    }
  } else {
    memoryFallback = state;
  }
}

export async function resetDatabase() {
  const initial = await createInitialState();
  saveDatabase(initial);
  return initial;
}
