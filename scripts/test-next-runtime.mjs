// Run after `npm run build`. Exercises the built Next server against a local, synthetic backend.
import assert from 'node:assert/strict';
import { Blob, Buffer } from 'node:buffer';
import { spawn } from 'node:child_process';
import console from 'node:console';
import { readFile, readdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const { AbortSignal, FormData, fetch } = globalThis;
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const appDir = join(root, 'dist/apps/ai-dial-admin');
const require = createRequire(import.meta.url);
const { encode } = require('next-auth/jwt');
const secret = 'runtime-test-secret';
const timeout = () => AbortSignal.timeout(20_000);

const listen = (server) =>
  new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(server.address().port));
  });

const close = (server) =>
  new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));

async function getAvailablePort() {
  const server = createServer();
  const port = await listen(server);
  await close(server);
  return port;
}

async function startApp(backendPort, overrides = {}) {
  // Next reads dotenv files from its working directory. Never load one into this synthetic test.
  const files = await readdir(appDir);
  if (files.some((file) => /^\.env(?:\.|$)/.test(file))) {
    throw new Error('Run the runtime test from a build directory without environment files');
  }

  const port = await getAvailablePort();
  const host = `http://127.0.0.1:${port}`;
  const backend = `http://127.0.0.1:${backendPort}`;
  const app = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'start', '-p', String(port)], {
    cwd: appDir,
    env: {
      SystemRoot: process.env.SystemRoot,
      PATH: process.env.PATH,
      TEMP: process.env.TEMP,
      TMP: process.env.TMP,
      NODE_ENV: 'production',
      NEXT_TELEMETRY_DISABLED: '1',
      DIAL_ADMIN_API_URL: backend,
      DIAL_CORE_API_URL: backend,
      ...overrides,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  app.stdout.on('data', (chunk) => (output += chunk));
  app.stderr.on('data', (chunk) => (output += chunk));

  for (let attempt = 0; attempt < 100; attempt++) {
    if (app.exitCode !== null) throw new Error(`Next exited before becoming ready:\n${output}`);
    try {
      const response = await fetch(`${host}/api/health`, { signal: AbortSignal.timeout(1_000) });
      if (response.ok) return { app, host, getOutput: () => output };
    } catch {
      // The server may not be listening yet.
    }
    await delay(200);
  }
  app.kill();
  throw new Error(`Next did not become ready:\n${output}`);
}

async function stopApp(app) {
  if (app.exitCode !== null || app.signalCode !== null) return;
  app.kill();
  await new Promise((resolve) => app.once('exit', resolve));
}

async function checkPage(backendPort, mode, themeUrl) {
  const overrides = { CSP_MODE: mode };
  if (themeUrl !== undefined) overrides.THEMES_CONFIG_URL = themeUrl;
  const { app, host, getOutput } = await startApp(backendPort, overrides);
  const header = mode === 'enforce' ? 'content-security-policy' : 'content-security-policy-report-only';

  try {
    const redirect = await fetch(`${host}/home`, { redirect: 'manual', signal: timeout() });
    assert.equal(redirect.status, 307);
    assert.match(redirect.headers.get('location'), /\/en\/home$/);
    assert.equal(redirect.headers.get(header), null);

    const page = await fetch(`${host}/en/home`, { signal: timeout() });
    assert.equal(page.status, 200);
    const policy = page.headers.get(header);
    const nonce = policy?.match(/'nonce-([^']+)'/)?.[1];
    assert.ok(nonce, 'page policy contains a nonce');
    const scripts = (await page.text()).match(/<script\b[^>]*>/g) ?? [];
    assert.ok(scripts.length > 0 && scripts.every((script) => script.includes(`nonce="${nonce}"`)));
    const nextPage = await fetch(`${host}/en/home`, { signal: timeout() });
    assert.notEqual(nextPage.headers.get(header), policy);

    for (const path of ['/api/health', '/favicon.svg']) {
      const response = await fetch(`${host}${path}`, { signal: timeout() });
      assert.equal(response.headers.get(header), null);
    }
    const legacy = await fetch(`${host}/en/adapter-containers/abc?path=test`, {
      redirect: 'manual',
      signal: timeout(),
    });
    assert.equal(legacy.status, 308);
    assert.match(legacy.headers.get('location'), /\/containers\/abc\?path=test/);
    if (!mode && themeUrl === undefined) await checkImportBodyLimit(host, getOutput);
    console.log(`Passed: ${mode || 'report-only'} CSP, locale and redirects; theme ${themeUrl ?? 'unset'}`);
  } finally {
    await stopApp(app);
  }
}

