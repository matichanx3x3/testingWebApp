'use client';

import { useEffect, useState } from 'react';

export interface UseNavScrollHideOptions {
  enabled?: boolean;
  margin?: number;
  isMenuOpen?: boolean;
}

/**
 * Hides the navigation bar once the page is scrolled beyond `margin` pixels,
 * keeping it visible while the menu is open or when `enabled` is false.
 */
export function useNavScrollHide({
  enabled = true,
  margin = 80,
  isMenuOpen = false,
}: UseNavScrollHideOptions): boolean {
  const [pastMargin, setPastMargin] = useState(false);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      setPastMargin(false);
      return;
    }

    const threshold = Math.max(0, Number.isFinite(margin) ? margin : 80);

    const update = () => {
      setPastMargin(window.scrollY > threshold);
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [enabled, margin]);

  return enabled && !isMenuOpen && pastMargin;
}
