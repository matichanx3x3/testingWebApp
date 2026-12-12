import {
  MediaItem,
  MediaItemSchema,
  PageInput,
  PageRecord,
  PageRecordSchema,
  SiteConfig,
  SiteConfigSchema,
  SiteSnapshot,
  SiteSnapshotSchema,
} from '@/lib/schema/types';
import { ContentStore, StoreError, StoreErrorCode } from './types';
import { withBasePath } from '@/modules/utils/safe-url';

function statusToCode(status: number): StoreErrorCode {
  if (status === 401 || status === 403) return 'UNAUTHORIZED';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status === 400 || status === 422) return 'VALIDATION';
  return 'UNKNOWN';
}

export class ApiStore implements ContentStore {
  readonly mode = 'server' as const;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(baseUrl = '', fetchImpl?: typeof fetch) {
    this.baseUrl = baseUrl;
    this.fetchImpl = fetchImpl
      ? (input, init) => fetchImpl(input, init)
      : (input, init) => fetch(input, init);
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    let res: Response;
    const resolvedPath = this.baseUrl ? `${this.baseUrl}${path}` : withBasePath(path);
    try {
      res = await this.fetchImpl(resolvedPath, {
        credentials: 'same-origin',
        ...init,
      });
    } catch {
      throw new StoreError('NETWORK', 'No se pudo conectar con el servidor');
    }

    if (!res.ok) {
      let message = `Error HTTP ${res.status}`;
      try {
        const body = (await res.json()) as { message?: string };
        if (body.message) message = body.message;
      } catch {
        // cuerpo no JSON
      }
      throw new StoreError(statusToCode(res.status), message, res.status);
    }

    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }

  async getConfig(): Promise<SiteConfig> {
    return SiteConfigSchema.parse(await this.request('/api/admin/config'));
  }

  async saveConfig(config: SiteConfig): Promise<SiteConfig> {
    return SiteConfigSchema.parse(
      await this.request('/api/admin/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      })
    );
  }

  async listPages(): Promise<PageRecord[]> {
    return PageRecordSchema.array().parse(await this.request('/api/admin/pages'));
  }

  async getPageBySlug(slug: string): Promise<PageRecord | null> {
    const pages = await this.listPages();
    return pages.find((p) => p.slug === slug) ?? null;
  }

  async savePage(page: PageInput): Promise<PageRecord> {
    const isUpdate = Boolean(page.id);
    const url = isUpdate ? `/api/admin/pages/${encodeURIComponent(page.id!)}` : '/api/admin/pages';
    return PageRecordSchema.parse(
      await this.request(url, {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(page),
      })
    );
  }

  async publishPage(id: string): Promise<PageRecord> {
    return PageRecordSchema.parse(
      await this.request(`/api/admin/pages/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'publish' }),
      })
    );
  }

  async deletePage(id: string): Promise<void> {
    await this.request(`/api/admin/pages/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  async listMedia(): Promise<MediaItem[]> {
    return MediaItemSchema.array().parse(await this.request('/api/admin/media'));
  }

  async uploadMedia(file: File, altText = ''): Promise<MediaItem> {
    const form = new FormData();
    form.append('file', file);
    form.append('altText', altText);
    return MediaItemSchema.parse(
      await this.request('/api/admin/media', {
        method: 'POST',
        body: form,
      })
    );
  }

  async deleteMedia(id: string): Promise<void> {
    await this.request(`/api/admin/media?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  async exportSnapshot(): Promise<SiteSnapshot> {
    return SiteSnapshotSchema.parse(await this.request('/api/admin/export'));
  }
}
