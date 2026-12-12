import type { Metadata } from 'next';
import { getPublicSiteConfig, getPublishedPageBySlug } from '@/lib/content';
import { BlockRenderer } from '@/components/renderer/BlockRenderer';

export function generateMetadata(): Metadata {
  const config = getPublicSiteConfig();
  const page = getPublishedPageBySlug('');
  const title = page ? `${page.title} — ${config.siteName}` : config.siteName;
  const description = page?.description || config.tagline;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      ...(page?.ogImage ? { images: [{ url: page.ogImage }] } : {}),
    },
  };
}

export default function HomePage() {
  const page = getPublishedPageBySlug('');

  if (!page) {
    return (
      <section className="py-24">
        <div className="wh-container">
          <h1 className="text-3xl tracking-tight">Sin portada publicada</h1>
          <p className="mt-3 text-base" style={{ color: 'var(--wh-text-secondary)' }}>
            Publica la página inicial desde el panel de administración.
          </p>
        </div>
      </section>
    );
  }

  return <BlockRenderer blocks={page.publishedBlocks} />;
}
