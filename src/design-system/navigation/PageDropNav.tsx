'use client';

import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import type { NavConfig } from '@/lib/schema/types';
import { EASE_IN, EASE_OUT, useMotionSettings } from '@/design-system/motion/MotionProvider';
import { IconSwap } from '@/design-system/motion/IconSwap';
import { sanitizeHref, withBasePath } from '@/modules/utils/safe-url';
import { useNavDisclosure } from './useNavDisclosure';
import { useNavScrollHide } from './useNavScrollHide';

export function PageDropNav({
  config,
  children,
}: {
  config: NavConfig;
  children?: React.ReactNode;
}) {
  const { open, close, toggle, triggerRef, panelId } = useNavDisclosure();
  const { config: motionCfg, timings } = useMotionSettings();
  const hidden = useNavScrollHide({
    enabled: config.hideOnScroll,
    margin: config.hideScrollMargin,
    isMenuOpen: open,
  });

  return (
    <div className="relative">
      <AnimatePresence>
        {open && (
          <motion.nav
            id={panelId}
            aria-label="Directorio superior"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, transition: { duration: timings.exit, ease: EASE_IN } }}
            transition={{ duration: timings.enter, ease: EASE_OUT }}
            style={{
              backgroundColor: 'var(--wh-surface)',
              borderBottom: '1px solid var(--wh-border)',
            }}
            className="w-full py-6"
          >
            <div className="wh-container wh-grid-safe">
              {config.links.map((link, idx) => (
                <a
                  key={`${link.href}-${idx}`}
                  href={sanitizeHref(link.href, '#')}
                  onClick={close}
                  style={{
                    backgroundColor: 'var(--wh-surface-raised)',
                    border: '1px solid var(--wh-border)',
                    borderRadius: 'var(--wh-radius-card)',
                    color: 'var(--wh-text-primary)',
                  }}
                  className="wh-target flex flex-col justify-between p-4 transition-opacity hover:opacity-85"
                >
                  <span className="text-base font-medium">{link.label}</span>
                  {link.previewSummary && (
                    <span className="mt-1 text-sm" style={{ color: 'var(--wh-text-secondary)' }}>
                      {link.previewSummary}
                    </span>
                  )}
                </a>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      <motion.div
        animate={{ y: open && motionCfg.pace !== 'still' ? 8 : 0 }}
        transition={{ duration: open ? timings.enter : timings.exit, ease: open ? EASE_OUT : EASE_IN }}
      >
        <motion.header
          aria-hidden={hidden}
          initial={false}
          animate={{
            y: hidden ? '-100%' : '0%',
            opacity: hidden ? 0 : 1,
          }}
          transition={
            motionCfg.pace === 'still'
              ? { duration: 0 }
              : { duration: hidden ? timings.exit : timings.enter, ease: hidden ? EASE_IN : EASE_OUT }
          }
          className={`sticky top-0 z-40 ${hidden ? 'pointer-events-none' : ''}`}
          style={{
            backgroundColor: 'var(--wh-bg)',
            borderBottom: '1px solid var(--wh-border)',
          }}
        >
          <div className="wh-container flex h-16 items-center justify-between">
            <a
              href={withBasePath('/')}
              className="wh-target inline-flex items-center text-base font-medium"
              style={{ color: 'var(--wh-text-primary)' }}
            >
              {config.brandLabel}
            </a>

            <div className="flex items-center gap-3">
              {config.cta && (
                <a
                  href={sanitizeHref(config.cta.href, '#')}
                  style={{
                    backgroundColor: 'var(--wh-accent)',
                    color: 'var(--wh-accent-text)',
                    borderRadius: 'var(--wh-radius-control)',
                  }}
                  className="wh-target hidden items-center px-4 text-sm font-medium sm:inline-flex"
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
                className="wh-target inline-flex items-center gap-2 px-3 text-sm"
                style={{ color: 'var(--wh-text-primary)' }}
              >
                <span>{open ? 'Cerrar' : 'Explorar'}</span>
                <IconSwap activeKey={open ? 'close' : 'open'}>
                  {open ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
                </IconSwap>
              </button>
            </div>
          </div>
        </motion.header>

        {children}
      </motion.div>
    </div>
  );
}
