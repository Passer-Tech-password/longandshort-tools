'use client';

import { Card, Stat } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { RiskNotice } from '@/components/ui/alert';
import { IssueList } from './issue-list';
import type { PositionResult } from '@/types/trading';
import { getInstrument } from '@/engines/instruments';
import {
  formatCurrency,
  formatPercent,
  formatPrice,
  formatQuantity,
  formatRatio,
  formatSignedCurrency,
} from '@/engines/format';

/** Shared result panel for the LONG and SHORT calculators. */
export function PositionResultPanel({
  result,
  accountCurrency,
}: {
  result: PositionResult;
  accountCurrency: string;
}) {
  const spec = getInstrument(result.symbol);
  const priceDp = spec?.pricePrecision ?? 2;
  const qtyDp = spec?.quantityPrecision ?? 4;
  const isLong = result.direction === 'long';

  if (!result.valid) {
    return (
      <Card className="p-4">
        <h2 className="text-sm font-semibold">No result yet</h2>
        <p className="mt-1 text-xs text-content-secondary">
          Enter a valid entry and stop price to see the full position breakdown.
        </p>
        <IssueList issues={result.issues} className="mt-3" />
      </Card>
    );
  }

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold">{result.symbol}</h2>
          <Badge tone={isLong ? 'long' : 'short'}>{isLong ? 'LONG' : 'SHORT'}</Badge>
        </div>
        <Badge tone="muted">{result.category}</Badge>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Position size" value={formatQuantity(result.positionSize, qtyDp)} />
        <Stat label="Notional" value={formatCurrency(result.notionalExposure, accountCurrency)} />
        <Stat label="Initial margin" value={formatCurrency(result.initialMargin, accountCurrency)} />
        <Stat
          label="Risk at stop"
          value={formatCurrency(result.grossLoss, accountCurrency)}
          hint={formatPercent(result.accountRiskPercent)}
          tone="short"
        />
        <Stat
          label="Reward at target"
          value={result.takeProfitDistance !== undefined ? formatCurrency(result.grossProfit, accountCurrency) : '—'}
          tone="long"
        />
        <Stat label="Risk / Reward" value={formatRatio(result.riskRewardRatio)} />
      </div>

      <div className="mt-4 space-y-2 rounded-xl border border-line-soft bg-base-soft/50 p-3">
        <Row label="Stop distance" value={formatPrice(result.stopDistance, priceDp)} />
        {result.takeProfitDistance !== undefined ? (
          <Row label="Take-profit distance" value={formatPrice(result.takeProfitDistance, priceDp)} />
        ) : null}
        <Row label="Break-even price" value={formatPrice(result.breakEvenPrice, priceDp)} />
        <Row label="Estimated fees (round trip)" value={formatCurrency(result.estimatedFees, accountCurrency)} />
        <Row
          label="Net P&L at target"
          value={formatSignedCurrency(result.netProfit, accountCurrency)}
          valueClass={result.netProfit >= 0 ? 'text-long' : 'text-short'}
        />
        <Row
          label="Net P&L at stop"
          value={formatSignedCurrency(-result.netLoss, accountCurrency)}
          valueClass="text-short"
        />
        {result.returnOnMargin !== undefined ? (
          <Row label="Return on margin" value={formatPercent(result.returnOnMargin)} />
        ) : null}
        <Row label="Margin utilization" value={formatPercent(result.marginUtilization)} />
      </div>

      {result.liquidationPrice !== undefined ? (
        <div className="mt-3">
          <Row
            label="Estimated liquidation price"
            value={formatPrice(result.liquidationPrice, priceDp)}
            badge={result.liquidationIsEstimate ? 'estimate' : undefined}
          />
        </div>
      ) : null}

      <IssueList issues={result.issues} className="mt-4" />

      {result.assumptions.length ? (
        <div className="mt-3 rounded-xl border border-line-soft p-3">
          <p className="text-2xs font-semibold uppercase tracking-wide text-content-muted">Assumptions</p>
          <ul className="mt-1 space-y-1">
            {result.assumptions.map((a) => (
              <li key={a} className="text-2xs text-content-secondary">
                • {a}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <RiskNotice className="mt-4">
        Estimates only. Real fills, funding, spread and venue rules will differ. This is not financial advice.
      </RiskNotice>
    </Card>
  );
}

function Row({
  label,
  value,
  valueClass,
  badge,
}: {
  label: string;
  value: string;
  valueClass?: string;
  badge?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="text-content-secondary">{label}</span>
      <span className="flex items-center gap-2">
        <span className={`tabular-nums font-medium ${valueClass ?? 'text-content'}`}>{value}</span>
        {badge ? <Badge tone="premium">{badge}</Badge> : null}
      </span>
    </div>
  );
}
