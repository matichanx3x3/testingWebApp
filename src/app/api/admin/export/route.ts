import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/api-auth';
import { exportSnapshotFromDb, getDb } from '@/lib/db';

export async function GET(req: NextRequest) {
  const auth = requireAdminSession(req);
  if (auth instanceof NextResponse) return auth;
  return NextResponse.json(exportSnapshotFromDb(getDb()));
}
