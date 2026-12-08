'use client';

import type { ReactNode } from 'react';
import { AuthProvider } from './auth-provider';

/** Global client providers. Kept minimal — all registries are lazily created. */
export function Providers({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
