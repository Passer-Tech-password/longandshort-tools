import type { AppNotification, JournalTrade, TradingAlert, UserProfile, UserSettings } from '@/types/user';
import { defaultSettings, type UserDataBackend } from './types';

/**
 * DEMO user-data backend (localStorage).
 *
 * Used only when Firebase is not configured. Data never leaves the device and
 * is clearly labelled as demo mode throughout the UI — it is not a production
 * persistence layer.
 */

const KEY = (uid: string) => `lst.demo.data.${uid}`;

interface Blob {
  profile: UserProfile | null;
  settings: UserSettings | null;
  journal: JournalTrade[];
  alerts: TradingAlert[];
  notifications: AppNotification[];
}

const EMPTY: Blob = { profile: null, settings: null, journal: [], alerts: [], notifications: [] };

function read(uid: string): Blob {
  if (typeof window === 'undefined') return { ...EMPTY };
  try {
    const raw = localStorage.getItem(KEY(uid));
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<Blob>) } : { ...EMPTY };
  } catch {
    return { ...EMPTY };
  }
}

function write(uid: string, blob: Blob) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEY(uid), JSON.stringify(blob));
}

export class DemoUserDataBackend implements UserDataBackend {
  readonly mode = 'demo' as const;

  async getProfile(uid: string): Promise<UserProfile | null> {
    return read(uid).profile;
  }

  async saveProfile(profile: UserProfile): Promise<void> {
    const blob = read(profile.uid);
    write(profile.uid, { ...blob, profile: { ...profile, updatedAt: Date.now() } });
  }

  async getSettings(uid: string): Promise<UserSettings> {
    return read(uid).settings ?? defaultSettings(uid);
  }

  async saveSettings(settings: UserSettings): Promise<void> {
    const blob = read(settings.uid);
    write(settings.uid, { ...blob, settings });
  }

  async listJournal(uid: string): Promise<JournalTrade[]> {
    return read(uid).journal.slice().sort((a, b) => b.openedAt - a.openedAt);
  }

  async addJournalTrade(uid: string, trade: JournalTrade): Promise<void> {
    const blob = read(uid);
    write(uid, { ...blob, journal: [trade, ...blob.journal] });
  }

  async updateJournalTrade(uid: string, id: string, patch: Partial<JournalTrade>): Promise<void> {
    const blob = read(uid);
    write(uid, {
      ...blob,
      journal: blob.journal.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: Date.now() } : t)),
    });
  }

  async deleteJournalTrade(uid: string, id: string): Promise<void> {
    const blob = read(uid);
    write(uid, { ...blob, journal: blob.journal.filter((t) => t.id !== id) });
  }

  async listAlerts(uid: string): Promise<TradingAlert[]> {
    return read(uid).alerts.slice().sort((a, b) => b.createdAt - a.createdAt);
  }

  async addAlert(uid: string, alert: TradingAlert): Promise<void> {
    const blob = read(uid);
    write(uid, { ...blob, alerts: [alert, ...blob.alerts] });
  }

  async updateAlert(uid: string, id: string, patch: Partial<TradingAlert>): Promise<void> {
    const blob = read(uid);
    write(uid, { ...blob, alerts: blob.alerts.map((a) => (a.id === id ? { ...a, ...patch } : a)) });
  }

  async deleteAlert(uid: string, id: string): Promise<void> {
    const blob = read(uid);
    write(uid, { ...blob, alerts: blob.alerts.filter((a) => a.id !== id) });
  }

  async listNotifications(uid: string): Promise<AppNotification[]> {
    return read(uid).notifications.slice().sort((a, b) => b.createdAt - a.createdAt);
  }

  async updateNotification(uid: string, id: string, patch: Partial<AppNotification>): Promise<void> {
    const blob = read(uid);
    write(uid, {
      ...blob,
      notifications: blob.notifications.map((n) => (n.id === id ? { ...n, ...patch } : n)),
    });
  }
}
