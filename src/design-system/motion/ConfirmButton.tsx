'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { EASE_OUT, useMotionSettings } from './MotionProvider';

export interface ConfirmButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  onConfirm: () => Promise<void> | void;
  label: string;
  confirmedLabel?: string;
  variant?: 'primary' | 'quiet';
}

export function ConfirmButton({
  onConfirm,
  label,
  confirmedLabel = 'Guardado',
  variant = 'primary',
  className = '',
  disabled,
  ...rest
}: ConfirmButtonProps) {
  const { config, timings } = useMotionSettings();
  const [status, setStatus] = useState<'idle' | 'busy' | 'done'>('idle');
  const [showSpinner, setShowSpinner] = useState(false);

  // Spinner delay (Principio #13): no parpadear spinner en acciones < 300ms
  useEffect(() => {
    if (status !== 'busy') {
      setShowSpinner(false);
      return;
    }
    const timer = window.setTimeout(() => setShowSpinner(true), 300);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function handleClick() {
    if (status === 'busy' || disabled) return;
    setStatus('busy');
    try {
      await onConfirm();
      setStatus('done');
      window.setTimeout(() => setStatus('idle'), 1600);
    } catch {
      setStatus('idle');
    }
  }

  const pulse =
    status === 'done' && config.pulseConfirm && config.pace !== 'still'
      ? { scale: [1, 0.96, 1.02, 1] }
      : { scale: 1 };

  const baseStyle: React.CSSProperties =
    variant === 'primary'
      ? {
          backgroundColor: 'var(--wh-accent)',
          color: 'var(--wh-accent-text)',
          borderRadius: 'var(--wh-radius-control)',
        }
      : {
          backgroundColor: 'var(--wh-surface)',
          color: 'var(--wh-text-primary)',
          border: '1px solid var(--wh-border)',
          borderRadius: 'var(--wh-radius-control)',
        };

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      disabled={disabled || status === 'busy'}
      aria-busy={status === 'busy'}
      animate={pulse}
      whileTap={config.pace === 'still' ? undefined : { scale: 0.97 }}
      transition={{ duration: timings.feedback || 0.01, ease: EASE_OUT }}
      style={baseStyle}
      className={`wh-target inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium transition-opacity disabled:opacity-60 ${className}`}
      {...(rest as Record<string, unknown>)}
    >
      {status === 'done' && (
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <motion.path
            d="M3.5 8.5L6.5 11.5L12.5 4.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: config.pace === 'still' ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: timings.enter || 0.01, ease: EASE_OUT }}
          />
        </svg>
      )}
      {status === 'busy' && showSpinner && (
        <span
          aria-hidden="true"
          className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      <span>{status === 'done' ? confirmedLabel : label}</span>
    </motion.button>
  );
}
