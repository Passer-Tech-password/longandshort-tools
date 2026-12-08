'use client';

import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CreditCard, Layers, Pencil, RefreshCw, Server, ShieldCheck, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Field, Input, Select } from '@/components/ui/field';
import { Modal } from '@/components/ui/modal';
import { ErrorState, LoadingState } from '@/components/ui/states';
import { useAuth } from '@/components/providers/auth-provider';
import { useAdmin } from '@/hooks/use-admin';
import { formatPlanPrice, periodLabel } from '@/constants/plans';
import type { SubscriptionPlan } from '@/types/subscription';
import type { UserRole } from '@/types/user';

interface IntegrationStatus {
  key: string;
  label: string;
  configured: boolean;
}

interface ProviderLine {
  id: string;
  label: string;
  configured: boolean;
  reason?: string;
}

interface Overview {
  role: UserRole;
  integrations: IntegrationStatus[];
  plans: SubscriptionPlan[];
  paymentProviders: ProviderLine[];
  marketProviders: ProviderLine[];
}

interface AdminUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  disabled: boolean;
  role: UserRole;
}

const ROLES: UserRole[] = ['user', 'support', 'admin', 'super_admin'];

const planSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1, 'Enter a name.').max(120),
  amount: z.coerce.number().min(0, 'Cannot be negative.'),
  durationDays: z.coerce.number().int().positive('Must be a positive number of days.'),
  active: z.boolean(),
  features: z.string().max(2000),
});
type PlanValues = z.infer<typeof planSchema>;

