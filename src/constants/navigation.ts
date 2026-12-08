import type { LucideIcon } from 'lucide-react';
import {
  Home,
  Wrench,
  CandlestickChart,
  NotebookPen,
  UserRound,
} from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Route prefix used to determine the active state. */
  match: string;
}

/** Mobile bottom navigation — five main sections (spec section 26). */
export const BOTTOM_NAV: NavItem[] = [
  { href: '/dashboard', label: 'Home', icon: Home, match: '/dashboard' },
  { href: '/calculators', label: 'Tools', icon: Wrench, match: '/calculators' },
  { href: '/markets', label: 'Markets', icon: CandlestickChart, match: '/markets' },
  { href: '/journal', label: 'Journal', icon: NotebookPen, match: '/journal' },
  { href: '/profile', label: 'Profile', icon: UserRound, match: '/profile' },
];

export interface ToolLink {
  href: string;
  label: string;
  description: string;
}

export const TOOL_LINKS: ToolLink[] = [
  {
    href: '/calculators/long',
    label: 'LONG Calculator',
    description: 'Plan long positions with full risk, margin and fee breakdown.',
  },
  {
    href: '/calculators/short',
    label: 'SHORT Calculator',
    description: 'Plan short positions with full risk, margin and fee breakdown.',
  },
  {
    href: '/calculators/position-sizing',
    label: 'Position Sizing',
    description: 'Size any position from a fixed risk budget.',
  },
  {
    href: '/calculators/risk-management',
    label: 'Risk Management',
    description: 'Daily, weekly and monthly loss limits and exposure controls.',
  },
  {
    href: '/calculators/leverage',
    label: 'Leverage & Margin',
    description: 'Margin, maintenance margin and estimated liquidation.',
  },
  {
    href: '/calculators/risk-reward',
    label: 'Risk / Reward',
    description: 'Compare entry, stop and multiple take-profit targets.',
  },
];

export const MARKET_SECTIONS: ToolLink[] = [
  { href: '/markets', label: 'Overview', description: 'Live market overview by category.' },
  { href: '/markets/watchlist', label: 'Watchlists', description: 'Your saved favourite markets.' },
  { href: '/markets/chart', label: 'Charts', description: 'Candlesticks with indicator overlays.' },
  { href: '/ai-analysis', label: 'AI Analysis', description: 'Grounded, data-backed analysis.' },
  { href: '/markets/indicators', label: 'Indicators', description: 'RSI, MACD, EMA, ATR and more.' },
  { href: '/alerts', label: 'Price Alerts', description: 'Target and level-based alerts.' },
];
