'use client';

import { useMemo } from 'react';
import { Select } from '@/components/ui/field';
import { INSTRUMENTS, listCategories } from '@/engines/instruments';
import type { InstrumentSpec, MarketCategory } from '@/types/market';

/**
 * Grouped instrument picker driven by the instrument catalogue. Never shows a
 * price — specifications only.
 */
export function InstrumentSelect({
  value,
  onChange,
  category,
  onCategoryChange,
  showCategoryFilter,
}: {
  value: string;
  onChange: (symbol: string) => void;
  category?: MarketCategory;
  onCategoryChange?: (category: MarketCategory | 'all') => void;
  showCategoryFilter?: boolean;
}) {
  const categories = useMemo(() => listCategories(), []);

  const options = useMemo(
    () => (category ? INSTRUMENTS.filter((i) => i.category === category) : INSTRUMENTS),
    [category]
  );

  return (
    <div className="space-y-3">
      {showCategoryFilter ? (
        <select
          aria-label="Market category"
          value={category ?? 'all'}
          onChange={(e) => onCategoryChange?.(e.target.value as MarketCategory | 'all')}
          className="focus-ring w-full appearance-none rounded-xl border border-line bg-base-soft px-3 py-2.5 text-sm text-content"
        >
          <option value="all">All markets</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      ) : null}

      <Select
        aria-label="Instrument"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="font-medium"
      >
        {category ? null : <option value="">Select an instrument…</option>}
        {options.map((i: InstrumentSpec) => (
          <option key={i.symbol} value={i.symbol}>
            {i.symbol} — {i.name}
          </option>
        ))}
      </Select>
    </div>
  );
}
