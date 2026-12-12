import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import {
  createDefaultSnapshot,
  PageRecord,
  SiteConfig,
  SiteSnapshot,
  SiteSnapshotSchema,
} from '@/lib/schema/types';
import { exportSnapshotFromDb, getDb } from '@/lib/db';

export interface ContentReadOptions {
  staticMode?: boolean;
  snapshotPath?: string;
  db?: DatabaseSync;
}

export function isStaticContentMode(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.STATIC_EXPORT === 'true' || env.NEXT_PUBLIC_DEPLOY_MODE === 'github';
}

export function readSnapshotFile(snapshotPath?: string): SiteSnapshot {
  const target = snapshotPath ?? path.join(process.cwd(), 'content', 'site-export.json');
  if (!fs.existsSync(target)) {
    return createDefaultSnapshot();
  }
  const raw = JSON.parse(fs.readFileSync(target, 'utf8'));
  return SiteSnapshotSchema.parse(raw);
}

export function getSiteSnapshot(options: ContentReadOptions = {}): SiteSnapshot {
  const useStatic = options.staticMode ?? isStaticContentMode();
  if (useStatic) {
    return readSnapshotFile(options.snapshotPath);
  }
  const db = options.db ?? getDb();
  return exportSnapshotFromDb(db);
}

export function getPublicSiteConfig(options: ContentReadOptions = {}): SiteConfig {
  return getSiteSnapshot(options).config;
}

export function getPublishedPages(options: ContentReadOptions = {}): PageRecord[] {
  return getSiteSnapshot(options).pages.filter((p) => p.status === 'published');
}

export function getPublishedPageBySlug(
  slug: string,
  options: ContentReadOptions = {}
): PageRecord | null {
  return getPublishedPages(options).find((p) => p.slug === slug) ?? null;
}
