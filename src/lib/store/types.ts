import type {
  MediaItem,
  PageInput,
  PageRecord,
  SiteConfig,
  SiteSnapshot,
} from '@/lib/schema/types';

export type StoreErrorCode =
  | 'UNAUTHORIZED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'VALIDATION'
  | 'NETWORK'
  | 'UNKNOWN';

export class StoreError extends Error {
  readonly code: StoreErrorCode;
  readonly status?: number;

  constructor(code: StoreErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'StoreError';
    this.code = code;
    this.status = status;
  }
}

export interface ContentStore {
  readonly mode: 'server' | 'github';
  getConfig(): Promise<SiteConfig>;
  saveConfig(config: SiteConfig): Promise<SiteConfig>;
  listPages(): Promise<PageRecord[]>;
  getPageBySlug(slug: string): Promise<PageRecord | null>;
  savePage(page: PageInput): Promise<PageRecord>;
  publishPage(id: string): Promise<PageRecord>;
  deletePage(id: string): Promise<void>;
  listMedia(): Promise<MediaItem[]>;
  uploadMedia(file: File, altText?: string): Promise<MediaItem>;
  deleteMedia(id: string): Promise<void>;
  exportSnapshot(): Promise<SiteSnapshot>;
}
