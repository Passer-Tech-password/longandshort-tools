'use client';

import { cn } from '@/lib/utils';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  tone?: 'default' | 'long' | 'short';
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: SegmentOption<T>[];
  size?: 'sm' | 'md';
  className?: string;
  ariaLabel?: string;
}

/** Touch-friendly segmented switch — used for the LONG / SHORT toggle. */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  size = 'md',
  className,
  ariaLabel,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn('flex w-full gap-1 rounded-xl border border-line bg-base-soft p-1', className)}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const tone =
          opt.tone === 'long'
            ? 'bg-long text-white'
            : opt.tone === 'short'
              ? 'bg-short text-white'
              : 'bg-base-raised text-content';
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={opt.disabled}
            onClick={() => onChange(opt.value)}
            className={cn(
              'focus-ring flex-1 rounded-lg font-medium transition-colors disabled:opacity-40',
              size === 'sm' ? 'h-8 text-xs' : 'h-10 text-sm',
              active ? tone : 'text-content-secondary hover:text-content'
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
