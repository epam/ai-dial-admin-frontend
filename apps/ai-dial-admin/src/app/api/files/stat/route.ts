import { NextRequest } from 'next/server';

import { filesCoreApi } from '@/src/app/api/api';
import { getFullToken } from '@/src/utils/auth/token';

/**
 * Existence check for a Core file path without streaming the body.
 * Used by the run files popup so a missing file can show "no longer available"
 * without handing a 404 URL to PDF.js (which only shows "Failed to load document").
 */
export async function GET(req: NextRequest) {
  const token = await getFullToken({ req });
  const path = decodeURIComponent(new URL(req.url).searchParams.get('path') ?? '');
  if (!path) {
    return new Response(null, { status: 400 });
  }

  const meta = await filesCoreApi.getFileMetadata(token, path);
  return new Response(null, { status: meta ? 204 : 404 });
}
