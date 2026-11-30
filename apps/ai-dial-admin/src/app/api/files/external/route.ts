import { cookies, headers } from 'next/headers';
import { NextRequest } from 'next/server';

import { streamExternalFile } from '@/src/server/files/external-file';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';

export async function GET(req: NextRequest) {
  const isAuthEnabled = getIsEnableAuthToggle();
  const token = await getUserToken(isAuthEnabled, headers(), cookies());
  if (isAuthEnabled && !token) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const url = searchParams.get('url') ?? '';
  return streamExternalFile(url, searchParams.get('download') !== 'true');
}
