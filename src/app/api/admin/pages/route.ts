import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/api-auth';
import { DuplicateSlugError, getDb, listPagesDb, savePageDb } from '@/lib/db';
import { revalidatePublicSite } from '@/lib/revalidate';
import { PageInputSchema } from '@/lib/schema/types';

export async function GET(req: NextRequest) {
  const auth = requireAdminSession(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(listPagesDb(getDb()));
}

export async function POST(req: NextRequest) {
  const auth = requireAdminSession(req);
  if (auth instanceof NextResponse) return auth;

  try {
    const parsed = PageInputSchema.parse(await req.json());
    const created = savePageDb(getDb(), parsed);
    revalidatePublicSite([created.slug]);
    return NextResponse.json(created, { status: 201 });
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
