import type {
  CasualLaborLog,
  DeductibleExpense,
  FarmProfile,
  Language,
  ReverseInvoice,
  TutorMessage,
} from '../types/shambabooks';
import {
  INITIAL_EXPENSES,
  INITIAL_FARM_PROFILE,
  INITIAL_LABOR_LOGS,
  INITIAL_REVERSE_INVOICES,
  INITIAL_TUTOR_MESSAGES,
} from '../data/initialFarmData';

const STORAGE_KEY = 'shambabooks_state_v1';

export interface OfflinePendingItem {
  id: string;
  kind: 'sms' | 'receipt' | 'labor';
  payload: Record<string, string>;
  createdAt: string;
}

export interface PersistedShambaState {
  language: Language;
  profile: FarmProfile;
  invoices: ReverseInvoice[];
  expenses: DeductibleExpense[];
  laborLogs: CasualLaborLog[];
  tutorMessages: TutorMessage[];
  offlineQueue: OfflinePendingItem[];
}

export function loadShambaState(): PersistedShambaState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        language: 'en',
        profile: INITIAL_FARM_PROFILE,
        invoices: INITIAL_REVERSE_INVOICES,
        expenses: INITIAL_EXPENSES,
        laborLogs: INITIAL_LABOR_LOGS,
        tutorMessages: INITIAL_TUTOR_MESSAGES,
        offlineQueue: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedShambaState>;
    return {
      language: parsed.language === 'sw' ? 'sw' : 'en',
      profile: parsed.profile ?? INITIAL_FARM_PROFILE,
      invoices: parsed.invoices ?? INITIAL_REVERSE_INVOICES,
      expenses: parsed.expenses ?? INITIAL_EXPENSES,
      laborLogs: parsed.laborLogs ?? INITIAL_LABOR_LOGS,
      tutorMessages: parsed.tutorMessages ?? INITIAL_TUTOR_MESSAGES,
      offlineQueue: parsed.offlineQueue ?? [],
    };
  } catch {
    return {
      language: 'en',
      profile: INITIAL_FARM_PROFILE,
      invoices: INITIAL_REVERSE_INVOICES,
      expenses: INITIAL_EXPENSES,
      laborLogs: INITIAL_LABOR_LOGS,
      tutorMessages: INITIAL_TUTOR_MESSAGES,
      offlineQueue: [],
    };
  }
}

export function saveShambaState(state: PersistedShambaState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly in low-storage devices
  }
}

export function resetShambaState(): PersistedShambaState {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return loadShambaState();
}
