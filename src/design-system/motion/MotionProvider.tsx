'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { MotionConfig as FramerMotionConfig } from 'motion/react';
import { DEFAULT_MOTION_CONFIG, type MotionConfig, type MotionPace } from '@/lib/schema/types';

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const EASE_IN = [0.7, 0, 0.84, 0] as const;
export const SPRING_MORPH = { type: 'spring' as const, stiffness: 300, damping: 25 };

export interface MotionTimings {
  enter: number;    // seconds
  exit: number;     // seconds (half of enter — fast closing)
  feedback: number; // seconds
  stagger: number;  // seconds (30-50ms)
}

export function getTimingsForPace(pace: MotionPace): MotionTimings {
  if (pace === 'still') {
    return { enter: 0, exit: 0, feedback: 0, stagger: 0 };
  }
  if (pace === 'snappy') {
    return { enter: 0.16, exit: 0.08, feedback: 0.1, stagger: 0.03 };
  }
  return { enter: 0.28, exit: 0.14, feedback: 0.13, stagger: 0.045 };
}

interface MotionContextValue {
  config: MotionConfig;
  timings: MotionTimings;
}

const MotionContext = createContext<MotionContextValue>({
  config: DEFAULT_MOTION_CONFIG,
  timings: getTimingsForPace(DEFAULT_MOTION_CONFIG.pace),
});

export function MotionProvider({
  config = DEFAULT_MOTION_CONFIG,
  children,
}: {
  config?: MotionConfig;
  children: React.ReactNode;
}) {
  const value = useMemo(
    () => ({
      config,
      timings: getTimingsForPace(config.pace),
    }),
    [config]
  );

  return (
    <FramerMotionConfig reducedMotion={config.pace === 'still' ? 'always' : 'user'}>
      <MotionContext.Provider value={value}>{children}</MotionContext.Provider>
    </FramerMotionConfig>
  );
}

export function useMotionSettings(): MotionContextValue {
  return useContext(MotionContext);
}
