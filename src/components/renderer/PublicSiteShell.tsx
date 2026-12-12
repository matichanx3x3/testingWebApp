import React from 'react';
import type { SiteConfig } from '@/lib/schema/types';
import { resolveTheme } from '@/design-system/themes/resolve-theme';
import { MotionProvider } from '@/design-system/motion/MotionProvider';
import { SiteNavigation } from '@/design-system/navigation/SiteNavigation';
import { sanitizeHref } from '@/modules/utils/safe-url';

export interface PublicSiteShellProps {
  config: SiteConfig;
  children: React.ReactNode;
}

export function PublicSiteShell({ config, children }: PublicSiteShellProps) {
  const { cssVars } = resolveTheme(config.theme);
  const footerLinks = config.footer?.links ?? [];

  return (
    <div
      style={{
        ...(cssVars as React.CSSProperties),
        backgroundColor: 'var(--wh-bg)',
        color: 'var(--wh-text-primary)',
        fontFamily: 'var(--wh-font-body)',
        minHeight: '100dvh',
      }}
      className="flex flex-col"
    >
      <MotionProvider config={config.motion}>
        <SiteNavigation config={config.nav}>
          <main id="contenido-principal" className="flex-1">
            {children}
          </main>

          <footer
            className="mt-16 py-10"
            style={{ borderTop: '1px solid var(--wh-border)' }}
          >
            <div className="wh-container flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="text-sm" style={{ color: 'var(--wh-text-secondary)' }}>
                <span className="font-medium" style={{ color: 'var(--wh-text-primary)' }}>
                  {config.siteName}
                </span>
                {config.footer?.note ? (
                  <span className="ml-3" style={{ color: 'var(--wh-text-muted)' }}>
                    {config.footer.note}
                  </span>
                ) : null}
              </div>

              {footerLinks.length > 0 ? (
                <nav aria-label="Pie de página">
                  <ul className="flex flex-wrap items-center gap-5 text-sm">
                    {footerLinks.map((link, idx) => (
                      <li key={`${link.href}-${idx}`}>
                        <a
                          href={sanitizeHref(link.href, '#')}
                          className="wh-target inline-flex items-center transition-opacity hover:opacity-75"
                          style={{ color: 'var(--wh-text-secondary)' }}
                        >
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              ) : null}
            </div>
          </footer>
        </SiteNavigation>
      </MotionProvider>
    </div>
  );
}
