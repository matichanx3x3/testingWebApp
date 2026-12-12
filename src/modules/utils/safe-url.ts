const SAFE_PROTOCOL_RE = /^(https?:|mailto:|tel:)/i;
const VIDEO_EXT_RE = /\.(mp4|webm|ogg)(\?.*)?$/i;
const YOUTUBE_ID_RE = /^[a-zA-Z0-9_-]{6,20}$/;
const VIMEO_ID_RE = /^\d{4,15}$/;

export function getBasePath(rawBasePath = process.env.NEXT_PUBLIC_BASE_PATH): string {
  const trimmed = (rawBasePath ?? '').trim();
  if (!trimmed || trimmed === '/') return '';
  return `/${trimmed.replace(/^\/+|\/+$/g, '')}`;
}

export function withBasePath(pathOrUrl: string, rawBasePath?: string): string {
  if (!pathOrUrl) return pathOrUrl;
  const trimmed = pathOrUrl.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return trimmed;
  }
  const basePath = getBasePath(rawBasePath);
  if (!basePath) return trimmed;
  if (trimmed === basePath || trimmed.startsWith(`${basePath}/`) || trimmed.startsWith(`${basePath}?`)) {
    return trimmed;
  }
  if (trimmed === '/') {
    return `${basePath}/`;
  }
  return `${basePath}${trimmed}`;
}

export function isSafeHrefValue(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (trimmed.startsWith('#')) return true;
  try {
    const parsed = new URL(trimmed);
    return SAFE_PROTOCOL_RE.test(parsed.protocol);
  } catch {
    return false;
  }
}

export function sanitizeHref(raw: unknown, fallback = '#', rawBasePath?: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return withBasePath(trimmed, rawBasePath);
  }
  if (trimmed.startsWith('#')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (SAFE_PROTOCOL_RE.test(parsed.protocol)) {
      return trimmed;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function resolveEmbedSource(
  raw: unknown,
  rawBasePath?: string
): { kind: 'video' | 'iframe'; src: string } | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    if (VIDEO_EXT_RE.test(trimmed)) {
      return { kind: 'video', src: withBasePath(trimmed, rawBasePath) };
    }
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  if (VIDEO_EXT_RE.test(parsed.pathname)) {
    return { kind: 'video', src: parsed.toString() };
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

  // YouTube
  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
    if (parsed.pathname === '/watch') {
      const id = parsed.searchParams.get('v') ?? '';
      if (YOUTUBE_ID_RE.test(id)) {
        return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}` };
      }
    }
    const embedMatch = parsed.pathname.match(/^\/(?:embed|shorts)\/([a-zA-Z0-9_-]{6,20})/);
    if (embedMatch && YOUTUBE_ID_RE.test(embedMatch[1])) {
      return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${embedMatch[1]}` };
    }
  }

  if (host === 'youtu.be') {
    const id = parsed.pathname.replace(/^\//, '').split('/')[0] ?? '';
    if (YOUTUBE_ID_RE.test(id)) {
      return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}` };
    }
  }

  // Vimeo
  if (host === 'vimeo.com') {
    const id = parsed.pathname.replace(/^\//, '').split('/')[0] ?? '';
    if (VIMEO_ID_RE.test(id)) {
      return { kind: 'iframe', src: `https://player.vimeo.com/video/${id}` };
    }
  }

  if (host === 'player.vimeo.com') {
    const vimeoMatch = parsed.pathname.match(/^\/video\/(\d{4,15})/);
    if (vimeoMatch && VIMEO_ID_RE.test(vimeoMatch[1])) {
      return { kind: 'iframe', src: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
    }
  }

  if (parsed.protocol === 'https:') {
    return { kind: 'iframe', src: parsed.toString() };
  }

  return null;
}
