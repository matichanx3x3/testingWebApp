'use client';

import React from 'react';
import type { NavConfig } from '@/lib/schema/types';
import { MinimalPillMorph } from './MinimalPillMorph';
import { EditorialSerifDrawer } from './EditorialSerifDrawer';
import { InteractivePreviewMorph } from './InteractivePreviewMorph';
import { PageDropNav } from './PageDropNav';

export interface SiteNavigationProps {
  config: NavConfig;
  children?: React.ReactNode;
}

export function SiteNavigation({ config, children }: SiteNavigationProps) {
  if (config.preset === 'page-drop') {
    return <PageDropNav config={config}>{children}</PageDropNav>;
  }

  return (
    <>
      {config.preset === 'minimal-pill-morph' && <MinimalPillMorph config={config} />}
      {config.preset === 'editorial-serif-drawer' && <EditorialSerifDrawer config={config} />}
      {config.preset === 'interactive-preview-morph' && (
        <InteractivePreviewMorph config={config} />
      )}
      {children}
    </>
  );
}
