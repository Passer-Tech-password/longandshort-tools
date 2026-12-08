'use client';

import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Bottom-sheet presentation is the default on mobile. */
  variant?: 'sheet' | 'center';
  className?: string;
}

export function Modal({ open, onClose, title, description, children, footer, variant = 'sheet', className }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
      />
      <div
        className={cn(
          'relative z-10 flex w-full flex-col border border-line bg-base-card animate-slide-up',
          variant === 'sheet'
            ? 'mt-auto max-h-[88dvh] rounded-t-2xl pb-[var(--safe-bottom)]'
            : 'm-auto max-h-[88dvh] max-w-md rounded-2xl',
          className
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-line-soft p-4">
          <div className="min-w-0">
            {title ? <h2 className="truncate text-base font-semibold">{title}</h2> : null}
            {description ? <p className="mt-0.5 text-xs text-content-secondary">{description}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="focus-ring -m-1 rounded-lg p-1 text-content-secondary hover:bg-base-raised hover:text-content"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
        {footer ? <div className="border-t border-line-soft p-4">{footer}</div> : null}
      </div>
    </div>
  );
}

/** Confirmation dialog used before destructive actions. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} description={description} variant="center">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onClose}
          className="focus-ring h-11 flex-1 rounded-xl border border-line text-sm text-content hover:bg-base-raised"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={onConfirm}
          className={cn(
            'focus-ring h-11 flex-1 rounded-xl text-sm font-medium text-white disabled:opacity-50',
            destructive ? 'bg-short hover:bg-short/90' : 'bg-long hover:bg-long/90'
          )}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
