import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getPublicSiteConfig,
  getPublishedPageBySlug,
  getPublishedPages,
  isStaticContentMode,
} from '@/lib/content';
import { BlockRenderer } from '@/components/renderer/BlockRenderer';
import { withBasePath } from '@/modules/utils/safe-url';

const STATIC_PLACEHOLDER_SLUG = '_placeholder';

export function generateStaticParams(): { slug: string }[] {
  const subpages = getPublishedPages()
    .filter((p) => p.slug !== '')
    .map((p) => ({ slug: p.slug }));

  if (subpages.length === 0) {
    return [{ slug: STATIC_PLACEHOLDER_SLUG }];
  }
  return subpages;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const config = getPublicSiteConfig();
  const page = slug === STATIC_PLACEHOLDER_SLUG ? null : getPublishedPageBySlug(slug);

  if (!page) {
    return {
      title: `Página no encontrada — ${config.siteName}`,
      description: config.tagline,
    };
  }

  return {
    title: `${page.title} — ${config.siteName}`,
    description: page.description || config.tagline,
    openGraph: {
      title: `${page.title} — ${config.siteName}`,
      description: page.description || config.tagline,
      ...(page.ogImage ? { images: [{ url: page.ogImage }] } : {}),
    },
  };
}

export default async function PublicSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = slug === STATIC_PLACEHOLDER_SLUG ? null : getPublishedPageBySlug(slug);

  if (!page) {
    if (isStaticContentMode()) {
      return (
        <section className="py-24">
          <div className="wh-container">
            <h1 className="text-3xl tracking-tight">Página no encontrada</h1>
            <p className="mt-3 text-base" style={{ color: 'var(--wh-text-secondary)' }}>
              La ruta solicitada no tiene contenido publicado.
            </p>
            <a
              href={withBasePath('/')}
              className="wh-target mt-6 inline-flex items-center px-5 py-2.5 text-sm font-medium"
              style={{
                backgroundColor: 'var(--wh-accent)',
                color: 'var(--wh-accent-text)',
                borderRadius: 'var(--wh-radius-control)',
              }}
            >
              Volver al inicio
            </a>
          </div>
        </section>
      );
    }
    notFound();
  }

  return <BlockRenderer blocks={page.publishedBlocks} />;
}
