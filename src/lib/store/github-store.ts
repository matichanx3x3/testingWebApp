import {
  sanitizeMediaFilename,
  validateMediaUpload,
} from '@/lib/media-validation';
import {
  MediaItem,
  MediaItemSchema,
  PageInput,
  PageInputSchema,
  PageRecord,
  SiteConfig,
  SiteConfigSchema,
  SiteSnapshot,
  SiteSnapshotSchema,
} from '@/lib/schema/types';
import { ContentStore, StoreError } from './types';

export interface GitHubStoreOptions {
  repo: string; // "owner/repo"
  branch?: string;
  snapshotPath?: string;
  uploadsDir?: string;
  getToken: () => string | null;
  fetchImpl?: typeof fetch;
}

const GITHUB_API = 'https://api.github.com';
const PAT_STORAGE_KEY = 'webhub_gh_pat';
let memoryPatFallback: string | null = null;

function safeStorage(kind: 'sessionStorage' | 'localStorage'): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    const store = window[kind];
    if (store && typeof store.getItem === 'function' && typeof store.setItem === 'function') {
      return store;
    }
  } catch {
    // almacenamiento bloqueado
  }
  return null;
}

export function getStoredGitHubToken(): string | null {
  if (typeof window === 'undefined') return null;
  return (
    safeStorage('sessionStorage')?.getItem(PAT_STORAGE_KEY) ??
    safeStorage('localStorage')?.getItem(PAT_STORAGE_KEY) ??
    memoryPatFallback
  );
}

export function setStoredGitHubToken(token: string, persist = false): void {
  if (typeof window === 'undefined') return;
  memoryPatFallback = token;
  safeStorage('sessionStorage')?.removeItem(PAT_STORAGE_KEY);
  safeStorage('localStorage')?.removeItem(PAT_STORAGE_KEY);
  safeStorage(persist ? 'localStorage' : 'sessionStorage')?.setItem(PAT_STORAGE_KEY, token);
}

export function clearStoredGitHubToken(): void {
  if (typeof window === 'undefined') return;
  memoryPatFallback = null;
  safeStorage('sessionStorage')?.removeItem(PAT_STORAGE_KEY);
  safeStorage('localStorage')?.removeItem(PAT_STORAGE_KEY);
}

function encodeBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  return bytesToBase64(bytes);
}

function decodeBase64Utf8(base64: string): string {
  const clean = base64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function maybeOptimizeImageInBrowser(
  file: File,
  fallbackMimeType: string
): Promise<{ bytes: Uint8Array; filename: string; mimeType: string; width: number; height: number }> {
  const fallback = async () => ({
    bytes: new Uint8Array(await file.arrayBuffer()),
    filename: file.name,
    mimeType: fallbackMimeType,
    width: 0,
    height: 0,
  });

  if (
    typeof window === 'undefined' ||
    typeof createImageBitmap !== 'function' ||
    !fallbackMimeType.startsWith('image/')
  ) {
    return fallback();
  }

  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 2000;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return fallback();
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', 0.85)
    );
    if (!blob) return fallback();
    const base = file.name.replace(/\.[^.]+$/, '');
    return {
      bytes: new Uint8Array(await blob.arrayBuffer()),
      filename: `${base}.webp`,
      mimeType: 'image/webp',
      width,
      height,
    };
  } catch {
    return fallback();
  }
}

export class GitHubStore implements ContentStore {
  readonly mode = 'github' as const;
  private readonly repo: string;
  private readonly branch: string;
  private readonly snapshotPath: string;
  private readonly uploadsDir: string;
  private readonly getToken: () => string | null;
  private readonly fetchImpl: typeof fetch;
  private lastSha: string | null = null;
  private lastSnapshot: SiteSnapshot | null = null;

  constructor(options: GitHubStoreOptions) {
    this.repo = options.repo;
    this.branch = options.branch ?? 'main';
    this.snapshotPath = options.snapshotPath ?? 'content/site-export.json';
    this.uploadsDir = options.uploadsDir ?? 'public/uploads';
    this.getToken = options.getToken;
    const customFetch = options.fetchImpl;
    this.fetchImpl = customFetch
      ? (input, init) => customFetch(input, init)
      : (input, init) => fetch(input, init);
  }

