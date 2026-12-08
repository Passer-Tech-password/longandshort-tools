'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/components/providers/auth-provider';
import { createId, createUserDataBackend, defaultProfile, defaultSettings } from '@/services/user-data';
import type { AppNotification, JournalTrade, TradingAlert, UserProfile, UserSettings } from '@/types/user';

function useBackend() {
  return useMemo(() => createUserDataBackend(), []);
}

export function useJournal() {
  const { user } = useAuth();
  const backend = useBackend();
  const [trades, setTrades] = useState<JournalTrade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setTrades([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setTrades(await backend.listJournal(user.uid));
    } catch {
      setError('Could not load your journal.');
    } finally {
      setLoading(false);
    }
  }, [backend, user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const add = useCallback(
    async (input: Omit<JournalTrade, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      if (!user) return;
      const now = Date.now();
      const trade: JournalTrade = { ...input, id: createId('trd'), userId: user.uid, createdAt: now, updatedAt: now };
      await backend.addJournalTrade(user.uid, trade);
      setTrades((prev) => [trade, ...prev]);
    },
    [backend, user]
  );

  const update = useCallback(
    async (id: string, patch: Partial<JournalTrade>) => {
      if (!user) return;
      await backend.updateJournalTrade(user.uid, id, patch);
      setTrades((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: Date.now() } : t)));
    },
    [backend, user]
  );

  const remove = useCallback(
    async (id: string) => {
      if (!user) return;
      await backend.deleteJournalTrade(user.uid, id);
      setTrades((prev) => prev.filter((t) => t.id !== id));
    },
    [backend, user]
  );

  return { trades, loading, error, refresh, add, update, remove, mode: backend.mode };
}

export function useAlerts() {
  const { user } = useAuth();
  const backend = useBackend();
  const [alerts, setAlerts] = useState<TradingAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setAlerts([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setAlerts(await backend.listAlerts(user.uid));
    } catch {
      setError('Could not load your alerts.');
    } finally {
      setLoading(false);
    }
  }, [backend, user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const add = useCallback(
    async (input: Omit<TradingAlert, 'id' | 'userId' | 'createdAt'>) => {
      if (!user) return;
      const alert: TradingAlert = { ...input, id: createId('alt'), userId: user.uid, createdAt: Date.now() };
      await backend.addAlert(user.uid, alert);
      setAlerts((prev) => [alert, ...prev]);
    },
    [backend, user]
  );

  const update = useCallback(
    async (id: string, patch: Partial<TradingAlert>) => {
      if (!user) return;
      await backend.updateAlert(user.uid, id, patch);
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
    },
    [backend, user]
  );

  const remove = useCallback(
    async (id: string) => {
      if (!user) return;
      await backend.deleteAlert(user.uid, id);
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    },
    [backend, user]
  );

  return { alerts, loading, error, refresh, add, update, remove, mode: backend.mode };
}

export function useProfile() {
  const { user } = useAuth();
  const backend = useBackend();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!user) {
      setProfile(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    backend
      .getProfile(user.uid)
      .then((p) => {
        if (active) setProfile(p ?? defaultProfile(user.uid, user.email, user.displayName, user.photoURL));
      })
      .catch(() => {
        if (active) {
          setProfile(defaultProfile(user.uid, user.email, user.displayName, user.photoURL));
          setError('Could not load your profile.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [backend, user]);

  const save = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!user) return;
      const base = profile ?? defaultProfile(user.uid, user.email, user.displayName, user.photoURL);
      const next = { ...base, ...patch, uid: user.uid, updatedAt: Date.now() };
      await backend.saveProfile(next);
      setProfile(next);
    },
    [backend, profile, user]
  );

  return { profile, loading, error, save, mode: backend.mode };
}

export function useSettings() {
  const { user } = useAuth();
  const backend = useBackend();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!user) {
      setSettings(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    backend
      .getSettings(user.uid)
      .then((s) => {
        if (active) setSettings(s);
      })
      .catch(() => {
        if (active) {
          setSettings(defaultSettings(user.uid));
          setError('Could not load your settings.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [backend, user]);

  const save = useCallback(
    async (next: UserSettings) => {
      await backend.saveSettings(next);
      setSettings(next);
    },
    [backend]
  );

  return { settings, loading, error, save, mode: backend.mode };
}

export function useNotifications() {
  const { user } = useAuth();
  const backend = useBackend();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setNotifications(await backend.listNotifications(user.uid));
    } catch {
      setError('Could not load your notifications.');
    } finally {
      setLoading(false);
    }
  }, [backend, user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const markRead = useCallback(
    async (id: string, read = true) => {
      if (!user) return;
      await backend.updateNotification(user.uid, id, { read });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read } : n)));
    },
    [backend, user]
  );

  return { notifications, loading, error, refresh, markRead, mode: backend.mode };
}
