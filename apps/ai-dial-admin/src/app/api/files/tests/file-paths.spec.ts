import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { filesCoreApi } from '@/src/app/api/api';
import * as authRequest from '@/src/utils/auth/auth-request';
import * as token from '@/src/utils/auth/token';
import { GET as download } from '../download/route';
import { GET as preview } from '../preview/route';
import { GET as stat } from '../stat/route';

describe('Files routes preserve plain paths', () => {
  beforeEach(() => {
    vi.spyOn(token, 'getFullToken').mockResolvedValue(undefined);
    vi.spyOn(authRequest, 'getUserToken').mockResolvedValue(undefined);
  });

  afterEach(() => vi.restoreAllMocks());

  test.each(['public/folder/a%.txt', 'public/folder/a%20b.txt', 'public/folder/a;b&=.txt'])(
    'passes %s unchanged to preview, download and stat',
    async (path) => {
      const previewFile = vi.spyOn(filesCoreApi, 'previewFile').mockResolvedValue(new Response());
      const downloadFile = vi.spyOn(filesCoreApi, 'downloadFile').mockResolvedValue(new Response());
      const metadata = vi.spyOn(filesCoreApi, 'getFileMetadata').mockResolvedValue(null);
      const request = () => new NextRequest(`http://localhost/api/files?path=${encodeURIComponent(path)}`);

      await preview(request());
      await download(request());
      await stat(request());

      expect(previewFile).toHaveBeenCalledWith(undefined, path, path.split('/').at(-1));
      expect(downloadFile).toHaveBeenCalledWith(undefined, path, path.split('/').at(-1));
      expect(metadata).toHaveBeenCalledWith(undefined, path);
    },
  );
});