  private headers(requireAuth: boolean): Record<string, string> {
    const token = this.getToken();
    if (requireAuth && !token) {
      throw new StoreError(
        'UNAUTHORIZED',
        'Falta el Fine-Grained PAT de GitHub para guardar cambios'
      );
    }
    return {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  private async loadSnapshot(): Promise<{ snapshot: SiteSnapshot; sha: string }> {
    const url = `${GITHUB_API}/repos/${this.repo}/contents/${this.snapshotPath}?ref=${encodeURIComponent(this.branch)}`;
    const headers = this.headers(false);
    let res: Response;
    try {
      res = await this.fetchImpl(url, { headers, cache: 'no-store' });
    } catch {
      throw new StoreError('NETWORK', 'No se pudo conectar con GitHub API');
    }

    if (res.status === 401 || res.status === 403) {
      throw new StoreError('UNAUTHORIZED', 'Token de GitHub inválido o sin permisos', res.status);
    }
    if (res.status === 404) {
      throw new StoreError('NOT_FOUND', `No existe ${this.snapshotPath} en ${this.repo}`, 404);
    }
    if (!res.ok) {
      throw new StoreError('UNKNOWN', `GitHub API respondió HTTP ${res.status}`, res.status);
    }

    const data = (await res.json()) as { content: string; sha: string };
    const snapshot = SiteSnapshotSchema.parse(JSON.parse(decodeBase64Utf8(data.content)));
    this.lastSha = data.sha;
    this.lastSnapshot = snapshot;
    return { snapshot, sha: data.sha };
  }

  private async getBaseSnapshot(): Promise<SiteSnapshot> {
    if (this.lastSnapshot && this.lastSha) {
      return this.lastSnapshot;
    }
    const { snapshot } = await this.loadSnapshot();
    return snapshot;
  }

  private async commitSnapshot(snapshot: SiteSnapshot, message: string): Promise<SiteSnapshot> {
    const next: SiteSnapshot = SiteSnapshotSchema.parse({
      ...snapshot,
      exportedAt: new Date().toISOString(),
    });
    const url = `${GITHUB_API}/repos/${this.repo}/contents/${this.snapshotPath}`;
    const headers = {
      ...this.headers(true),
      'Content-Type': 'application/json',
    };
    let res: Response;
    try {
      res = await this.fetchImpl(url, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message,
          content: encodeBase64Utf8(JSON.stringify(next, null, 2) + '\n'),
          branch: this.branch,
          ...(this.lastSha ? { sha: this.lastSha } : {}),
        }),
      });
    } catch {
      throw new StoreError('NETWORK', 'No se pudo publicar en GitHub API');
    }

    if (res.status === 401 || res.status === 403) {
      throw new StoreError(
        'UNAUTHORIZED',
        'Token de GitHub inválido o sin permiso Contents: Read & Write',
        res.status
      );
    }
    if (res.status === 409) {
      this.lastSha = null;
      this.lastSnapshot = null;
      throw new StoreError(
        'CONFLICT',
        'El contenido cambió en GitHub desde tu última lectura. Recarga antes de guardar.',
        409
      );
    }
    if (!res.ok) {
      throw new StoreError('UNKNOWN', `Error al guardar en GitHub (HTTP ${res.status})`, res.status);
    }

