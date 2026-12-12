import fs from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import {
  EXTENSION_TO_MIME,
  getExtension,
  sanitizeMediaFilename,
} from '@/lib/media-validation';

async function readFirstExisting(paths: string[]): Promise<Buffer | null> {
  for (const candidate of paths) {
    try {
      return await fs.readFile(candidate);
    } catch {
      // probar siguiente ruta
    }
  }
  return null;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const cleanName = sanitizeMediaFilename(filename);
  if (!cleanName) {
    return new NextResponse('Archivo inválido', { status: 400 });
  }

  const mimeType = EXTENSION_TO_MIME[getExtension(cleanName)];
  if (!mimeType) {
    return new NextResponse('Formato no soportado', { status: 404 });
  }

  const data = await readFirstExisting([
    path.join(process.cwd(), 'data', 'uploads', cleanName),
    path.join(process.cwd(), 'public', 'uploads', cleanName),
  ]);

  if (!data) {
    return new NextResponse('No encontrado', { status: 404 });
  }

  return new NextResponse(new Uint8Array(data), {
    status: 200,
    headers: {
      'Content-Type': mimeType,
      'Content-Length': String(data.byteLength),
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
