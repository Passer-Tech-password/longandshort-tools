import type {
  AppNotification,
  JournalTrade,
  TradingAlert,
  UserProfile,
  UserSettings,
} from '@/types/user';

/**
 * User-owned data contract (journal, alerts, notifications, profile, settings).
 *
 * Two interchangeable backends implement this: a Firestore client backend used
 * when Firebase is configured, and a clearly-labelled localStorage demo backend
 * used otherwise so the app stays testable without a backend.
 */

export type UserDataMode = 'firebase' | 'demo';

export interface UserDataBackend {
  readonly mode: UserDataMode;

  getProfile(uid: string): Promise<UserProfile | null>;
  saveProfile(profile: UserProfile): Promise<void>;

  getSettings(uid: string): Promise<UserSettings>;
  saveSettings(settings: UserSettings): Promise<void>;

  listJournal(uid: string): Promise<JournalTrade[]>;
  addJournalTrade(uid: string, trade: JournalTrade): Promise<void>;
  updateJournalTrade(uid: string, id: string, patch: Partial<JournalTrade>): Promise<void>;
  deleteJournalTrade(uid: string, id: string): Promise<void>;

  listAlerts(uid: string): Promise<TradingAlert[]>;
  addAlert(uid: string, alert: TradingAlert): Promise<void>;
  updateAlert(uid: string, id: string, patch: Partial<TradingAlert>): Promise<void>;
  deleteAlert(uid: string, id: string): Promise<void>;

  listNotifications(uid: string): Promise<AppNotification[]>;
  updateNotification(uid: string, id: string, patch: Partial<AppNotification>): Promise<void>;
}

export function defaultSettings(uid: string): UserSettings {
  return {
    uid,
    maxRiskPerTrade: 1,
    maxDailyLossPercent: 3,
    maxWeeklyLossPercent: 6,
    maxMonthlyLossPercent: 12,
    maxOpenExposurePercent: 50,
    notifications: {
      priceAlerts: true,
      aiAnalysis: true,
      subscription: true,
      payment: true,
      security: true,
      announcements: false,
    },
  };
}

export function defaultProfile(
  uid: string,
  email: string | null,
  displayName: string | null,
  photoURL: string | null
): UserProfile {
  const now = Date.now();
  return {
    uid,
    fullName: displayName ?? (email ? email.split('@')[0] : 'Trader'),
    email: email ?? '',
    emailVerified: false,
    photoURL: photoURL ?? undefined,
    preferredCurrency: 'USD',
    preferredTimeZone: 'UTC',
    createdAt: now,
    updatedAt: now,
  };
}

/** Collision-resistant id for user-generated records. */
export function createId(prefix = 'id'): string {
  const random =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}_${random}`;
}
