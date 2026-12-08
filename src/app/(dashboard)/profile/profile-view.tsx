'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Bell,
  BellRing,
  Crown,
  KeyRound,
  LogOut,
  MailCheck,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserRound,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, RiskNotice } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Field, Input, Select } from '@/components/ui/field';
import { Switch } from '@/components/ui/switch';
import { Modal, ConfirmDialog } from '@/components/ui/modal';
import { LoadingState } from '@/components/ui/states';
import { useAuth, describeAuthError } from '@/components/providers/auth-provider';
import { useProfile, useSettings } from '@/hooks/use-user-data';
import { useAdmin } from '@/hooks/use-admin';
import type { NotificationPreferences } from '@/types/user';

const CURRENCIES = ['NGN', 'USD', 'EUR', 'GBP', 'ZAR', 'KES', 'GHS', 'INR'];
const TIMEZONES = [
  'UTC',
  'Africa/Lagos',
  'Africa/Nairobi',
  'Africa/Johannesburg',
  'Africa/Cairo',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Shanghai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

const NOTIFICATION_LABELS: { key: keyof NotificationPreferences; label: string; description: string }[] = [
  { key: 'priceAlerts', label: 'Price alerts', description: 'When one of your alert targets is reached.' },
  { key: 'aiAnalysis', label: 'AI analysis', description: 'When a requested analysis is ready.' },
  { key: 'subscription', label: 'Subscription reminders', description: 'Renewal and expiry reminders.' },
  { key: 'payment', label: 'Payment receipts', description: 'Confirmations for successful payments.' },
  { key: 'security', label: 'Security alerts', description: 'Sign-ins and account changes.' },
  { key: 'announcements', label: 'Product announcements', description: 'New features and maintenance notices.' },
];

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your name.'),
  preferredCurrency: z.string().trim().min(3, 'Choose a currency.'),
  preferredTimeZone: z.string().trim().min(1, 'Choose a timezone.'),
});

const riskSchema = z.object({
  maxRiskPerTrade: z.coerce.number().min(0, 'Cannot be negative.').max(100, 'Use a percentage.'),
  maxDailyLossPercent: z.coerce.number().min(0, 'Cannot be negative.').max(100, 'Use a percentage.'),
  maxWeeklyLossPercent: z.coerce.number().min(0, 'Cannot be negative.').max(100, 'Use a percentage.'),
  maxMonthlyLossPercent: z.coerce.number().min(0, 'Cannot be negative.').max(100, 'Use a percentage.'),
  maxOpenExposurePercent: z.coerce.number().min(0, 'Cannot be negative.').max(100, 'Use a percentage.'),
});

const passwordSchema = z
  .object({
    current: z.string().min(1, 'Enter your current password.'),
    next: z
      .string()
      .min(8, 'Use at least 8 characters.')
      .regex(/[A-Za-z]/, 'Include at least one letter.')
      .regex(/[0-9]/, 'Include at least one number.'),
    confirm: z.string().min(1, 'Confirm your new password.'),
  })
  .refine((v) => v.next === v.confirm, { path: ['confirm'], message: 'Passwords do not match.' });

type ProfileValues = z.infer<typeof profileSchema>;
type RiskValues = z.infer<typeof riskSchema>;
type PasswordValues = z.infer<typeof passwordSchema>;

function uniqueOptions(options: string[], current: string): string[] {
  return options.includes(current) ? options : [current, ...options].filter(Boolean);
}

