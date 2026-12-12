import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/api-auth';
import { getDb, getSiteConfigDb, saveSiteConfigDb } from '@/lib/db';
import { revalidatePublicSite } from '@/lib/revalidate';
import { SiteConfigSchema } from '@/lib/schema/types';

export async function GET(req: NextRequest) {
  const auth = requireAdminSession(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(getSiteConfigDb(getDb()));
}

export async function PUT(req: NextRequest) {
  const auth = requireAdminSession(req);
  if (auth instanceof NextResponse) return auth;

  try {
    const parsed = SiteConfigSchema.parse(await req.json());
    const saved = saveSiteConfigDb(getDb(), parsed);
    revalidatePublicSite();
    return NextResponse.json(saved);
  } catch (err) {
    return NextResponse.json(
      { code: 'VALIDATION', message: err instanceof Error ? err.message : 'Configuración inválida' },
      { status: 400 }
    );
  }
}