export function AdminView() {
  const { getIdToken } = useAuth();
  const { access, loading: accessLoading } = useAdmin();

  const [overview, setOverview] = useState<Overview | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [editing, setEditing] = useState<SubscriptionPlan | null>(null);
  const [saving, setSaving] = useState(false);

  const planForm = useForm<PlanValues>({ resolver: zodResolver(planSchema) });

  const authFetch = useCallback(
    async (path: string, init?: RequestInit) => {
      const token = await getIdToken();
      return fetch(path, {
        ...init,
        headers: {
          ...(init?.body ? { 'content-type': 'application/json' } : {}),
          ...(token ? { authorization: `Bearer ${token}` } : {}),
          ...init?.headers,
        },
        cache: 'no-store',
      });
    },
    [getIdToken]
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [overviewRes, usersRes] = await Promise.all([authFetch('/api/admin/overview'), authFetch('/api/admin/users')]);
      const overviewJson = (await overviewRes.json()) as { ok: boolean; data?: Overview; error?: string };
      if (!overviewJson.ok || !overviewJson.data) {
        setError(overviewJson.error ?? 'Could not load the admin overview.');
        return;
      }
      setOverview(overviewJson.data);
      const usersJson = (await usersRes.json()) as { ok: boolean; data?: { users: AdminUser[] }; error?: string };
      setUsers(usersJson.ok && usersJson.data ? usersJson.data.users : []);
    } catch {
      setError('Network error while loading the admin console.');
    } finally {
      setLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    if (access?.isAdmin) void load();
    else setLoading(false);
  }, [access?.isAdmin, load]);

  const openPlan = (plan: SubscriptionPlan) => {
    setEditing(plan);
    planForm.reset({
      id: plan.id,
      name: plan.name,
      amount: plan.amountMinor / 100,
      durationDays: plan.durationDays,
      active: plan.active,
      features: plan.features.join(', '),
    });
  };

  const onSavePlan = async (values: PlanValues) => {
    if (!editing) return;
    setSaving(true);
    setNotice(null);
    try {
      const res = await authFetch('/api/admin/plans', {
        method: 'POST',
        body: JSON.stringify({
          id: values.id,
          name: values.name,
          amountMinor: Math.round(values.amount * 100),
          currency: editing.currency,
          durationDays: values.durationDays,
          active: values.active,
          order: editing.order,
          period: editing.period,
          features: values.features
            .split(',')
            .map((f) => f.trim())
            .filter(Boolean),
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) {
        setNotice({ tone: 'danger', text: json.error ?? 'Could not save the plan.' });
        return;
      }
      setNotice({ tone: 'success', text: 'Plan saved.' });
      setEditing(null);
      await load();
    } catch {
      setNotice({ tone: 'danger', text: 'Network error while saving the plan.' });
    } finally {
      setSaving(false);
    }
  };

  const onRoleChange = async (uid: string, role: UserRole) => {
    setNotice(null);
    try {
      const res = await authFetch('/api/admin/roles', { method: 'POST', body: JSON.stringify({ uid, role }) });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!json.ok) {
        setNotice({ tone: 'danger', text: json.error ?? 'Could not update the role.' });
        return;
      }
      setUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, role } : u)));
      setNotice({ tone: 'success', text: 'Role updated.' });
    } catch {
      setNotice({ tone: 'danger', text: 'Network error while updating the role.' });
    }
  };

  const roleOptions = ROLES;

  if (accessLoading) {
    return (
      <Card className="p-4">
        <LoadingState lines={4} />
      </Card>
    );
  }

  if (!access?.configured) {
    return (
      <Alert tone="warning" title="Administration is not available on this deployment">
        The admin backend requires a Firebase service account. Set{' '}
        <code className="font-mono">FIREBASE_SERVICE_ACCOUNT_JSON</code> and add your UID to{' '}
        <code className="font-mono">ADMIN_BOOTSTRAP_UIDS</code> to enable the console.
      </Alert>
    );
  }

  if (!access.isAdmin) {
    return <ErrorState title="Administrator access required" description="Your account does not have permission to view this area." />;
  }

  if (loading && !overview) {
    return (
      <Card className="p-4">
        <LoadingState lines={5} />
      </Card>
    );
  }

  if (error && !overview) {
    return <ErrorState title="Admin console unavailable" description={error} onRetry={() => void load()} />;
  }

  return (
    <div className="space-y-4">
      {notice ? <Alert tone={notice.tone}>{notice.text}</Alert> : null}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-premium" />
          <span className="text-sm font-semibold capitalize">{access.role.replace('_', ' ')}</span>
        </div>
        <Button variant="ghost" size="sm" leftIcon={<RefreshCw className="h-3.5 w-3.5" />} onClick={() => void load()} loading={loading}>
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-long" />
            <CardTitle>Server integrations</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-1.5">
          {overview?.integrations.map((i) => (
            <div key={i.key} className="flex items-center justify-between gap-3 py-0.5">
              <span className="text-xs text-content-secondary">{i.label}</span>
              <Badge tone={i.configured ? 'long' : 'muted'}>{i.configured ? 'Configured' : 'Not set'}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-long" />
            <CardTitle>Payment providers</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {overview?.paymentProviders.map((p) => (
            <div key={p.id} className="rounded-xl border border-line-soft p-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium">{p.label}</span>
                <Badge tone={p.configured ? 'long' : 'muted'}>{p.configured ? 'Ready' : 'Unavailable'}</Badge>
              </div>
              {p.reason ? <p className="mt-1 text-2xs text-content-muted">{p.reason}</p> : null}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-long" />
            <CardTitle>Market data providers</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {overview?.marketProviders.map((p) => (
            <div key={p.id} className="rounded-xl border border-line-soft p-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium">{p.label}</span>
                <Badge tone={p.configured ? 'long' : 'muted'}>{p.configured ? 'Ready' : 'Unavailable'}</Badge>
              </div>
              {p.reason ? <p className="mt-1 text-2xs text-content-muted">{p.reason}</p> : null}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-long" />
            <CardTitle>Plan catalogue</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {overview?.plans.map((plan) => (
            <div key={plan.id} className="flex items-center justify-between gap-3 rounded-xl border border-line-soft p-2.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-xs font-medium">{plan.name}</span>
                  {!plan.active ? <Badge tone="muted">Inactive</Badge> : null}
                </div>
                <p className="text-2xs text-content-muted">
                  {periodLabel(plan.period)} · {plan.durationDays} days · {formatPlanPrice(plan)}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Edit ${plan.name}`}
                onClick={() => openPlan(plan)}
                className="focus-ring rounded-lg p-1.5 text-content-muted hover:text-content"
              >
                <Pencil className="h-4 w-4" />
              </button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-long" />
            <CardTitle>Users &amp; roles</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {users.length === 0 ? (
            <p className="text-2xs text-content-muted">No users found.</p>
          ) : (
            users.map((u) => (
              <div key={u.uid} className="flex items-center justify-between gap-3 rounded-xl border border-line-soft p-2.5">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium">{u.displayName ?? u.email ?? u.uid}</p>
                  <p className="truncate text-2xs text-content-muted">{u.email ?? u.uid}</p>
                </div>
                <Select
                  className="w-36 shrink-0"
                  value={u.role}
                  onChange={(e) => void onRoleChange(u.uid, e.target.value as UserRole)}
                >
                  {roleOptions.map((r) => (
                    <option key={r} value={r} disabled={r === 'super_admin' && access.role !== 'super_admin'}>
                      {r.replace('_', ' ')}
                    </option>
                  ))}
                </Select>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit plan"
        description={editing ? editing.id : undefined}
      >
        <form onSubmit={planForm.handleSubmit(onSavePlan)} className="space-y-4" noValidate>
          <Field label="Name" required error={planForm.formState.errors.name?.message}>
            <Input invalid={Boolean(planForm.formState.errors.name)} {...planForm.register('name')} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Price" hint={editing ? editing.currency : undefined} error={planForm.formState.errors.amount?.message}>
              <Input type="number" inputMode="decimal" {...planForm.register('amount')} />
            </Field>
            <Field label="Duration (days)" required error={planForm.formState.errors.durationDays?.message}>
              <Input type="number" inputMode="numeric" invalid={Boolean(planForm.formState.errors.durationDays)} {...planForm.register('durationDays')} />
            </Field>
          </div>
          <Field label="Features" hint="Comma separated">
            <Input {...planForm.register('features')} />
          </Field>
          <div className="flex items-center justify-between rounded-xl border border-line-soft p-3">
            <span className="text-sm text-content">Plan is purchasable</span>
            <input type="checkbox" className="h-4 w-4 accent-[color:var(--color-long)]" {...planForm.register('active')} />
          </div>
          <Button type="submit" fullWidth loading={saving}>
            Save plan
          </Button>
        </form>
      </Modal>
    </div>
  );
}
