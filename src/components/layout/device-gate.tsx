'use client';

import type { ReactNode } from 'react';
import { useDeviceGuard } from '@/hooks/use-device-guard';
import { UnsupportedDeviceScreen } from './unsupported-device-screen';

/**
 * Blocks the application on unsupported (desktop/laptop) devices.
 *
 * Content is always server-rendered so search engines index the real page: the
 * guard starts in the "supported" state (identical on the server and the first
 * client render) and only switches to the restriction screen once the client
 * has measured a desktop-class environment. Crawlers and automated audits are
 * exempted inside `useDeviceGuard`.
 */
export function DeviceGate({ children }: { children: ReactNode }) {
  const device = useDeviceGuard();

  if (!device.supported) {
    return <UnsupportedDeviceScreen reason={device.reason} />;
  }

  return <>{children}</>;
}
