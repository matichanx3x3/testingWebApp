import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

function copyDirRecursive(srcDir, dstDir) {
  if (!fs.existsSync(srcDir)) return 0;
  fs.mkdirSync(dstDir, { recursive: true });
  let count = 0;
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const src = path.join(srcDir, entry.name);
    const dst = path.join(dstDir, entry.name);
    if (entry.isFile()) {
      fs.copyFileSync(src, dst);
      count += 1;
    } else if (entry.isDirectory()) {
      count += copyDirRecursive(src, dst);
    }
  }
  return count;
}

export function exportSnapshotFromLocalDb(rootDir = process.cwd()) {
  const dbPath = path.join(rootDir, 'data', 'webhub.db');
  const outPath = path.join(rootDir, 'content', 'site-export.json');

  if (!fs.existsSync(dbPath)) {
    console.log(
      '[webhub] No se encontró data/webhub.db; se mantiene content/site-export.json actual.'
    );
    return { exported: false, copiedMedia: 0 };
  }

  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const cfgRow = db.prepare('SELECT * FROM site_config WHERE id = 1').get();
    if (!cfgRow) {
      throw new Error('La tabla site_config no tiene registro inicial.');
    }

    const pageRows = db
      .prepare(
        "SELECT * FROM pages ORDER BY CASE WHEN slug = '' THEN 0 ELSE 1 END, updated_at DESC"
      )
      .all();
    const mediaRows = db
      .prepare('SELECT * FROM media ORDER BY created_at DESC')
      .all();

    const snapshot = {
      version: 1,
      exportedAt: new Date().toISOString(),
      config: {
        siteName: cfgRow.site_name,
        tagline: cfgRow.tagline,
        favicon: cfgRow.favicon,
        baseUrl: cfgRow.base_url,
        theme: JSON.parse(String(cfgRow.theme_json)),
        nav: JSON.parse(String(cfgRow.nav_json)),
        motion: JSON.parse(String(cfgRow.motion_json)),
        footer: JSON.parse(String(cfgRow.footer_json)),
        updatedAt: cfgRow.updated_at,
      },
      pages: pageRows.map((r) => ({
        id: r.id,
        slug: r.slug,
        title: r.title,
        description: r.description,
        ogImage: r.og_image,
        status: r.status,
        blocks: JSON.parse(String(r.blocks_json)),
        publishedBlocks: JSON.parse(String(r.published_blocks_json)),
        updatedAt: r.updated_at,
      })),
      media: mediaRows.map((m) => ({
        id: m.id,
        filename: m.filename,
        url: m.url,
        mimeType: m.mime_type,
        width: m.width,
        height: m.height,
        altText: m.alt_text,
        createdAt: m.created_at,
      })),
    };

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(snapshot, null, 2) + '\n', 'utf8');

    const copiedMedia = copyDirRecursive(
      path.join(rootDir, 'data', 'uploads'),
      path.join(rootDir, 'public', 'uploads')
    );

    console.log(
      `[webhub] Snapshot exportado a content/site-export.json (${snapshot.pages.length} páginas, ${copiedMedia} medios sincronizados).`
    );
    return { exported: true, copiedMedia };
  } finally {
    db.close();
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  exportSnapshotFromLocalDb();
}
