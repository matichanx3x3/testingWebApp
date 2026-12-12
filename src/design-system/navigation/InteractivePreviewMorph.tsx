'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import type { NavConfig } from '@/lib/schema/types';
import { EASE_IN, EASE_OUT, useMotionSettings } from '@/design-system/motion/MotionProvider';
import { IconSwap } from '@/design-system/motion/IconSwap';
import { sanitizeHref, withBasePath } from '@/modules/utils/safe-url';
import { useNavDisclosure } from './useNavDisclosure';
import { useNavScrollHide } from './useNavScrollHide';

export function InteractivePreviewMorph({ config }: { config: NavConfig }) {
  const { open, close, toggle, triggerRef, panelId } = useNavDisclosure();
  const { config: motionCfg, timings } = useMotionSettings();
  const [activeIndex, setActiveIndex] = useState(0);
  const activeLink = config.links[activeIndex] ?? config.links[0];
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
            style={{
              backgroundColor: 'var(--wh-surface)',
              border: '1px solid var(--wh-border)',
              borderRadius: 'var(--wh-radius-control)',
              color: 'var(--wh-text-primary)',
            }}
            className="wh-target inline-flex items-center gap-2 px-3 text-sm"
          >
            <span>Índice</span>
            <IconSwap activeKey={open ? 'close' : 'open'}>
              {open ? <X size={16} strokeWidth={1.5} /> : <Menu size={16} strokeWidth={1.5} />}
            </IconSwap>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id={panelId}
            aria-label="Navegación con vista previa"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6, transition: { duration: timings.exit, ease: EASE_IN } }}
            transition={{ duration: timings.enter, ease: EASE_OUT }}
            style={{
              backgroundColor: 'var(--wh-surface-raised)',
              borderBottom: '1px solid var(--wh-border)',
            }}
            className="absolute inset-x-0 top-16 z-40 shadow-md"
          >
            <div className="wh-container grid grid-cols-1 gap-6 py-8 md:grid-cols-12">
              <ul className="flex flex-col gap-1 md:col-span-5">
                {config.links.map((link, idx) => (
                  <li key={`${link.href}-${idx}`}>
                    <a
                      href={sanitizeHref(link.href, '#')}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onFocus={() => setActiveIndex(idx)}
                      onClick={close}
                      style={{
                        color: 'var(--wh-text-primary)',
                        backgroundColor: idx === activeIndex ? 'var(--wh-surface)' : 'transparent',
                        borderRadius: 'var(--wh-radius-control)',
                      }}
                      className="wh-target flex items-center justify-between px-4 text-base font-medium transition-colors"
                    >
                      <span>{link.label}</span>
                    </a>
                  </li>
                ))}
              </ul>

              <div
                style={{
                  backgroundColor: 'var(--wh-surface)',
                  border: '1px solid var(--wh-border)',
                  borderRadius: 'var(--wh-radius-card)',
                }}
                className="flex flex-col justify-between p-6 md:col-span-7"
              >
                {activeLink ? (
                  <>
                    <p
                      className="text-lg font-medium"
                      style={{ fontFamily: 'var(--wh-font-display)', color: 'var(--wh-text-primary)' }}
                    >
                      {activeLink.label}
                    </p>
                    <p className="mt-2 text-sm" style={{ color: 'var(--wh-text-secondary)' }}>
                      {activeLink.previewSummary || `Ir a ${activeLink.href}`}
                    </p>
                  </>
                ) : null}
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