export function ProfileView() {
  const { user, mode, logout, sendVerificationEmail, changePassword, deleteAccount } = useAuth();
  const { profile, loading: profileLoading, error: profileError, save: saveProfile } = useProfile();
  const { settings, loading: settingsLoading, error: settingsError, save: saveSettings } = useSettings();
  const { access } = useAdmin();

  const [notice, setNotice] = useState<{ tone: 'success' | 'info' | 'danger'; text: string } | null>(null);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [verifyingEmail, setVerifyingEmail] = useState(false);

  const profileForm = useForm<ProfileValues>({ resolver: zodResolver(profileSchema) });
  const riskForm = useForm<RiskValues>({ resolver: zodResolver(riskSchema) });
  const passwordForm = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema) });

  useEffect(() => {
    if (!profile) return;
    profileForm.reset({
      fullName: profile.fullName,
      preferredCurrency: profile.preferredCurrency,
      preferredTimeZone: profile.preferredTimeZone,
    });
  }, [profile, profileForm]);

  useEffect(() => {
    if (!settings) return;
    riskForm.reset({
      maxRiskPerTrade: settings.maxRiskPerTrade,
      maxDailyLossPercent: settings.maxDailyLossPercent,
      maxWeeklyLossPercent: settings.maxWeeklyLossPercent,
      maxMonthlyLossPercent: settings.maxMonthlyLossPercent,
      maxOpenExposurePercent: settings.maxOpenExposurePercent,
    });
  }, [settings, riskForm]);

  const initials = useMemo(
    () =>
      (profile?.fullName ?? user?.displayName ?? user?.email ?? '?')
        .split(' ')
        .map((p) => p.charAt(0))
        .join('')
        .slice(0, 2)
        .toUpperCase(),
    [profile, user]
  );

  const onSaveProfile = async (values: ProfileValues) => {
    setNotice(null);
    try {
      await saveProfile({
        fullName: values.fullName,
        preferredCurrency: values.preferredCurrency,
        preferredTimeZone: values.preferredTimeZone,
        email: user?.email ?? '',
        emailVerified: user?.emailVerified ?? false,
      });
      setNotice({ tone: 'success', text: 'Profile updated.' });
    } catch {
      setNotice({ tone: 'danger', text: 'Could not save your profile. Please try again.' });
    }
  };

  const onSaveRisk = async (values: RiskValues) => {
    setNotice(null);
    if (!settings) return;
    try {
      await saveSettings({ ...settings, ...values });
      setNotice({ tone: 'success', text: 'Risk preferences saved.' });
    } catch {
      setNotice({ tone: 'danger', text: 'Could not save your preferences. Please try again.' });
    }
  };

  const onToggleNotification = async (key: keyof NotificationPreferences, value: boolean) => {
    if (!settings) return;
    setNotice(null);
    try {
      await saveSettings({ ...settings, notifications: { ...settings.notifications, [key]: value } });
    } catch {
      setNotice({ tone: 'danger', text: 'Could not update your notification settings.' });
    }
  };

  const onVerifyEmail = async () => {
    setNotice(null);
    setVerifyingEmail(true);
    try {
      await sendVerificationEmail();
      setNotice({ tone: 'success', text: 'Verification email sent. Check your inbox.' });
    } catch (err) {
      setNotice({ tone: 'danger', text: describeAuthError(err) });
    } finally {
      setVerifyingEmail(false);
    }
  };

  const onChangePassword = async (values: PasswordValues) => {
    setPasswordError(null);
    try {
      await changePassword(values.current, values.next);
      passwordForm.reset();
      setPasswordOpen(false);
      setNotice({ tone: 'success', text: 'Password updated.' });
    } catch (err) {
      setPasswordError(describeAuthError(err));
    }
  };

  const onDeleteAccount = async () => {
    setDeleting(true);
    setNotice(null);
    try {
      await deleteAccount();
    } catch (err) {
      setNotice({ tone: 'danger', text: describeAuthError(err) });
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  if (profileLoading || settingsLoading) {
    return (
      <Card className="p-4">
        <LoadingState lines={5} />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {notice ? <Alert tone={notice.tone}>{notice.text}</Alert> : null}

      {profileError || settingsError ? (
        <Alert tone="danger" title="Some account data could not be loaded">
          {profileError ?? settingsError} You can keep using the app; if a change does not persist, try saving again.
        </Alert>
      ) : null}

      <Card>

        <CardContent className="flex items-center gap-3 pt-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-line bg-base-raised text-lg font-semibold text-content">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{profile?.fullName ?? user?.displayName ?? 'Trader'}</p>
            <p className="truncate text-2xs text-content-muted">{user?.email ?? 'No email'}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {user?.emailVerified ? (
                <Badge tone="long">Email verified</Badge>
              ) : (
                <Badge tone="warning">Email not verified</Badge>
              )}
              {access?.isAdmin ? <Badge tone="premium">{access.role.replace('_', ' ')}</Badge> : null}
            </div>
          </div>
        </CardContent>

        <div className="flex flex-wrap gap-2 p-4 pt-0">
          {!user?.emailVerified ? (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<MailCheck className="h-3.5 w-3.5" />}
              loading={verifyingEmail}
              onClick={() => void onVerifyEmail()}
            >
              Verify email
            </Button>
          ) : null}
          <Button variant="outline" size="sm" leftIcon={<KeyRound className="h-3.5 w-3.5" />} onClick={() => setPasswordOpen(true)}>
            Change password
          </Button>
          <Button variant="ghost" size="sm" leftIcon={<LogOut className="h-3.5 w-3.5" />} onClick={() => void logout()}>
            Log out
          </Button>
        </div>
      </Card>

      {mode === 'demo' ? (
        <Alert tone="info" title="Demo mode">
          Account changes are stored locally in this browser because Firebase is not configured.
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <UserRound className="h-4 w-4 text-long" />
            <CardTitle>Profile &amp; preferences</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="space-y-4" noValidate>
            <Field label="Full name" required error={profileForm.formState.errors.fullName?.message}>
              <Input invalid={Boolean(profileForm.formState.errors.fullName)} {...profileForm.register('fullName')} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Preferred currency" error={profileForm.formState.errors.preferredCurrency?.message}>
                <Select {...profileForm.register('preferredCurrency')}>
                  {uniqueOptions(CURRENCIES, profileForm.watch('preferredCurrency') ?? 'USD').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Timezone" error={profileForm.formState.errors.preferredTimeZone?.message}>
                <Select {...profileForm.register('preferredTimeZone')}>
                  {uniqueOptions(TIMEZONES, profileForm.watch('preferredTimeZone') ?? 'UTC').map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Button type="submit" fullWidth loading={profileForm.formState.isSubmitting}>
              Save profile
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-long" />
            <CardTitle>Risk limits</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="mb-3 text-2xs text-content-secondary">
            These limits power warnings across the calculators. They are guidance only and never block a trade.
          </p>
          <form onSubmit={riskForm.handleSubmit(onSaveRisk)} className="space-y-4" noValidate>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Max risk per trade" error={riskForm.formState.errors.maxRiskPerTrade?.message}>
                <Input type="number" inputMode="decimal" suffix="%" {...riskForm.register('maxRiskPerTrade')} />
              </Field>
              <Field label="Max daily loss" error={riskForm.formState.errors.maxDailyLossPercent?.message}>
                <Input type="number" inputMode="decimal" suffix="%" {...riskForm.register('maxDailyLossPercent')} />
              </Field>
              <Field label="Max weekly loss" error={riskForm.formState.errors.maxWeeklyLossPercent?.message}>
                <Input type="number" inputMode="decimal" suffix="%" {...riskForm.register('maxWeeklyLossPercent')} />
              </Field>
              <Field label="Max monthly loss" error={riskForm.formState.errors.maxMonthlyLossPercent?.message}>
                <Input type="number" inputMode="decimal" suffix="%" {...riskForm.register('maxMonthlyLossPercent')} />
              </Field>
            </div>
            <Field label="Max open exposure" error={riskForm.formState.errors.maxOpenExposurePercent?.message}>
              <Input type="number" inputMode="decimal" suffix="%" {...riskForm.register('maxOpenExposurePercent')} />
            </Field>
            <Button type="submit" fullWidth loading={riskForm.formState.isSubmitting}>
              Save risk limits
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-long" />
            <CardTitle>Notifications</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-1">
          {NOTIFICATION_LABELS.map((item) => (
            <Switch
              key={item.key}
              id={`notif-${item.key}`}
              label={item.label}
              description={item.description}
              checked={settings?.notifications[item.key] ?? false}
              disabled={!settings}
              onChange={(v) => void onToggleNotification(item.key, v)}
            />
          ))}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Link href="/subscription" className="block">
          <Card className="h-full p-4 transition-colors hover:bg-base-raised">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-premium" />
                <span className="text-sm font-semibold">Subscription</span>
              </div>
              <Badge tone="premium">Manage</Badge>
            </div>
            <p className="mt-1 text-2xs text-content-secondary">View your plan, billing status and upgrade options.</p>
          </Card>
        </Link>

        <Link href="/alerts" className="block">
          <Card className="h-full p-4 transition-colors hover:bg-base-raised">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-long" />
                <span className="text-sm font-semibold">Price alerts</span>
              </div>
            </div>
            <p className="mt-1 text-2xs text-content-secondary">Manage the price levels you are monitoring.</p>
          </Card>
        </Link>

        <Link href="/notifications" className="block">
          <Card className="h-full p-4 transition-colors hover:bg-base-raised">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 text-long" />
              <span className="text-sm font-semibold">Notifications</span>
            </div>
            <p className="mt-1 text-2xs text-content-secondary">Alerts, analysis results and account updates.</p>
          </Card>
        </Link>
      </div>

      {access?.isAdmin ? (
        <Link href="/admin" className="block">
          <Card className="p-4 transition-colors hover:bg-base-raised">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-premium" />
              <span className="text-sm font-semibold">Administration</span>
            </div>
            <p className="mt-1 text-2xs text-content-secondary">
              Integration status, plan catalogue, users and roles.
            </p>
          </Card>
        </Link>
      ) : null}

      <Card className="border-short/30">
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-short" />
            <CardTitle>Danger zone</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between gap-3">
            <p className="text-2xs text-content-secondary">Permanently delete your account and all associated data.</p>
            <Button variant="danger" size="sm" leftIcon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setDeleteOpen(true)}>
              Delete
            </Button>
          </div>
        </CardContent>
      </Card>

      <RiskNotice>
        Risk limits are personal guidance stored on your account. They do not guarantee protection against losses and
        are not financial advice.
      </RiskNotice>

      <Modal
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        title="Change password"
        description="Choose a strong password you do not use elsewhere."
      >
        <form onSubmit={passwordForm.handleSubmit(onChangePassword)} className="space-y-4" noValidate>
          {passwordError ? <Alert tone="danger">{passwordError}</Alert> : null}
          <Field label="Current password" required error={passwordForm.formState.errors.current?.message}>
            <Input type="password" autoComplete="current-password" {...passwordForm.register('current')} />
          </Field>
          <Field
            label="New password"
            required
            hint="At least 8 characters, with a letter and a number."
            error={passwordForm.formState.errors.next?.message}
          >
            <Input type="password" autoComplete="new-password" {...passwordForm.register('next')} />
          </Field>
          <Field label="Confirm new password" required error={passwordForm.formState.errors.confirm?.message}>
            <Input type="password" autoComplete="new-password" {...passwordForm.register('confirm')} />
          </Field>
          <Button type="submit" fullWidth loading={passwordForm.formState.isSubmitting}>
            Update password
          </Button>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void onDeleteAccount()}
        title="Delete your account?"
        description="This removes your profile, journal, alerts and notification settings. This cannot be undone."
        confirmLabel="Delete account"
        destructive
        loading={deleting}
      />
    </div>
  );
}
