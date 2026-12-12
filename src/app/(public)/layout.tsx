import React from 'react';
import { getPublicSiteConfig } from '@/lib/content';
import { PublicSiteShell } from '@/components/renderer/PublicSiteShell';

export default function PublicLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const config = getPublicSiteConfig();
  return <PublicSiteShell config={config}>{children}</PublicSiteShell>;
}
