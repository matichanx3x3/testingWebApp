'use client';

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import type { NavConfig } from '@/lib/schema/types';
import { EASE_IN, EASE_OUT, SPRING_MORPH, useMotionSettings } from '@/design-system/motion/MotionProvider';
import { IconSwap } from '@/design-system/motion/IconSwap';
import { sanitizeHref, withBasePath } from '@/modules/utils/safe-url';
import { useNavDisclosure } from './useNavDisclosure';
import { useNavScrollHide } from './useNavScrollHide';

export function MinimalPillMorph({ config }: { config: NavConfig }) {
  const { open, close, toggle, triggerRef, panelId } = useNavDisclosure();
  const { config: motionCfg, timings } = useMotionSettings();
  const hidden = useNavScrollHide({
    enabled: config.hideOnScroll,
    margin: config.hideScrollMargin,
    isMenuOpen: open,
  });

  return (
    <motion.header
      aria-hidden={hidden}
      initial={false}
      animate={{
        y: hidden ? '-140%' : '0%',
        opacity: hidden ? 0 : 1,
      }}
      transition={
        motionCfg.pace === 'still'
          ? { duration: 0 }
          : { duration: hidden ? timings.exit : timings.enter, ease: hidden ? EASE_IN : EASE_OUT }
      }
      className={`sticky top-4 z-40 px-4 ${hidden ? 'pointer-events-none' : ''}`}
    >
      <div className="wh-container flex items-start justify-between">
        <a
          href={withBasePath('/')}
          className="wh-target inline-flex items-center px-3 text-base font-medium"
          style={{ color: 'var(--wh-text-primary)' }}
        >
          {config.brandLabel}
        </a>

        <div className="relative flex flex-col items-end">
          <motion.div
            layout={motionCfg.pace !== 'still'}
            layoutId="wh-pill-morph"
            transition={motionCfg.pace === 'still' ? { duration: 0 } : SPRING_MORPH}
            style={{
              backgroundColor: 'var(--wh-surface-raised)',
              border: '1px solid var(--wh-border)',
              borderRadius: open ? 'var(--wh-radius-panel)' : '9999px',
            }}
            className="overflow-hidden shadow-sm"
          >
            <div className="flex items-center justify-end gap-2 p-1">
              {config.cta && !open && (
                <a
                  href={sanitizeHref(config.cta.href, '#')}
                  style={{
                    backgroundColor: 'var(--wh-accent)',
                    color: 'var(--wh-accent-text)',
                    borderRadius: '9999px',
                  }}
                  className="wh-target inline-flex items-center px-4 text-sm font-medium"
                >
                  {config.cta.label}
                </a>
              )}

              <button
                ref={triggerRef}
                type="button"
                onClick={toggle}
                aria-expanded={open}
                aria-controls={panelId}
                aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
                className="wh-target inline-flex items-center justify-center rounded-full px-3"
                style={{ color: 'var(--wh-text-primary)' }}
              >
                <IconSwap activeKey={open ? 'close' : 'open'}>
                  {open ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
                </IconSwap>
              </button>
            </div>

            <AnimatePresence>
              {open && (
                <motion.nav
                  id={panelId}
                  aria-label="Navegación principal"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4, transition: { duration: timings.exit, ease: EASE_IN } }}
                  transition={{ duration: timings.enter }}
                  className="min-w-60 px-4 pb-4 pt-1"
                >
                  <ul className="flex flex-col gap-1">
                    {config.links.map((link, idx) => (
                      <li key={`${link.href}-${idx}`}>
                        <a
                          href={sanitizeHref(link.href, '#')}
                          onClick={close}
                          style={{
                            color: 'var(--wh-text-primary)',
                            borderRadius: 'var(--wh-radius-control)',
                          }}
                          className="wh-target flex items-center px-3 text-sm transition-colors hover:bg-black/5"
                        >
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </motion.nav>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </motion.header>
  );
}
