'use client';

import { useEffect, useState } from 'react';

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

export type DeviceClass = 'small-mobile' | 'standard-mobile' | 'large-mobile' | 'tablet' | 'unsupported';

export interface DeviceState {
  width: number;
  height: number;
  orientation: 'portrait' | 'landscape';
  deviceClass: DeviceClass;
  supported: boolean;
  hasTouch: boolean;
  reason?: string;
}

const INITIAL: DeviceState = {
  width: 0,
  height: 0,
  orientation: 'portrait',
  deviceClass: 'standard-mobile',
  supported: true,
  hasTouch: true,
};

export function classify(width: number): DeviceClass {
  if (width < 375) return 'small-mobile';
  if (width <= 430) return 'standard-mobile';
  if (width <= 767) return 'large-mobile';
  if (width <= 1366) return 'tablet';
  return 'unsupported';
}

/**
 * Device capability detection (spec section 2).
 *
 * The product is restricted to smartphones and tablets. We combine viewport
 * measurement with device capabilities rather than relying on user-agent
 * sniffing alone:
 *  - viewport wider than the supported tablet range → unsupported;
 *  - a device with a fine pointer + hover and no touch points → desktop.
 *
 * This is a product-access restriction, NOT a security boundary.
 */
export function useDeviceGuard(): DeviceState {
  const [state, setState] = useState<DeviceState>(INITIAL);

  useEffect(() => {
    const gateDisabled = process.env.NEXT_PUBLIC_DEVICE_GATE_DISABLED === 'true';

    /**
     * Search-engine crawlers and automated audits (which impersonate desktop
     * environments with no touch input) must still receive the real page so the
     * site remains indexable. This only relaxes a product-access restriction —
     * it is not a security boundary.
     */
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
    const isCrawler =
      /(bot|crawler|spider|crawl|slurp|bingpreview|googlebot|mediapartners|headlesschrome|lighthouse|apis-google|applebot|gptbot|ccbot|perplexity)/i.test(
        ua
      );
    const isAutomation = typeof navigator !== 'undefined' && navigator.webdriver === true;

    const evaluate = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const deviceClass = classify(width);
      const hasTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
      const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      const coarse = window.matchMedia('(pointer: coarse)').matches;

      let supported = true;
      let reason: string | undefined;

      if (!gateDisabled && !isCrawler && !isAutomation) {
        if (width > 1366) {
          supported = false;
          reason = 'Your screen is wider than the supported tablet range.';
        } else if (fineHover && !hasTouch && !coarse) {
          supported = false;
          reason = 'A desktop or laptop environment was detected.';
        }
      }

      setState({
        width,
        height,
        orientation: width >= height ? 'landscape' : 'portrait',
        deviceClass,
        supported,
        hasTouch,
        reason,
      });
    };

    evaluate();
    window.addEventListener('resize', evaluate);
    window.addEventListener('orientationchange', evaluate);
    return () => {
      window.removeEventListener('resize', evaluate);
      window.removeEventListener('orientationchange', evaluate);
    };
  }, []);

  return state;
}
