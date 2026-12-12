'use client';

import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { sanitizeHref } from '@/modules/utils/safe-url';
import { IconSwap } from '@/design-system/motion/IconSwap';

export interface ContactLinkItem {
  label: string;
  href: string;
}

export interface ContactCtaProps extends Record<string, unknown> {
  heading: string;
  summary: string;
  email: string;
  ctaLabel: string;
  ctaHref: string;
  links: ContactLinkItem[];
}

export function ContactCtaView({ props }: { props: ContactCtaProps }) {
  const [copied, setCopied] = useState(false);
  const links = Array.isArray(props.links) ? props.links : [];
  const primaryHref = sanitizeHref(
    props.ctaHref || (props.email ? `mailto:${props.email}` : '#'),
    '#'
  );

  async function handleCopyEmail() {
    if (!props.email || !navigator?.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(props.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // portapapeles no disponible
    }
  }

  return (
    <section id="contacto" className="py-16">
      <div className="wh-container">
        <div
          className="p-8 md:p-10"
          style={{
            backgroundColor: 'var(--wh-surface)',
            border: '1px solid var(--wh-border)',
            borderRadius: 'var(--wh-radius-panel)',
          }}
        >
          <div className="max-w-2xl">
            <h2
              className="text-3xl leading-tight tracking-tight"
              style={{
                fontFamily: 'var(--wh-font-display)',
                color: 'var(--wh-text-primary)',
              }}
            >
              {props.heading}
            </h2>
            {props.summary ? (
              <p className="mt-3 text-base leading-relaxed" style={{ color: 'var(--wh-text-secondary)' }}>
                {props.summary}
              </p>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {props.ctaLabel ? (
                <a
                  href={primaryHref}
                  style={{
                    backgroundColor: 'var(--wh-accent)',
                    color: 'var(--wh-accent-text)',
                    borderRadius: 'var(--wh-radius-control)',
                  }}
                  className="wh-target inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90"
                >
                  {props.ctaLabel}
                </a>
              ) : null}

              {props.email ? (
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  style={{
                    backgroundColor: 'var(--wh-surface-raised)',
                    color: 'var(--wh-text-primary)',
                    border: '1px solid var(--wh-border)',
                    borderRadius: 'var(--wh-radius-control)',
                  }}
                  className="wh-target inline-flex items-center gap-2 px-4 py-2.5 text-sm transition-opacity hover:opacity-85"
                >
                  <IconSwap activeKey={copied ? 'copied' : 'copy'}>
                    {copied ? <Check size={16} strokeWidth={1.5} /> : <Copy size={16} strokeWidth={1.5} />}
                  </IconSwap>
                  <span>{copied ? 'Correo copiado' : props.email}</span>
                </button>
              ) : null}
            </div>

            {links.length > 0 ? (
              <ul className="mt-6 flex flex-wrap gap-5 text-sm">
                {links.map((item, idx) => (
                  <li key={`${item.href}-${idx}`}>
                    <a
                      href={sanitizeHref(item.href, '#')}
                      className="wh-target inline-flex items-center underline underline-offset-4 transition-opacity hover:opacity-75"
                      style={{ color: 'var(--wh-text-secondary)' }}
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
