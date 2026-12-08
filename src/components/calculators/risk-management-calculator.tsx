'use client';

import { useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/field';
import { Badge } from '@/components/ui/badge';
import { Alert, RiskNotice } from '@/components/ui/alert';
import { assessRisk, DEFAULT_RISK_LIMITS } from '@/engines/risk-management';
import { formatCurrency, formatPercent } from '@/engines/format';
import { cn } from '@/lib/utils';

export function RiskManagementCalculator() {
  const [balance, setBalance] = useState('1000');
  const [riskPerTrade, setRiskPerTrade] = useState('1');
  const [maxDaily, setMaxDaily] = useState('3');
  const [maxWeekly, setMaxWeekly] = useState('6');
  const [maxMonthly, setMaxMonthly] = useState('10');
  const [maxExposure, setMaxExposure] = useState('300');
  const [maxConsecutive, setMaxConsecutive] = useState('3');

  const [dailyPnl, setDailyPnl] = useState('0');
  const [weeklyPnl, setWeeklyPnl] = useState('0');
  const [monthlyPnl, setMonthlyPnl] = useState('0');
  const [openExposure, setOpenExposure] = useState('0');
  const [consecutiveLosses, setConsecutiveLosses] = useState('0');

  const assessment = useMemo(
    () =>
      assessRisk(
        {
          accountBalance: Number(balance) || 0,
          riskPerTrade: Number(riskPerTrade) || 0,
          maxDailyLossPercent: Number(maxDaily) || 0,
          maxWeeklyLossPercent: Number(maxWeekly) || 0,
          maxMonthlyLossPercent: Number(maxMonthly) || 0,
          maxOpenExposurePercent: Number(maxExposure) || 0,
          maxConsecutiveLosses: Number(maxConsecutive) || 0,
        },
        {
          dailyPnl: Number(dailyPnl) || 0,
          weeklyPnl: Number(weeklyPnl) || 0,
          monthlyPnl: Number(monthlyPnl) || 0,
          openExposure: Number(openExposure) || 0,
          consecutiveLosses: Number(consecutiveLosses) || 0,
        }
      ),
    [balance, riskPerTrade, maxDaily, maxWeekly, maxMonthly, maxExposure, maxConsecutive, dailyPnl, weeklyPnl, monthlyPnl, openExposure, consecutiveLosses]
  );

  const tone = assessment.overallStatus;

  return (
    <div className="space-y-4">
      <Alert
        tone={tone === 'breached' ? 'danger' : tone === 'warning' ? 'warning' : 'success'}
        title={tone === 'breached' ? 'Limit breached' : tone === 'warning' ? 'Approaching limits' : 'Within limits'}
      >
        {tone === 'ok'
          ? 'Your current exposure and losses are within the limits you set.'
          : `${assessment.warnings.length} item(s) need attention. These safeguards are informational, not guarantees.`}
      </Alert>

      <Card className="p-4 space-y-3">
        <h2 className="text-sm font-semibold">Your limits</h2>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Account balance">
            <Input type="number" inputMode="decimal" step="any" value={balance} onChange={(e) => setBalance(e.target.value)} />
          </Field>
          <Field label="Risk per trade">
            <Input type="number" inputMode="decimal" step="any" value={riskPerTrade} onChange={(e) => setRiskPerTrade(e.target.value)} suffix="%" />
          </Field>
          <Field label="Max daily loss">
            <Input type="number" inputMode="decimal" step="any" value={maxDaily} onChange={(e) => setMaxDaily(e.target.value)} suffix="%" />
          </Field>
          <Field label="Max weekly loss">
            <Input type="number" inputMode="decimal" step="any" value={maxWeekly} onChange={(e) => setMaxWeekly(e.target.value)} suffix="%" />
          </Field>
          <Field label="Max monthly loss">
            <Input type="number" inputMode="decimal" step="any" value={maxMonthly} onChange={(e) => setMaxMonthly(e.target.value)} suffix="%" />
          </Field>
          <Field label="Max open exposure">
            <Input type="number" inputMode="decimal" step="any" value={maxExposure} onChange={(e) => setMaxExposure(e.target.value)} suffix="%" />
          </Field>
          <Field label="Max consecutive losses">
            <Input type="number" inputMode="numeric" step="1" value={maxConsecutive} onChange={(e) => setMaxConsecutive(e.target.value)} />
          </Field>
        </div>
        <button
          type="button"
          onClick={() => {
            setBalance(String(DEFAULT_RISK_LIMITS.accountBalance));
            setRiskPerTrade(String(DEFAULT_RISK_LIMITS.riskPerTrade));
            setMaxDaily(String(DEFAULT_RISK_LIMITS.maxDailyLossPercent));
            setMaxWeekly(String(DEFAULT_RISK_LIMITS.maxWeeklyLossPercent));
            setMaxMonthly(String(DEFAULT_RISK_LIMITS.maxMonthlyLossPercent));
            setMaxExposure(String(DEFAULT_RISK_LIMITS.maxOpenExposurePercent));
            setMaxConsecutive(String(DEFAULT_RISK_LIMITS.maxConsecutiveLosses));
          }}
          className="focus-ring text-2xs text-content-muted hover:text-content"
        >
          Reset to defaults
        </button>
      </Card>

      <Card className="p-4 space-y-3">
        <h2 className="text-sm font-semibold">Current state</h2>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Daily P&L" hint="Negative = loss">
            <Input type="number" inputMode="decimal" step="any" value={dailyPnl} onChange={(e) => setDailyPnl(e.target.value)} />
          </Field>
          <Field label="Weekly P&L">
            <Input type="number" inputMode="decimal" step="any" value={weeklyPnl} onChange={(e) => setWeeklyPnl(e.target.value)} />
          </Field>
          <Field label="Monthly P&L">
            <Input type="number" inputMode="decimal" step="any" value={monthlyPnl} onChange={(e) => setMonthlyPnl(e.target.value)} />
          </Field>
          <Field label="Open exposure">
            <Input type="number" inputMode="decimal" step="any" value={openExposure} onChange={(e) => setOpenExposure(e.target.value)} />
          </Field>
          <Field label="Consecutive losses">
            <Input type="number" inputMode="numeric" step="1" value={consecutiveLosses} onChange={(e) => setConsecutiveLosses(e.target.value)} />
          </Field>
        </div>
      </Card>

      <Card className="p-4">
        <h2 className="text-sm font-semibold">Assessment</h2>
        <div className="mt-3 space-y-3">
          {assessment.items.map((item) => (
            <div key={item.key} className="rounded-xl border border-line-soft p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">{item.label}</span>
                <Badge tone={item.status === 'breached' ? 'short' : item.status === 'warning' ? 'premium' : 'long'}>
                  {item.status}
                </Badge>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-base-raised">
                <div
                  className={cn(
                    'h-full rounded-full',
                    item.status === 'breached' ? 'bg-short' : item.status === 'warning' ? 'bg-premium' : 'bg-long'
                  )}
                  style={{ width: `${Math.min(item.usedPercent, 100)}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-2xs text-content-muted">
                <span>
                  {item.unit === 'currency'
                    ? `${formatCurrency(item.current)} of ${formatCurrency(item.limit)}`
                    : `${item.current} of ${item.limit}`}
                </span>
                <span>{formatPercent(item.usedPercent)}</span>
              </div>
              {item.status !== 'ok' ? <p className="mt-1.5 text-2xs text-content-secondary">{item.message}</p> : null}
            </div>
          ))}
        </div>
        <RiskNotice className="mt-4">
          Loss limits are self-imposed rules you choose to follow. They cannot prevent losses.
        </RiskNotice>
      </Card>
    </div>
  );
}
