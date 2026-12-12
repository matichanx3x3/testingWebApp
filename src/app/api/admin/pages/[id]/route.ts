import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/api-auth';
import {
  deletePageDb,
  DuplicateSlugError,
  getDb,
  getPageByIdDb,
  publishPageDb,
  savePageDb,
} from '@/lib/db';
import { revalidatePublicSite } from '@/lib/revalidate';
import { PageInputSchema } from '@/lib/schema/types';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAdminSession(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const page = getPageByIdDb(getDb(), id);
  if (!page) {
    return NextResponse.json({ code: 'NOT_FOUND', message: 'Página no encontrada' }, { status: 404 });
  }
  return NextResponse.json(page);
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAdminSession(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  try {
    const db = getDb();
    const previous = getPageByIdDb(db, id);
    const body = (await req.json()) as Record<string, unknown>;
    const parsed = PageInputSchema.parse({ ...body, id });
    const saved = savePageDb(db, parsed);
    revalidatePublicSite(
      previous && previous.slug !== saved.slug ? [previous.slug, saved.slug] : [saved.slug]
    );
    return NextResponse.json(saved);
  } catch (err) {
    if (err instanceof DuplicateSlugError) {
      return NextResponse.json({ code: 'CONFLICT', message: err.message }, { status: 409 });
    }
    return NextResponse.json(
      { code: 'VALIDATION', message: err instanceof Error ? err.message : 'Página inválida' },
      { status: 400 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAdminSession(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const published = publishPageDb(getDb(), id);
  if (!published) {
    return NextResponse.json({ code: 'NOT_FOUND', message: 'Página no encontrada' }, { status: 404 });
  }
  revalidatePublicSite([published.slug]);
  return NextResponse.json(published);
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = requireAdminSession(req);
  if (auth instanceof NextResponse) return auth;

  const { id } = await context.params;
  const db = getDb();
  const existing = getPageByIdDb(db, id);
  const deleted = deletePageDb(db, id);
  if (!deleted) {
    return NextResponse.json({ code: 'NOT_FOUND', message: 'Página no encontrada' }, { status: 404 });
  }
  revalidatePublicSite(existing ? [existing.slug] : []);
  return new NextResponse(null, { status: 204 });
}