async function checkImportBodyLimit(host, getOutput) {
  const manifest = JSON.parse(await readFile(join(appDir, '.next/server/server-reference-manifest.json'), 'utf8'));
  const matches = Object.entries(manifest.node).filter(
    ([, action]) =>
      action.exportedName === 'importPrompts' &&
      action.filename.replaceAll('\\', '/').endsWith('/src/app/[lang]/prompts/actions.ts') &&
      action.workers['app/[lang]/prompts/page'],
  );
  assert.equal(matches.length, 1, 'built manifest identifies exactly one prompt import action');
  const actionId = matches[0][0];
  const mib = 1024 * 1024;
  const document = JSON.stringify({
    prompts: [{ id: 'prompts/public/runtime-import-check/example', content: 'test' }],
  });
  const config = JSON.stringify({ path: 'public/', conflictResolutionStrategy: 'override' });

  const submit = async (fileSize) => {
    const form = new FormData();
    // React encodes nested FormData as prefixed parts referenced by the argument array.
    form.set('_1_config', new Blob([config], { type: 'application/json' }), 'config.json');
    form.set(
      '_1_file',
      new Blob([document, Buffer.alloc(fileSize - Buffer.byteLength(document), 0x20)]),
      'prompts.json',
    );
    form.set('0', '["$K1","json"]');
    return fetch(`${host}/en/prompts`, {
      method: 'POST',
      headers: { 'next-action': actionId, origin: host },
      body: form,
      signal: AbortSignal.timeout(120_000),
    });
  };

  importRequests.length = 0;
  const accepted = await submit(64 * mib);
  const acceptedBody = await accepted.text();
  assert.equal(accepted.status, 200, `${acceptedBody.slice(0, 1000)}\n${getOutput()}`);
  const rootRow = acceptedBody.split('\n').find((line) => line.startsWith('0:'));
  assert.ok(rootRow, 'response contains the action reference');
  const actionReference = JSON.parse(rootRow.slice(2)).a;
  const actionRow = acceptedBody.split('\n').find((line) => line.startsWith(`${actionReference.slice(2)}:`));
  assert.ok(actionRow, 'response contains the action result');
  const result = JSON.parse(actionRow.slice(actionRow.indexOf(':') + 1));
  assert.equal(result.success, true);
  assert.deepEqual(result.response.importResults, [
    {
      sourcePath: 'prompts/public/runtime-import-check/example',
      targetPath: 'public/runtime-import-check/example',
      status: 'success',
    },
  ]);
  assert.ok(
    importRequests.some(
      ({ method, url }) => method === 'PUT' && url === '/v1/prompts/public/runtime-import-check/example',
    ),
  );

  importRequests.length = 0;
  const previousOutputLength = getOutput().length;
  const rejected = await submit(66 * mib + 1);
  const rejectedBody = await rejected.text();
  if (rejected.status === 500) {
    // Next currently serializes fetch-action size-limit errors as HTTP 500.
    assert.match(getOutput().slice(previousOutputLength), /Body exceeded 66mb limit/i);
    assert.match(rejectedBody, /\n[0-9a-f]+:E\{/);
  } else {
    assert.equal(rejected.status, 413, `${rejectedBody.slice(0, 1000)}\n${getOutput()}`);
  }
  assert.equal(importRequests.length, 0, 'oversized request never reaches the importer backend');
  console.log(`Passed: prompt import at 64 MiB plus framing; over 66 MiB rejected with HTTP ${rejected.status}`);
}

const importRequests = [];
const backend = createServer((request, response) => {
  if (request.url.includes('runtime-import-check')) {
    importRequests.push({ method: request.method, url: request.url });
    request.resume();
  }
  if (request.url === '/themes/logo.svg') {
    response.writeHead(200, { 'content-type': 'image/svg+xml', etag: '"theme-v1"' });
    response.end('<svg xmlns="http://www.w3.org/2000/svg"/>');
    return;
  }
  if (request.url === '/themes/config.json') {
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ themes: [], images: {} }));
    return;
  }
  if (request.url === '/themes') {
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end('[]');
    return;
  }
  const userId = request.headers.authorization?.replace(/^Bearer /, '') || 'test-user';
  response.writeHead(200, { 'content-type': 'application/json' });
  response.end(JSON.stringify({ userId, roles: [], userClaims: {}, adminAccess: 'FULL', items: [] }));
});
const backendPort = await listen(backend);

try {
  await checkPage(backendPort, '', undefined);
  await checkPage(backendPort, 'enforce', undefined);
  await checkPage(backendPort, '', 'not-a-url');

  const themeServer = await startApp(backendPort, {
    THEMES_CONFIG_URL: `http://127.0.0.1:${backendPort}/themes`,
  });
  try {
    const image = await fetch(`${themeServer.host}/api/themes/logo.svg`, { signal: timeout() });
    assert.equal(image.status, 200);
    assert.equal(image.headers.get('cache-control'), 'public, max-age=1800, stale-while-revalidate=86400');
    assert.equal(image.headers.get('etag'), '"theme-v1"');
    const unchanged = await fetch(`${themeServer.host}/api/themes/logo.svg`, {
      headers: { 'if-none-match': '"theme-v1"' },
      signal: timeout(),
    });
    assert.equal(unchanged.status, 304);
    console.log('Passed: theme image cache headers and conditional requests');
  } finally {
    await stopApp(themeServer.app);
  }

  const { app, host } = await startApp(backendPort, {
    NEXTAUTH_URL: 'http://127.0.0.1/api/auth',
    NEXTAUTH_SECRET: secret,
  });
  try {
    const missing = await fetch(`${host}/en/home`, { redirect: 'manual', signal: timeout() });
    assert.match(missing.headers.get('location'), /\/api\/auth\/signin/);
    const getAuthenticatedPage = async (userId) => {
      const token = await encode({ secret, token: { sub: userId, providerId: 'credentials', access_token: userId } });
      return fetch(`${host}/en/home`, {
        redirect: 'manual',
        headers: { cookie: `next-auth.session-token=${token}` },
        signal: timeout(),
      });
    };
    const first = await getAuthenticatedPage('user-one');
    assert.equal(first.status, 200);
    assert.ok(first.headers.get('content-security-policy-report-only'));
    const firstHtml = await first.text();
    const second = await getAuthenticatedPage('user-two');
    assert.equal(second.status, 200);
    const secondHtml = await second.text();
    assert.ok(firstHtml.includes('user-one') && !firstHtml.includes('user-two'));
    assert.ok(secondHtml.includes('user-two') && !secondHtml.includes('user-one'));
    assert.match(second.headers.get('cache-control'), /no-store/);
    console.log('Passed: authentication redirects and session isolation');
  } finally {
    await stopApp(app);
  }
} finally {
  await close(backend);
}
