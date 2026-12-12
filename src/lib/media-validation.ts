export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export const EXTENSION_TO_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

export const ALLOWED_MEDIA_MIME_TYPES = new Set<string>(Object.values(EXTENSION_TO_MIME));

export function sanitizeMediaFilename(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('..')) {
    return null;
  }
  if (trimmed.startsWith('.')) {
    return null;
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function getExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  return idx >= 0 ? filename.slice(idx).toLowerCase() : '';
}

export function validateMediaUpload(input: {
  name: string;
  type?: string;
  size: number;
}): { ok: true; mimeType: string; safeName: string } | { ok: false; message: string } {
  if (input.size <= 0) {
    return { ok: false, message: 'El archivo está vacío' };
  }
  if (input.size > MAX_UPLOAD_BYTES) {
    return { ok: false, message: 'El archivo supera el límite de 10 MB' };
  }

  const ext = getExtension(input.name);
  const expectedMime = EXTENSION_TO_MIME[ext];
  if (!expectedMime) {
    return {
      ok: false,
      message:
        'Formato no permitido. Usa imágenes (JPG, PNG, WebP, GIF, AVIF) o vídeo (MP4, WebM).',
    };
  }

  const normalizedType = (input.type ?? '').trim().toLowerCase();
  if (
    normalizedType &&
    normalizedType !== 'application/octet-stream' &&
    !ALLOWED_MEDIA_MIME_TYPES.has(normalizedType)
  ) {
    return {
      ok: false,
      message:
        'Tipo MIME no permitido. Usa imágenes (JPG, PNG, WebP, GIF, AVIF) o vídeo (MP4, WebM).',
    };
  }

  const cleanOriginal = input.name
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/^-+/, '')
    .replace(/\.{2,}/g, '.');
  const safeName = `${Date.now()}-${cleanOriginal || `media${ext}`}`;

  return {
    ok: true,
    mimeType:
      normalizedType && ALLOWED_MEDIA_MIME_TYPES.has(normalizedType)
        ? normalizedType
        : expectedMime,
    safeName,
  };
}
