'use client';

import { useEffect } from 'react';

/**
 * Registers the PWA service worker.
 *
 * Registration is best-effort and silent: if the browser does not support
 * service workers, or the app is running in development, nothing happens. The
 * worker only caches static assets — live data always comes from the network.
 */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    if (process.env.NODE_ENV !== 'production') return;

    const register = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        /* Registration failure must never break the app. */
      });
    };

    if (document.readyState === 'complete') {
      register();
    } else {
      window.addEventListener('load', register);
      return () => window.removeEventListener('load', register);
    }
  }, []);

  return null;
}
