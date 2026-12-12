import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  BlockInstanceSchema,
  createDefaultHomePage,
  createDefaultSiteConfig,
  FooterConfigSchema,
  MediaItem,
  MediaItemSchema,
  MotionConfigSchema,
  NavConfigSchema,
  PageInput,
  PageInputSchema,
  PageRecord,
  PageRecordSchema,
  SiteConfig,
  SiteConfigSchema,
  SiteSnapshot,
  ThemeConfigSchema,
} from '@/lib/schema/types';

// shortcut: usando node:sqlite nativo (Node 22.5+/26) en vez de driver C++ externo para evitar compilación nativa; migrar a driver externo solo si se requiere Node < 22.5

export class DuplicateSlugError extends Error {
  readonly slug: string;
  constructor(slug: string) {
    super(
      slug === ''
        ? 'Ya existe una página de inicio (slug vacío)'
        : `Ya existe una página con la ruta "/${slug}"`
    );
    this.name = 'DuplicateSlugError';
    this.slug = slug;
  }
}

export function createDatabase(dbPath?: string): DatabaseSync {
  const target = dbPath ?? path.join(process.cwd(), 'data', 'webhub.db');
  if (target !== ':memory:') {
    fs.mkdirSync(path.dirname(target), { recursive: true });
  }
  const db = new DatabaseSync(target);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  migrateDatabase(db);
  return db;
}

export function migrateDatabase(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS site_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      site_name TEXT NOT NULL,
      tagline TEXT NOT NULL DEFAULT '',
      favicon TEXT NOT NULL DEFAULT '',
      base_url TEXT NOT NULL DEFAULT '',
      theme_json TEXT NOT NULL,
      nav_json TEXT NOT NULL,
      motion_json TEXT NOT NULL,
      footer_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pages (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      og_image TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'draft',
      blocks_json TEXT NOT NULL DEFAULT '[]',
      published_blocks_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      url TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      width INTEGER NOT NULL DEFAULT 0,
      height INTEGER NOT NULL DEFAULT 0,
      alt_text TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);
}

export function seedDatabase(db: DatabaseSync): void {
  const existingConfig = db.prepare('SELECT id FROM site_config WHERE id = 1').get();
  if (!existingConfig) {
    const cfg = createDefaultSiteConfig();
    db.prepare(
      `INSERT INTO site_config
        (id, site_name, tagline, favicon, base_url, theme_json, nav_json, motion_json, footer_json, updated_at)
       VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      cfg.siteName,
      cfg.tagline,
      cfg.favicon,
      cfg.baseUrl,
      JSON.stringify(cfg.theme),
      JSON.stringify(cfg.nav),
      JSON.stringify(cfg.motion),
      JSON.stringify(cfg.footer),
      cfg.updatedAt
    );
  }

  const existingHome = db.prepare('SELECT id FROM pages WHERE slug = ?').get('');
  if (!existingHome) {
    const home = createDefaultHomePage();
    db.prepare(
      `INSERT INTO pages
        (id, slug, title, description, og_image, status, blocks_json, published_blocks_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      home.id,
      home.slug,
      home.title,
      home.description,
      home.ogImage,
      home.status,
      JSON.stringify(home.blocks),
      JSON.stringify(home.publishedBlocks),
      home.updatedAt
    );
  }
}

let singletonDb: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (!singletonDb) {
    singletonDb = createDatabase();
    seedDatabase(singletonDb);
  }
  return singletonDb;
}

function rowToSiteConfig(row: Record<string, unknown>): SiteConfig {
  return SiteConfigSchema.parse({
    siteName: row.site_name,
    tagline: row.tagline,
    favicon: row.favicon,
    baseUrl: row.base_url,
    theme: ThemeConfigSchema.parse(JSON.parse(String(row.theme_json))),
    nav: NavConfigSchema.parse(JSON.parse(String(row.nav_json))),
    motion: MotionConfigSchema.parse(JSON.parse(String(row.motion_json))),
    footer: FooterConfigSchema.parse(JSON.parse(String(row.footer_json))),
    updatedAt: row.updated_at,
  });
}

function rowToPageRecord(row: Record<string, unknown>): PageRecord {
  return PageRecordSchema.parse({
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    ogImage: row.og_image,
    status: row.status,
    blocks: BlockInstanceSchema.array().parse(JSON.parse(String(row.blocks_json))),
    publishedBlocks: BlockInstanceSchema.array().parse(
      JSON.parse(String(row.published_blocks_json))
    ),
    updatedAt: row.updated_at,
  });
}

function rowToMediaItem(row: Record<string, unknown>): MediaItem {
  return MediaItemSchema.parse({
    id: row.id,
    filename: row.filename,
    url: row.url,
    mimeType: row.mime_type,
    width: row.width,
    height: row.height,
    altText: row.alt_text,
    createdAt: row.created_at,
  });
}

