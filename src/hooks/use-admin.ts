'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/providers/auth-provider';
import type { UserRole } from '@/types/user';

export interface AdminAccess {
  configured: boolean;
  isAdmin: boolean;
  role: UserRole;
}

const DENIED: AdminAccess = { configured: false, isAdmin: false, role: 'user' };

/**
 * Resolves whether the signed-in user may access the admin area. The answer is
 * authoritative on the server (/api/admin/me) — this only drives the UI.
 */
export function useAdmin() {
  const { getIdToken, user } = useAuth();
  const [access, setAccess] = useState<AdminAccess | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/admin/me', {
        headers: token ? { authorization: `Bearer ${token}` } : undefined,
        cache: 'no-store',
      });
      const json = (await res.json()) as { ok: boolean; data?: AdminAccess };
      setAccess(json.ok && json.data ? json.data : DENIED);
    } catch {
      setAccess(DENIED);
    } finally {
      setLoading(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    void refresh();
  }, [refresh, user?.uid]);

  return { access, loading, refresh };
}
