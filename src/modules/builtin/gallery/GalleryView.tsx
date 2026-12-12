'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { EASE_IN, EASE_OUT, useMotionSettings } from '@/design-system/motion/MotionProvider';
import { ScrollTrack } from '@/design-system/motion/ScrollTrack';
import { useScrollLock } from '@/design-system/motion/useScrollLock';
import { withBasePath } from '@/modules/utils/safe-url';

export interface GalleryItem {
  url: string;
  alt: string;
  caption?: string;
}

export interface GalleryProps extends Record<string, unknown> {
  title: string;
  caption: string;
  layout: 'grid' | 'masonry' | 'carousel';
  items: GalleryItem[];
}

export function GalleryView({
  props,
  blockId,
}: {
  props: GalleryProps;
  blockId: string;
}) {
  const items = Array.isArray(props.items) ? props.items.filter((it) => it && it.url) : [];
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const { config: motionCfg, timings } = useMotionSettings();

  const closeLightbox = useCallback(() => {
    setActiveIndex(null);
    lastTriggerRef.current?.focus();
  }, []);

  const showPrev = useCallback(() => {
    setActiveIndex((idx) =>
      idx === null || items.length === 0 ? null : (idx - 1 + items.length) % items.length
    );
  }, [items.length]);

  const showNext = useCallback(() => {
    setActiveIndex((idx) =>
      idx === null || items.length === 0 ? null : (idx + 1) % items.length
    );
  }, [items.length]);

  useEffect(() => {
    if (activeIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        showPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        showNext();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, closeLightbox, showPrev, showNext]);

  const activeItem = activeIndex !== null ? items[activeIndex] ?? null : null;
  const useSharedLayout = motionCfg.sharedElement && motionCfg.pace !== 'still';

  useScrollLock(activeIndex !== null);

  function renderCard(item: GalleryItem, idx: number, extraClass = '') {
    const sharedId = useSharedLayout ? `gallery-${blockId}-${idx}` : undefined;
    return (
      <figure key={`${item.url}-${idx}`} className={extraClass}>
        <button
          type="button"
          onClick={(e) => {
            lastTriggerRef.current = e.currentTarget;
            setActiveIndex(idx);
          }}
          aria-label={`Ampliar imagen: ${item.alt || `Imagen ${idx + 1}`}`}
          style={{
            backgroundColor: 'var(--wh-surface)',
            border: '1px solid var(--wh-border)',
            borderRadius: 'var(--wh-radius-card)',
          }}
          className="wh-target group block w-full overflow-hidden text-left transition-opacity hover:opacity-90"
        >
          <motion.div layoutId={sharedId} className="aspect-[4/3] w-full overflow-hidden">
            <img
              src={withBasePath(item.url)}
              alt={item.alt || `Imagen ${idx + 1}`}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </motion.div>
        </button>
        {item.caption ? (
          <figcaption className="mt-2 text-sm" style={{ color: 'var(--wh-text-muted)' }}>
            {item.caption}
          </figcaption>
        ) : null}
      </figure>
    );
  }

  return (
    <section className="py-12">
      <div className="wh-container">
        {props.title ? (
          <div className="mb-6">
            <h2
              className="text-2xl tracking-tight sm:text-3xl"
              style={{
                fontFamily: 'var(--wh-font-display)',
                color: 'var(--wh-text-primary)',
              }}
            >
              {props.title}
            </h2>
            {props.caption ? (
              <p className="mt-2 text-sm" style={{ color: 'var(--wh-text-secondary)' }}>
                {props.caption}
              </p>
            ) : null}
          </div>
        ) : null}

        {items.length === 0 ? (
          <div
            className="p-8 text-sm"
            style={{
              backgroundColor: 'var(--wh-surface)',
              border: '1px solid var(--wh-border)',
              borderRadius: 'var(--wh-radius-card)',
              color: 'var(--wh-text-muted)',
            }}
          >
            Sin imágenes añadidas todavía.
          </div>
        ) : props.layout === 'carousel' ? (
          <ScrollTrack ariaLabel={props.title || 'Galería'}>
            {items.map((item, idx) =>
              renderCard(item, idx, 'w-[82%] shrink-0 snap-start sm:w-[58%] md:w-[42%]')
            )}
          </ScrollTrack>
        ) : props.layout === 'masonry' ? (
          <div className="columns-1 gap-6 sm:columns-2 lg:columns-3 [&>figure]:mb-6 [&>figure]:break-inside-avoid">
            {items.map((item, idx) => renderCard(item, idx))}
          </div>
        ) : (
          <div className="wh-grid-safe">
            {items.map((item, idx) => renderCard(item, idx))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {activeItem !== null && activeIndex !== null ? (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={activeItem.alt || 'Vista ampliada de galería'}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: timings.exit, ease: EASE_IN } }}
            transition={{ duration: timings.enter, ease: EASE_OUT }}
            onClick={closeLightbox}
            className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain bg-black/75 p-4 backdrop-blur-md"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[90vh] w-full max-w-4xl flex-col gap-3 p-4"
              style={{
                backgroundColor: 'var(--wh-surface-raised)',
                border: '1px solid var(--wh-border)',
                borderRadius: 'var(--wh-radius-panel)',
              }}
            >
              <div className="flex items-center justify-between gap-4">
                <span
                  className="wh-tabular text-sm"
                  style={{ color: 'var(--wh-text-secondary)' }}
                >
                  {activeIndex + 1} / {items.length}
                </span>

                <div className="flex items-center gap-2">
                  {items.length > 1 ? (
                    <>
                      <button
                        type="button"
                        onClick={showPrev}
                        aria-label="Imagen anterior"
                        style={{
                          backgroundColor: 'var(--wh-surface)',
                          color: 'var(--wh-text-primary)',
                          borderRadius: 'var(--wh-radius-control)',
                        }}
                        className="wh-target inline-flex items-center justify-center px-3"
                      >
                        <ChevronLeft size={18} strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        onClick={showNext}
                        aria-label="Imagen siguiente"
                        style={{
                          backgroundColor: 'var(--wh-surface)',
                          color: 'var(--wh-text-primary)',
                          borderRadius: 'var(--wh-radius-control)',
                        }}
                        className="wh-target inline-flex items-center justify-center px-3"
                      >
                        <ChevronRight size={18} strokeWidth={1.5} />
                      </button>
                    </>
                  ) : null}

                  <button
                    type="button"
                    onClick={closeLightbox}
                    aria-label="Cerrar vista ampliada"
                    style={{
                      backgroundColor: 'var(--wh-surface)',
                      color: 'var(--wh-text-primary)',
                      borderRadius: 'var(--wh-radius-control)',
                    }}
                    className="wh-target inline-flex items-center justify-center px-3"
                  >
                    <X size={18} strokeWidth={1.5} />
                  </button>
                </div>
              </div>

              <motion.div
                layoutId={useSharedLayout ? `gallery-${blockId}-${activeIndex}` : undefined}
                className="overflow-hidden"
                style={{ borderRadius: 'var(--wh-radius-card)' }}
              >
                <img
                  src={withBasePath(activeItem.url)}
                  alt={activeItem.alt || `Imagen ${activeIndex + 1}`}
                  className="max-h-[70vh] w-full object-contain"
                />
              </motion.div>

              {activeItem.caption || activeItem.alt ? (
                <p className="text-sm" style={{ color: 'var(--wh-text-secondary)' }}>
                  {activeItem.caption || activeItem.alt}
                </p>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
