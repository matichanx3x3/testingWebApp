import fs from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/api-auth';
import { createMediaDb, deleteMediaDb, getDb, getMediaByIdDb, listMediaDb } from '@/lib/db';
import { sanitizeMediaFilename, validateMediaUpload } from '@/lib/media-validation';

export async function GET(req: NextRequest) {
  const auth = requireAdminSession(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(listMediaDb(getDb()));
}

export async function POST(req: NextRequest) {
  const auth = requireAdminSession(req);
  if (auth instanceof NextResponse) return auth;

  const formData = await req.formData();
  const file = formData.get('file');
  const altText = String(formData.get('altText') ?? '').slice(0, 240);

  if (!(file instanceof File)) {
    return NextResponse.json({ code: 'VALIDATION', message: 'Archivo requerido' }, { status: 400 });
  }

  const validation = validateMediaUpload({
    name: file.name,
    type: file.type,
    size: file.size,
  });
  if (!validation.ok) {
    return NextResponse.json({ code: 'VALIDATION', message: validation.message }, { status: 400 });
  }

  const uploadsDir = path.join(process.cwd(), 'data', 'uploads');
  await fs.mkdir(uploadsDir, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(path.join(uploadsDir, validation.safeName), buffer);

  const item = createMediaDb(getDb(), {
    filename: validation.safeName,
    url: `/uploads/${validation.safeName}`,
    mimeType: validation.mimeType,
    width: 0,
    height: 0,
    altText,
  });

  return NextResponse.json(item, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const auth = requireAdminSession(req);
  if (auth instanceof NextResponse) return auth;

  const id = req.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ code: 'VALIDATION', message: 'id requerido' }, { status: 400 });
  }

  const db = getDb();
  const existing = getMediaByIdDb(db, id);
  if (!existing) {
    return NextResponse.json({ code: 'NOT_FOUND', message: 'Archivo no encontrado' }, { status: 404 });
  }

  deleteMediaDb(db, id);

  const cleanFile = sanitizeMediaFilename(existing.filename);
  if (cleanFile) {
    await Promise.all([
      fs.rm(path.join(process.cwd(), 'data', 'uploads', cleanFile), { force: true }),
      fs.rm(path.join(process.cwd(), 'public', 'uploads', cleanFile), { force: true }),
    ]);
  }

  return new NextResponse(null, { status: 204 });
}