export function getSiteConfigDb(db: DatabaseSync): SiteConfig {
  const row = db.prepare('SELECT * FROM site_config WHERE id = 1').get() as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    seedDatabase(db);
    return getSiteConfigDb(db);
  }
  return rowToSiteConfig(row);
}

export function saveSiteConfigDb(db: DatabaseSync, input: SiteConfig): SiteConfig {
  const next = SiteConfigSchema.parse({
    ...input,
    updatedAt: new Date().toISOString(),
  });
  db.prepare(
    `UPDATE site_config
     SET site_name = ?, tagline = ?, favicon = ?, base_url = ?,
         theme_json = ?, nav_json = ?, motion_json = ?, footer_json = ?, updated_at = ?
     WHERE id = 1`
  ).run(
    next.siteName,
    next.tagline,
    next.favicon,
    next.baseUrl,
    JSON.stringify(next.theme),
    JSON.stringify(next.nav),
    JSON.stringify(next.motion),
    JSON.stringify(next.footer),
    next.updatedAt
  );
  return next;
}

export function listPagesDb(db: DatabaseSync): PageRecord[] {
  const rows = db
    .prepare('SELECT * FROM pages ORDER BY CASE WHEN slug = \'\' THEN 0 ELSE 1 END, updated_at DESC')
    .all() as Record<string, unknown>[];
  return rows.map(rowToPageRecord);
}

export function getPageByIdDb(db: DatabaseSync, id: string): PageRecord | null {
  const row = db.prepare('SELECT * FROM pages WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? rowToPageRecord(row) : null;
}

export function getPageBySlugDb(db: DatabaseSync, slug: string): PageRecord | null {
  const row = db.prepare('SELECT * FROM pages WHERE slug = ?').get(slug) as
    | Record<string, unknown>
    | undefined;
  return row ? rowToPageRecord(row) : null;
}

export function savePageDb(db: DatabaseSync, raw: PageInput): PageRecord {
  const input = PageInputSchema.parse(raw);
  const now = new Date().toISOString();
  const id = input.id ?? `page-${crypto.randomUUID().slice(0, 8)}`;
  const slugConflict = getPageBySlugDb(db, input.slug);
  if (slugConflict && slugConflict.id !== id) {
    throw new DuplicateSlugError(input.slug);
  }
  const existing = getPageByIdDb(db, id);
  const publishedBlocks = input.publishedBlocks ?? existing?.publishedBlocks ?? [];

  if (existing) {
    db.prepare(
      `UPDATE pages
       SET slug = ?, title = ?, description = ?, og_image = ?, status = ?,
           blocks_json = ?, published_blocks_json = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      input.slug,
      input.title,
      input.description,
      input.ogImage,
      input.status,
      JSON.stringify(input.blocks),
      JSON.stringify(publishedBlocks),
      now,
      id
    );
  } else {
    db.prepare(
      `INSERT INTO pages
        (id, slug, title, description, og_image, status, blocks_json, published_blocks_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      input.slug,
      input.title,
      input.description,
      input.ogImage,
      input.status,
      JSON.stringify(input.blocks),
      JSON.stringify(publishedBlocks),
      now
    );
  }

  return getPageByIdDb(db, id)!;
}

export function publishPageDb(db: DatabaseSync, id: string): PageRecord | null {
  const existing = getPageByIdDb(db, id);
  if (!existing) return null;
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE pages SET status = 'published', published_blocks_json = blocks_json, updated_at = ? WHERE id = ?`
  ).run(now, id);
  return getPageByIdDb(db, id);
}

export function deletePageDb(db: DatabaseSync, id: string): boolean {
  const res = db.prepare('DELETE FROM pages WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

export function listMediaDb(db: DatabaseSync): MediaItem[] {
  const rows = db.prepare('SELECT * FROM media ORDER BY created_at DESC').all() as Record<
    string,
    unknown
  >[];
  return rows.map(rowToMediaItem);
}

export function createMediaDb(
  db: DatabaseSync,
  item: Omit<MediaItem, 'id' | 'createdAt'> & { id?: string }
): MediaItem {
  const next = MediaItemSchema.parse({
    ...item,
    id: item.id ?? `media-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
  });
  db.prepare(
    `INSERT INTO media (id, filename, url, mime_type, width, height, alt_text, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    next.id,
    next.filename,
    next.url,
    next.mimeType,
    next.width,
    next.height,
    next.altText,
    next.createdAt
  );
  return next;
}

export function getMediaByIdDb(db: DatabaseSync, id: string): MediaItem | null {
  const row = db.prepare('SELECT * FROM media WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  return row ? rowToMediaItem(row) : null;
}

export function deleteMediaDb(db: DatabaseSync, id: string): boolean {
  const res = db.prepare('DELETE FROM media WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

export function exportSnapshotFromDb(db: DatabaseSync): SiteSnapshot {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    config: getSiteConfigDb(db),
    pages: listPagesDb(db),
    media: listMediaDb(db),
  };
}
