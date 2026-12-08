import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

const ORIGIN = 'https://app.test';
const SOURCE = readFileSync(path.join(import.meta.dirname, 'public', 'sw-core.js'), 'utf8');

type Req = { method: string; url: string; mode: string };
type Fetcher = (url: string) => Promise<Response>;

const keyFor = (k: string | Req) => new URL(typeof k === 'string' ? k : k.url, ORIGIN).href;

class FakeCache {
  store = new Map<string, Response>();
  failPut = false;
  async match(k: string | Req) {
    return this.store.get(keyFor(k))?.clone();
  }
  async put(k: string | Req, res: Response) {
    if (this.failPut) throw new Error('QuotaExceededError');
    this.store.set(keyFor(k), res);
  }
  async delete(k: string | Req) {
    return this.store.delete(keyFor(k));
  }
  has(k: string) {
    return this.store.has(keyFor(k));
  }
}

function page(body: string, opts: { status?: number; redirectedTo?: string } = {}) {
  const res = new Response(body, { status: opts.status ?? 200, headers: { 'content-type': 'text/html' } });
  if (opts.redirectedTo) {
    Object.defineProperty(res, 'redirected', { value: true });
    Object.defineProperty(res, 'url', { value: new URL(opts.redirectedTo, ORIGIN).href });
  }
  return res;
}

function loadWorker(config: Record<string, unknown>, fetcher: Fetcher) {
  const cache = new FakeCache();
  const handlers: Record<string, (e: unknown) => void> = {};
  const fetched: string[] = [];
  const ctx = {
    URL,
    Response,
    Promise,
    Set,
    fetch: (r: string | Req) => {
      const url = keyFor(r);
      fetched.push(new URL(url).pathname);
      return fetcher(url);
    },
    caches: {
      open: async () => cache,
      match: (k: string | Req) => cache.match(k),
      keys: async () => ['v1'],
      delete: async () => true,
    },
    self: {
      SW: { version: 'v1', ...config },
      location: new URL(`${ORIGIN}/sw.js`),
      skipWaiting() {},
      clients: { claim: async () => {} },
      addEventListener: (type: string, fn: (e: unknown) => void) => {
        handlers[type] = fn;
      },
    },
  };
  vm.createContext(ctx);
  vm.runInContext(SOURCE, ctx);

  async function request(pathname: string, mode = 'navigate') {
    const waits: Promise<unknown>[] = [];
    let response: Promise<Response> | undefined;
    handlers.fetch({
      request: { method: 'GET', url: `${ORIGIN}${pathname}`, mode },
      respondWith: (p: Promise<Response>) => {
        response = p;
      },
      waitUntil: (p: Promise<unknown>) => {
        waits.push(p);
      },
    });
    const res = response && (await response);
    // waitUntil can be called while the response is still being built.
    await Promise.all(waits);
    return { res, waits };
  }

  return { cache, fetched, request, assetUrls: (html: string) => [...(ctx as unknown as { assetUrls: (h: string) => string[] }).assetUrls(html)] };
}

const offline: Fetcher = () => Promise.reject(new TypeError('Failed to fetch'));

test('assetUrls drops the backslash of escaped quotes in inline RSC payloads', () => {
  const { assetUrls } = loadWorker({}, offline);
  const html = [
    '<script src="/_next/static/chunks/main-1.js"></script>',
    '<link href=\'/_next/static/css/app.css\'>',
    '<style>@font-face{src:url(/_next/static/media/f.woff2)}</style>',
    '<script>self.__next_f.push([1,"2:[\\"/_next/static/chunks/page-2.js\\"]"])</script>',
    '<a href="/other/_next/static/no.js">',
  ].join('');
  assert.deepEqual(assetUrls(html).sort(), [
    '/_next/static/chunks/main-1.js',
    '/_next/static/chunks/page-2.js',
    '/_next/static/css/app.css',
    '/_next/static/media/f.woff2',
  ]);
});

test('assetUrls builds its prefix from staticPrefixes, so a basePath works', () => {
  const { assetUrls } = loadWorker({ staticPrefixes: ['/noda/_next/static/', '/icons/'] }, offline);
  const html = '<script src="/noda/_next/static/a.js"></script><img src="/icons/i.png"><script src="/_next/static/b.js">';
  assert.deepEqual(assetUrls(html), ['/noda/_next/static/a.js']);
});

test('precached assets are served from the cache when offline', async () => {
  const w = loadWorker({ assets: ['/manifest.webmanifest'] }, offline);
  await w.cache.put('/manifest.webmanifest', new Response('{"name":"app"}'));
  const { res } = await w.request('/manifest.webmanifest', 'no-cors');
  assert.equal(await res?.text(), '{"name":"app"}');
});

test('precached assets come from the network when online', async () => {
  const w = loadWorker({ assets: ['/favicon.svg'] }, async () => new Response('new'));
  await w.cache.put('/favicon.svg', new Response('old'));
  const { res } = await w.request('/favicon.svg', 'no-cors');
  assert.equal(await res?.text(), 'new');
});

test('offline fallback uses the same key as stored pages when stripSlash is on', async () => {
  const w = loadWorker({ stripSlash: true, fallback: '/home/' }, offline);
  await w.cache.put('/home', page('home'));
  const { res } = await w.request('/never-opened/');
  assert.equal(await res?.text(), 'home');
});

test('a cache hit returns the copy and stores the fresh page with its assets in one waitUntil', async () => {
  const w = loadWorker({}, async (url) =>
    url.endsWith('/log') ? page('<script src="/_next/static/new.js"></script>') : new Response('js'),
  );
  await w.cache.put('/log', page('old'));
  const { res, waits } = await w.request('/log');
  assert.equal(await res?.text(), 'old');
  assert.equal(waits.length, 1);
  assert.match(await (await w.cache.match('/log'))!.text(), /new\.js/);
  assert.ok(w.cache.has('/_next/static/new.js'));
});

test('a storage error during the background update does not reject waitUntil', async () => {
  const w = loadWorker({}, async () => page('fresh'));
  await w.cache.put('/log', page('old'));
  w.cache.failPut = true;
  const { res, waits } = await w.request('/log');
  assert.equal(await res?.text(), 'old');
  await assert.doesNotReject(Promise.all(waits));
});

test('a background redirect to another page drops the cached copy', async () => {
  const w = loadWorker({}, async () => page('login', { redirectedTo: '/login' }));
  await w.cache.put('/settings', page('settings'));
  await w.request('/settings');
  assert.equal(w.cache.has('/settings'), false);
});

test('a trailing slash redirect keeps the cached copy', async () => {
  const w = loadWorker({ stripSlash: true }, async () => page('links', { redirectedTo: '/links' }));
  await w.cache.put('/links', page('links'));
  await w.request('/links/');
  assert.equal(w.cache.has('/links'), true);
});

test('a cache miss returns the network page and caches it', async () => {
  const w = loadWorker({}, async () => page('fresh'));
  const { res } = await w.request('/history');
  assert.equal(await res?.text(), 'fresh');
  assert.equal(await (await w.cache.match('/history'))!.text(), 'fresh');
});
