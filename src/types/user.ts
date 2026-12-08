import type { TradeDirection } from './trading';

/** Role used for server-side authorisation of administrative features. */
export type UserRole = 'user' | 'support' | 'admin' | 'super_admin';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  emailVerified: boolean;
  photoURL?: string;
  preferredCurrency: string;
  preferredTimeZone: string;
  role?: UserRole;
  createdAt: number;
  updatedAt: number;
}

export interface UserSettings {
  uid: string;
  /** Personal risk limit per trade (%). */
  maxRiskPerTrade: number;
  maxDailyLossPercent: number;
  maxWeeklyLossPercent: number;
  maxMonthlyLossPercent: number;
  maxOpenExposurePercent: number;
  notifications: NotificationPreferences;
}

export interface NotificationPreferences {
  priceAlerts: boolean;
  aiAnalysis: boolean;
  subscription: boolean;
  payment: boolean;
  security: boolean;
  announcements: boolean;
}

export type JournalTradeStatus = 'open' | 'closed';

export interface JournalTrade {
  id: string;
  userId: string;
  symbol: string;
  category: string;
  direction: TradeDirection;
  status: JournalTradeStatus;

  entryPrice: number;
  exitPrice?: number;
  stopPrice?: number;
  takeProfitPrice?: number;
  quantity: number;
  leverage: number;
  fees: number;

  /** Realized P&L for closed trades, in account currency. */
  realizedPnl?: number;
  riskReward?: number;

  openedAt: number;
  closedAt?: number;
  notes?: string;
  tags?: string[];
  screenshotUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export interface TradingAlert {
  id: string;
  userId: string;
  symbol: string;
  type: 'price-above' | 'price-below' | 'support' | 'resistance';
  targetPrice: number;
  active: boolean;
  triggeredAt?: number;
  note?: string;
  createdAt: number;
}

export type NotificationCategory =
  | 'price'
  | 'ai'
  | 'subscription'
  | 'payment'
  | 'security'
  | 'announcement';

export interface AppNotification {
  id: string;
  userId: string;
  category: NotificationCategory;
  title: string;
  body: string;
  read: boolean;
  createdAt: number;
  link?: string;
}
