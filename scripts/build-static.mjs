import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { exportSnapshotFromLocalDb } from './export-snapshot.mjs';

const rootDir = process.cwd();
const fromDb = process.argv.includes('--from-db');

if (fromDb) {
  exportSnapshotFromLocalDb(rootDir);
}

const snapshotPath = path.join(rootDir, 'content', 'site-export.json');
if (!fs.existsSync(snapshotPath)) {
  console.error('[webhub] Error: falta content/site-export.json para compilar el sitio estático.');
  process.exit(1);
}

let parsedSnapshot;
try {
  parsedSnapshot = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'));
} catch (err) {
  console.error('[webhub] Error: content/site-export.json no es un JSON válido.', err);
  process.exit(1);
}

if (parsedSnapshot?.version !== 1 || !Array.isArray(parsedSnapshot?.pages)) {
  console.error('[webhub] Error: content/site-export.json no cumple el formato v1.');
  process.exit(1);
}

const stashDir = path.join(rootDir, '.webhub-static-stash');
const apiDir = path.join(rootDir, 'src', 'app', 'api');
const stashedApiDir = path.join(stashDir, 'api');
const middlewareFile = path.join(rootDir, 'src', 'middleware.ts');
const stashedMiddlewareFile = path.join(stashDir, 'middleware.ts');

let movedApi = false;
let movedMiddleware = false;
let restored = false;

export function restoreServerRoutes() {
  if (restored) return;
  restored = true;
  try {
    if (movedApi && fs.existsSync(stashedApiDir) && !fs.existsSync(apiDir)) {
      fs.renameSync(stashedApiDir, apiDir);
    }
    if (
      movedMiddleware &&
      fs.existsSync(stashedMiddlewareFile) &&
      !fs.existsSync(middlewareFile)
    ) {
      fs.renameSync(stashedMiddlewareFile, middlewareFile);
    }
    if (fs.existsSync(stashDir)) {
      fs.rmSync(stashDir, { recursive: true, force: true });
    }
  } catch (err) {
    console.error('[webhub] CRÍTICO: error restaurando rutas de servidor:', err);
    process.exitCode = 1;
  }
}

process.on('exit', restoreServerRoutes);

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    restoreServerRoutes();
    process.exit(130);
  });
}

try {
  // Limpiar .next y out para evitar referencias obsoletas en .next/types
  fs.rmSync(path.join(rootDir, '.next'), { recursive: true, force: true });
  fs.rmSync(path.join(rootDir, 'out'), { recursive: true, force: true });

  fs.mkdirSync(stashDir, { recursive: true });
  if (fs.existsSync(apiDir)) {
    fs.renameSync(apiDir, stashedApiDir);
    movedApi = true;
  }
  if (fs.existsSync(middlewareFile)) {
    fs.renameSync(middlewareFile, stashedMiddlewareFile);
    movedMiddleware = true;
  }

  const nextBin = path.join(rootDir, 'node_modules', 'next', 'dist', 'bin', 'next');
  const result = spawnSync(process.execPath, [nextBin, 'build'], {
    cwd: rootDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      STATIC_EXPORT: 'true',
      NEXT_PUBLIC_DEPLOY_MODE: process.env.NEXT_PUBLIC_DEPLOY_MODE || 'github',
    },
  });

  if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
    throw new Error(`next build finalizó con código ${result.status ?? 1}`);
  }

  const outDir = path.join(rootDir, 'out');
  fs.writeFileSync(path.join(outDir, '.nojekyll'), '', 'utf8');

  const requiredFiles = [
    'index.html',
    'admin/index.html',
    'admin/editor/index.html',
    'admin/media/index.html',
    'admin/settings/index.html',
    'admin/login/index.html',
    '.nojekyll',
  ];

  for (const rel of requiredFiles) {
    if (!fs.existsSync(path.join(outDir, rel))) {
      throw new Error(`Falta artefacto esperado en build estático: out/${rel}`);
    }
  }

  if (fs.existsSync(path.join(outDir, 'api'))) {
    throw new Error('out/api no debería existir en el build estático.');
  }

  console.log('[webhub] Build estático completado en out/ (incluye /admin, sin /api).');
} catch (err) {
  console.error('[webhub] Error durante el build estático:', err instanceof Error ? err.message : err);
  if (!process.exitCode) {
    process.exitCode = 1;
  }
} finally {
  restoreServerRoutes();
}
