'use client';

import { forwardRef, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const fieldBase =
  'w-full rounded-xl border border-line bg-base-soft px-3 py-2.5 text-sm text-content placeholder:text-content-muted ' +
  'focus-ring transition-colors disabled:cursor-not-allowed disabled:opacity-60';

export interface FieldWrapProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function Field({ label, hint, error, required, children, className }: FieldWrapProps) {
  return (
    <label className={cn('block', className)}>
      {label ? (
        <span className="mb-1.5 flex items-center gap-1 text-xs font-medium text-content-secondary">
          {label}
          {required ? <span className="text-short">*</span> : null}
        </span>
      ) : null}
      {children}
      {error ? (
        <span className="mt-1 block text-2xs text-short">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-2xs text-content-muted">{hint}</span>
      ) : null}
    </label>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
  suffix?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ className, invalid, suffix, ...props }, ref) {
  if (suffix) {
    return (
      <div className="relative">
        <input ref={ref} className={cn(fieldBase, invalid && 'border-short', 'pr-12', className)} {...props} />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-content-muted">{suffix}</span>
      </div>
    );
  }
  return <input ref={ref} className={cn(fieldBase, invalid && 'border-short', className)} {...props} />;
});

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select({ className, invalid, children, ...props }, ref) {
  return (
    <select ref={ref} className={cn(fieldBase, 'appearance-none bg-no-repeat pr-8', invalid && 'border-short', className)} {...props}>
      {children}
    </select>
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(
  { className, ...props },
  ref
) {
  return <textarea ref={ref} className={cn(fieldBase, 'min-h-24 resize-y', className)} {...props} />;
});
