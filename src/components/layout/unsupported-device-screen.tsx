import { MonitorSmartphone, ShieldAlert, Smartphone, Tablet } from 'lucide-react';
import { APP_NAME } from '@/constants/app';

/**
 * Unsupported-device experience (spec section 2, rule 9-10).
 *
 * Shown to desktop/laptop users. There is intentionally NO control that grants
 * access to the application from this screen.
 */
export function UnsupportedDeviceScreen({ reason }: { reason?: string }) {
  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-base px-6 py-10 text-center">
      <div className="w-full max-w-md">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-line bg-base-card">
          <MonitorSmartphone className="h-7 w-7 text-content-secondary" />
        </div>

        <h1 className="mt-6 text-xl font-semibold tracking-tight">{APP_NAME}</h1>
        <p className="mt-2 text-sm font-medium text-content-secondary">Smartphones &amp; tablets only</p>

        <p className="mt-4 text-sm leading-relaxed text-content-secondary">
          {APP_NAME} is designed exclusively for mobile phones and tablets. It is not available on desktop or laptop
          computers.
          {reason ? ` ${reason}` : ''}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 text-left">
          <div className="rounded-xl border border-long/30 bg-long/5 p-3">
            <Smartphone className="h-5 w-5 text-long" />
            <p className="mt-2 text-xs font-medium">Supported</p>
            <p className="mt-0.5 text-2xs text-content-secondary">Android &amp; iPhone smartphones</p>
          </div>
          <div className="rounded-xl border border-long/30 bg-long/5 p-3">
            <Tablet className="h-5 w-5 text-long" />
            <p className="mt-2 text-xs font-medium">Supported</p>
            <p className="mt-0.5 text-2xs text-content-secondary">Android tablets &amp; iPads</p>
          </div>
          <div className="col-span-2 rounded-xl border border-short/30 bg-short/5 p-3">
            <ShieldAlert className="h-5 w-5 text-short" />
            <p className="mt-2 text-xs font-medium">Not supported</p>
            <p className="mt-0.5 text-2xs text-content-secondary">
              Desktop computers and laptops ({reason ?? 'unsupported screen size or environment'})
            </p>
          </div>
        </div>

        <p className="mt-6 text-2xs leading-relaxed text-content-muted">
          Please open {APP_NAME} on your phone or tablet. In a desktop browser you can enable device emulation
          (developer tools → device toolbar) to preview the mobile experience for development purposes.
        </p>
      </div>
    </main>
  );
}
