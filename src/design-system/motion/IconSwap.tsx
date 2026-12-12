'use client';

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_OUT, useMotionSettings } from './MotionProvider';

export interface IconSwapProps {
  activeKey: string;
  children: React.ReactNode;
  className?: string;
}

export function IconSwap({ activeKey, children, className = '' }: IconSwapProps) {
  const { config, timings } = useMotionSettings();
  const useBlur = config.iconBlurSwap && config.pace !== 'still';

  return (
    <span className={`relative inline-flex items-center justify-center ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={activeKey}
          className="inline-flex items-center justify-center"
          initial={
            useBlur ? { opacity: 0, scale: 0.8, filter: 'blur(4px)' } : { opacity: 1 }
          }
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={useBlur ? { opacity: 0, scale: 0.8, filter: 'blur(4px)' } : { opacity: 1 }}
          transition={{ duration: useBlur ? Math.max(0.15, timings.feedback) : 0, ease: EASE_OUT }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
