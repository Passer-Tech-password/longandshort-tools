'use client';

import Link from 'next/link';
import { Bell, BellRing, CheckCheck, CreditCard, Crown, Megaphone, ShieldAlert, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { EmptyState, LoadingState } from '@/components/ui/states';
import { useNotifications } from '@/hooks/use-user-data';
import { formatRelativeTime } from '@/engines/format';
import { cn } from '@/lib/utils';
import type { NotificationCategory } from '@/types/user';

const CATEGORY_ICON: Record<NotificationCategory, typeof Bell> = {
  price: BellRing,
  ai: Sparkles,
  subscription: Crown,
  payment: CreditCard,
  security: ShieldAlert,
  announcement: Megaphone,
};

export function NotificationsView() {
  const { notifications, loading, error, refresh, markRead, mode } = useNotifications();

  const unread = notifications.filter((n) => !n.read);
  const sorted = [...notifications].sort((a, b) => b.createdAt - a.createdAt);

  const markAll = async () => {
    for (const n of unread) {
      await markRead(n.id, true);
    }
  };

  if (loading && notifications.length === 0) {
    return (
      <Card className="p-4">
        <LoadingState lines={5} />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {mode === 'demo' ? (
        <Alert tone="info" title="Demo mode">
          Notifications are stored only in this browser. With a backend configured, they are delivered through Cloud
          Functions and Firebase Cloud Messaging.
        </Alert>
      ) : null}

      {error ? (
        <Alert
          tone="danger"
          title="Could not load notifications"
          action={
            <Button variant="ghost" size="sm" onClick={() => void refresh()}>
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      ) : null}

      {notifications.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="Price alerts, AI analysis results and account updates will appear here."
          action={
            <Button variant="ghost" size="sm" onClick={() => void refresh()}>
              Refresh
            </Button>
          }
        />
      ) : (
        <>
          <div className="flex items-center justify-between">
            <span className="text-xs text-content-secondary">
              {unread.length > 0 ? `${unread.length} unread` : 'All caught up'}
            </span>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<CheckCheck className="h-3.5 w-3.5" />}
              disabled={unread.length === 0}
              onClick={() => void markAll()}
            >
              Mark all read
            </Button>
          </div>

          <div className="space-y-2">
            {sorted.map((n) => {
              const Icon = CATEGORY_ICON[n.category] ?? Bell;
              const body = (
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border',
                      n.read ? 'border-line-soft bg-base-soft text-content-muted' : 'border-long/30 bg-long/10 text-long'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className={cn('truncate text-sm', n.read ? 'text-content-secondary' : 'font-medium text-content')}>
                        {n.title}
                      </p>
                      {!n.read ? <Badge tone="long">New</Badge> : null}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-2xs text-content-secondary">{n.body}</p>
                    <p className="mt-0.5 text-2xs text-content-muted">{formatRelativeTime(n.createdAt)}</p>
                  </div>
                </div>
              );

              return (
                <Card key={n.id} className={cn('p-3', !n.read && 'border-long/20')}>
                  {n.link ? (
                    <Link href={n.link} onClick={() => void markRead(n.id)} className="focus-ring block rounded-lg">
                      {body}
                    </Link>
                  ) : (
                    <button type="button" onClick={() => void markRead(n.id)} className="focus-ring block w-full rounded-lg text-left">
                      {body}
                    </button>
                  )}
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
