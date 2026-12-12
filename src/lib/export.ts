import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { exportSnapshotFromDb } from '@/lib/db';
import { SiteSnapshot, SiteSnapshotSchema } from '@/lib/schema/types';

export function exportDatabaseSnapshot(
  db: DatabaseSync,
  outputPath: string = path.join(process.cwd(), 'content', 'site-export.json')
): SiteSnapshot {
  const snapshot = SiteSnapshotSchema.parse(exportSnapshotFromDb(db));
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, JSON.stringify(snapshot, null, 2) + '\n', 'utf8');
  return snapshot;
}

export function syncUploadsDirectory(
  sourceDir: string,
  targetDir: string
): { copied: number } {
  if (!fs.existsSync(sourceDir)) {
    return { copied: 0 };
  }

  fs.mkdirSync(targetDir, { recursive: true });
  const entries = fs.readdirSync(sourceDir, { withFileTypes: true });
  let copied = 0;

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const src = path.join(sourceDir, entry.name);
    const dst = path.join(targetDir, entry.name);
    if (entry.isFile()) {
      fs.copyFileSync(src, dst);
      copied += 1;
    } else if (entry.isDirectory()) {
      copied += syncUploadsDirectory(src, dst).copied;
    }
  }

  return { copied };
}

export function validateSnapshotFile(filePath: string): SiteSnapshot {
  if (!fs.existsSync(filePath)) {
    throw new Error(`No existe el snapshot en ${filePath}`);
  }
  const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  return SiteSnapshotSchema.parse(raw);
}
