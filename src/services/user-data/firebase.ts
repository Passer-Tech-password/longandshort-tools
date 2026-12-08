import { firebaseClientConfig } from '@/lib/config';
import type { AppNotification, JournalTrade, TradingAlert, UserProfile, UserSettings } from '@/types/user';
import { defaultSettings, type UserDataBackend } from './types';

/**
 * Firebase Firestore client backend for user-owned data.
 *
 * Firestore rejects `undefined` field values, so writes are stripped first. All
 * collections live under `users/{uid}` and are protected by security rules that
 * only allow the owner (and admins) to read or write.
 */

type Firestore = import('firebase/firestore').Firestore;

let dbPromise: Promise<Firestore> | null = null;

async function database(): Promise<Firestore> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const appMod = await import('firebase/app');
      const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(firebaseClientConfig);
      const fs = await import('firebase/firestore');
      return fs.getFirestore(app);
    })();
  }
  return dbPromise;
}

/** Remove undefined keys so Firestore does not reject the write. */
function clean<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) if (v !== undefined) out[k] = v;
  return out;
}

export class FirebaseUserDataBackend implements UserDataBackend {
  readonly mode = 'firebase' as const;

  private async ctx() {
    const db = await database();
    const fs = await import('firebase/firestore');
    return { db, fs };
  }

  async getProfile(uid: string): Promise<UserProfile | null> {
    const { db, fs } = await this.ctx();
    const snap = await fs.getDoc(fs.doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    const now = Date.now();
    return {
      uid,
      fullName: (d.fullName as string) ?? '',
      email: (d.email as string) ?? '',
      emailVerified: Boolean(d.emailVerified),
      photoURL: (d.photoURL as string) ?? undefined,
      preferredCurrency: (d.preferredCurrency as string) ?? 'USD',
      preferredTimeZone: (d.preferredTimeZone as string) ?? 'UTC',
      createdAt: (d.createdAt as number) ?? now,
      updatedAt: (d.updatedAt as number) ?? now,
    };
  }

  async saveProfile(profile: UserProfile): Promise<void> {
    const { db, fs } = await this.ctx();
    await fs.setDoc(fs.doc(db, 'users', profile.uid), clean({ ...profile, updatedAt: Date.now() }), { merge: true });
  }

  async getSettings(uid: string): Promise<UserSettings> {
    const { db, fs } = await this.ctx();
    const snap = await fs.getDoc(fs.doc(db, 'users', uid));
    const stored = snap.exists() ? (snap.data().settings as UserSettings | undefined) : undefined;
    return stored ? { ...defaultSettings(uid), ...stored } : defaultSettings(uid);
  }

  async saveSettings(settings: UserSettings): Promise<void> {
    const { db, fs } = await this.ctx();
    await fs.setDoc(fs.doc(db, 'users', settings.uid), { settings }, { merge: true });
  }

  private async list<T>(uid: string, sub: string): Promise<T[]> {
    const { db, fs } = await this.ctx();
    const snap = await fs.getDocs(fs.collection(db, 'users', uid, sub));
    return snap.docs.map((d) => ({ ...(d.data() as object), id: d.id }) as T);
  }

  private async replace(uid: string, sub: string, id: string, data: Record<string, unknown>): Promise<void> {
    const { db, fs } = await this.ctx();
    await fs.setDoc(fs.doc(db, 'users', uid, sub, id), clean(data));
  }

  private async merge(uid: string, sub: string, id: string, patch: Record<string, unknown>): Promise<void> {
    const { db, fs } = await this.ctx();
    await fs.setDoc(fs.doc(db, 'users', uid, sub, id), clean(patch), { merge: true });
  }

  private async remove(uid: string, sub: string, id: string): Promise<void> {
    const { db, fs } = await this.ctx();
    await fs.deleteDoc(fs.doc(db, 'users', uid, sub, id));
  }

  async listJournal(uid: string): Promise<JournalTrade[]> {
    const rows = await this.list<JournalTrade>(uid, 'journal_trades');
    return rows.sort((a, b) => b.openedAt - a.openedAt);
  }

  addJournalTrade(uid: string, trade: JournalTrade) {
    return this.replace(uid, 'journal_trades', trade.id, trade as unknown as Record<string, unknown>);
  }

  updateJournalTrade(uid: string, id: string, patch: Partial<JournalTrade>) {
    return this.merge(uid, 'journal_trades', id, { ...patch, updatedAt: Date.now() });
  }

  deleteJournalTrade(uid: string, id: string) {
    return this.remove(uid, 'journal_trades', id);
  }

  async listAlerts(uid: string): Promise<TradingAlert[]> {
    const rows = await this.list<TradingAlert>(uid, 'alerts');
    return rows.sort((a, b) => b.createdAt - a.createdAt);
  }

  addAlert(uid: string, alert: TradingAlert) {
    return this.replace(uid, 'alerts', alert.id, alert as unknown as Record<string, unknown>);
  }

  updateAlert(uid: string, id: string, patch: Partial<TradingAlert>) {
    return this.merge(uid, 'alerts', id, patch as Record<string, unknown>);
  }

  deleteAlert(uid: string, id: string) {
    return this.remove(uid, 'alerts', id);
  }

  async listNotifications(uid: string): Promise<AppNotification[]> {
    const rows = await this.list<AppNotification>(uid, 'notifications');
    return rows.sort((a, b) => b.createdAt - a.createdAt);
  }

  updateNotification(uid: string, id: string, patch: Partial<AppNotification>) {
    return this.merge(uid, 'notifications', id, patch as Record<string, unknown>);
  }
}
