'use client';

import React from 'react';
import { useMotionSettings } from './MotionProvider';

export interface ScrollTrackProps {
  children: React.ReactNode;
  ariaLabel: string;
  className?: string;
}

export function ScrollTrack({ children, ariaLabel, className = '' }: ScrollTrackProps) {
  const { config } = useMotionSettings();

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      style={{
        scrollSnapType: config.scrollSnap ? 'x mandatory' : undefined,
        overscrollBehaviorX: config.rubberBand ? 'auto' : 'contain',
      }}
      className={`flex gap-4 overflow-x-auto pb-2 ${className}`}
    >
      {children}
    </div>
  );
}
