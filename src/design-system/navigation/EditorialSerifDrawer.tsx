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

export function EditorialSerifDrawer({ config }: { config: NavConfig }) {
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
          className="wh-target inline-flex items-center text-lg font-medium"
          style={{ fontFamily: 'var(--wh-font-display)', color: 'var(--wh-text-primary)' }}
        >
          {config.brandLabel}
        </a>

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
          <span>{open ? 'Cerrar' : 'Menú'}</span>
          <IconSwap activeKey={open ? 'close' : 'open'}>
            {open ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
          </IconSwap>
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              aria-hidden="true"
              onClick={close}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: timings.exit, ease: EASE_IN } }}
              transition={{ duration: timings.enter, ease: EASE_OUT }}
              className="fixed inset-0 z-40 bg-black/35 backdrop-blur-md"
            />
            <motion.aside
              id={panelId}
              role="dialog"
              aria-modal="true"
              aria-label="Navegación principal"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%', transition: { duration: timings.exit, ease: EASE_IN } }}
              transition={{ duration: timings.enter, ease: EASE_OUT }}
              style={{
                backgroundColor: 'var(--wh-surface-raised)',
                borderLeft: '1px solid var(--wh-border)',
              }}
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col justify-between p-8"
            >
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={close}
                  aria-label="Cerrar menú"
                  className="wh-target inline-flex items-center justify-center"
                  style={{ color: 'var(--wh-text-primary)' }}
                >
                  <X size={20} strokeWidth={1.5} />
                </button>
              </div>

              <nav aria-label="Enlaces editoriales">
                <ul className="flex flex-col gap-4">
                  {config.links.map((link, idx) => (
                    <li key={`${link.href}-${idx}`}>
                      <a
                        href={sanitizeHref(link.href, '#')}
                        onClick={close}
                        style={{
                          fontFamily: 'var(--wh-font-display)',
                          color: 'var(--wh-text-primary)',
                        }}
                        className="wh-target inline-flex items-center text-3xl font-normal transition-opacity hover:opacity-70"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>

              {config.cta && (
                <a
                  href={sanitizeHref(config.cta.href, '#')}
                  onClick={close}
                  style={{
                    backgroundColor: 'var(--wh-accent)',
                    color: 'var(--wh-accent-text)',
                    borderRadius: 'var(--wh-radius-control)',
                  }}
                  className="wh-target inline-flex items-center justify-center px-5 text-sm font-medium"
                >
                  {config.cta.label}
                </a>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
