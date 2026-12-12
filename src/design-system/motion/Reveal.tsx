'use client';

import React from 'react';
import { motion } from 'motion/react';
import { EASE_OUT, useMotionSettings } from './MotionProvider';

export interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

export function Reveal({ children, delay = 0, className }: RevealProps) {
  const { config, timings } = useMotionSettings();

  if (config.pace === 'still' || config.reveal === 'none') {
    return <div className={className}>{children}</div>;
  }

  const initial =
    config.reveal === 'mask-wipe'
      ? { opacity: 0, y: 12, clipPath: 'inset(0% 0% 14% 0%)' }
      : { opacity: 0, y: 6 };

  const visible =
    config.reveal === 'mask-wipe'
      ? { opacity: 1, y: 0, clipPath: 'inset(0% 0% 0% 0%)' }
      : { opacity: 1, y: 0 };

  return (
    <motion.div
      className={className}
      initial={initial}
      whileInView={visible}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: timings.enter, delay, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  );
}