    const result = (await res.json()) as { content?: { sha?: string } };
    if (result.content?.sha) {
      this.lastSha = result.content.sha;
    }
    this.lastSnapshot = next;
    return next;
  }

  async getConfig(): Promise<SiteConfig> {
    const { snapshot } = await this.loadSnapshot();
    return snapshot.config;
  }

  async saveConfig(config: SiteConfig): Promise<SiteConfig> {
    this.headers(true);
    const snapshot = await this.getBaseSnapshot();
    const nextConfig = SiteConfigSchema.parse({
      ...config,
      updatedAt: new Date().toISOString(),
    });
    const saved = await this.commitSnapshot(
      { ...snapshot, config: nextConfig },
      'chore(webhub): actualizar configuración del sitio'
    );
    return saved.config;
  }

  async listPages(): Promise<PageRecord[]> {
    const { snapshot } = await this.loadSnapshot();
    return snapshot.pages;
  }

  async getPageBySlug(slug: string): Promise<PageRecord | null> {
    const pages = await this.listPages();
    return pages.find((p) => p.slug === slug) ?? null;
  }

  async savePage(raw: PageInput): Promise<PageRecord> {
    this.headers(true);
    const input = PageInputSchema.parse(raw);
    const snapshot = await this.getBaseSnapshot();
    const now = new Date().toISOString();
    const id = input.id ?? `page-${crypto.randomUUID().slice(0, 8)}`;

    const slugConflict = snapshot.pages.find((p) => p.slug === input.slug && p.id !== id);
    if (slugConflict) {
      throw new StoreError(
        'CONFLICT',
        input.slug === ''
          ? 'Ya existe una página de inicio (slug vacío)'
          : `Ya existe una página con la ruta "/${input.slug}"`,
        409
      );
    }

    const existing = snapshot.pages.find((p) => p.id === id);

    const nextPage: PageRecord = {
      id,
      slug: input.slug,
      title: input.title,
      description: input.description,
      ogImage: input.ogImage,
      status: input.status,
      blocks: input.blocks,
      publishedBlocks: input.publishedBlocks ?? existing?.publishedBlocks ?? [],
      updatedAt: now,
    };

    const pages = existing
      ? snapshot.pages.map((p) => (p.id === id ? nextPage : p))
      : [...snapshot.pages, nextPage];

    await this.commitSnapshot(
      { ...snapshot, pages },
      `content(webhub): guardar página "${nextPage.title}"`
    );
    return nextPage;
  }

  async publishPage(id: string): Promise<PageRecord> {
    this.headers(true);
    const snapshot = await this.getBaseSnapshot();
    const existing = snapshot.pages.find((p) => p.id === id);
    if (!existing) {
      throw new StoreError('NOT_FOUND', `Página ${id} no encontrada`, 404);
    }
    const nextPage: PageRecord = {
      ...existing,
      status: 'published',
      publishedBlocks: existing.blocks,
      updatedAt: new Date().toISOString(),
    };
    const pages = snapshot.pages.map((p) => (p.id === id ? nextPage : p));
    await this.commitSnapshot(
      { ...snapshot, pages },
      `content(webhub): publicar página "${nextPage.title}"`
    );
    return nextPage;
  }

  async deletePage(id: string): Promise<void> {
    this.headers(true);
    const snapshot = await this.getBaseSnapshot();
    const pages = snapshot.pages.filter((p) => p.id !== id);
    await this.commitSnapshot({ ...snapshot, pages }, `content(webhub): eliminar página ${id}`);
  }

  async listMedia(): Promise<MediaItem[]> {
    const { snapshot } = await this.loadSnapshot();
    return snapshot.media;
  }

  async uploadMedia(file: File, altText = ''): Promise<MediaItem> {
    this.headers(true);
    const validation = validateMediaUpload({
      name: file.name,
      type: file.type,
      size: file.size,
    });
    if (!validation.ok) {
      throw new StoreError('VALIDATION', validation.message, 400);
    }

    const prepared = await maybeOptimizeImageInBrowser(file, validation.mimeType);
    const cleanPrepared = prepared.filename
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .replace(/^-+/, '')
      .replace(/\.{2,}/g, '.');
    const safeName = `${Date.now()}-${cleanPrepared}`;
    const repoFilePath = `${this.uploadsDir}/${safeName}`;
    const url = `${GITHUB_API}/repos/${this.repo}/contents/${repoFilePath}`;
    const headers = {
      ...this.headers(true),
      'Content-Type': 'application/json',
    };

    let res: Response;
    try {
      res = await this.fetchImpl(url, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message: `media(webhub): subir ${safeName}`,
          content: bytesToBase64(prepared.bytes),
          branch: this.branch,
        }),
      });
    } catch {
      throw new StoreError('NETWORK', 'No se pudo subir el archivo a GitHub');
    }

    if (!res.ok) {
      throw new StoreError(
        res.status === 401 || res.status === 403 ? 'UNAUTHORIZED' : 'UNKNOWN',
        `Error al subir archivo a GitHub (HTTP ${res.status})`,
        res.status
      );
    }

    const item = MediaItemSchema.parse({
      id: `media-${crypto.randomUUID().slice(0, 8)}`,
      filename: safeName,
      url: `/uploads/${safeName}`,
      mimeType: prepared.mimeType,
      width: prepared.width,
      height: prepared.height,
      altText: altText.slice(0, 240),
      createdAt: new Date().toISOString(),
    });

    // El commit del archivo en uploads avanzó la rama, pero el sha del blob site-export.json no cambia;
    // aseguramos snapshot base si aún no se había leído.
    const snapshot = await this.getBaseSnapshot();
    await this.commitSnapshot(
      { ...snapshot, media: [item, ...snapshot.media] },
      `media(webhub): registrar ${safeName}`
    );
    return item;
  }

  async deleteMedia(id: string): Promise<void> {
    this.headers(true);
    const snapshot = await this.getBaseSnapshot();
    const target = snapshot.media.find((m) => m.id === id);
    const cleanFile = target ? sanitizeMediaFilename(target.filename) : null;

    if (cleanFile) {
      const fileUrl = `${GITHUB_API}/repos/${this.repo}/contents/${this.uploadsDir}/${encodeURIComponent(cleanFile)}`;
      try {
        const metaRes = await this.fetchImpl(
          `${fileUrl}?ref=${encodeURIComponent(this.branch)}`,
          { headers: this.headers(true), cache: 'no-store' }
        );
        if (metaRes.ok) {
          const meta = (await metaRes.json()) as { sha?: string };
          if (meta.sha) {
            await this.fetchImpl(fileUrl, {
              method: 'DELETE',
              headers: {
                ...this.headers(true),
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                message: `media(webhub): eliminar archivo ${cleanFile}`,
                sha: meta.sha,
                branch: this.branch,
              }),
            });
          }
        }
      } catch {
        // continuar con la limpieza del registro en snapshot aunque el archivo ya no exista
      }
    }

    const media = snapshot.media.filter((m) => m.id !== id);
    await this.commitSnapshot({ ...snapshot, media }, `media(webhub): eliminar registro ${id}`);
  }

  async exportSnapshot(): Promise<SiteSnapshot> {
    const { snapshot } = await this.loadSnapshot();
    return snapshot;
  }
}
