// @vitest-environment node
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { once } from 'node:events';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import sharp from 'sharp';

const fetchLocal = (url, options = {}) => new Promise((resolve, reject) => {
  const req = request(url, { method: options.method || 'GET' }, (res) => {
    const chunks = [];
    res.on('data', (chunk) => chunks.push(chunk));
    res.on('error', reject);
    res.on('end', () => resolve(new Response(Buffer.concat(chunks), { status: res.statusCode, headers: res.headers })));
  });
  req.on('error', reject);
  req.end();
});

const require = createRequire(import.meta.url);
const { createVkRssXml, respondWithVkRss, respondWithVkRssCover, VK_RSS_START_AT } = require('../../server/vk-rss.cjs');
const webp = await sharp({ create: { width: 160, height: 90, channels: 3, background: '#2e5975' } }).webp().toBuffer();
const now = Date.parse('2026-12-12T16:00:00Z');
const article = (overrides = {}) => ({
  id: 68, slug: 'novaya-statya', title: 'План & факт <работ>',
  excerpt: 'Короткий анонс & детали', content: 'СЕКРЕТНОЕ ПОЛНОЕ СОДЕРЖАНИЕ',
  published_at: '2026-12-12T14:42:00Z', updated_at: '2026-12-12T15:00:00Z',
  status: 'published', is_published: true, noindex: false, is_published_in_rss: true,
  featured_image: 'https://s3.twcstorage.ru/prohelper-storage/cover.webp',
  ...overrides,
});
const sitemap = (records) => ({ success: true, data: records.map(({ slug, published_at }) => ({ slug, published_at })) });
const source = (records) => vi.fn(async (url, options) => {
  if (new URL(url).hostname === 's3.twcstorage.ru') {
    expect(options.redirect).toBe('error');
    expect(options.credentials).toBe('omit');
    return new Response(webp, { headers: { 'Content-Type': 'image/webp', 'Content-Length': String(webp.length) } });
  }
  expect(options.headers).toEqual({ Accept: 'application/json' });
  expect(options.credentials).toBe('omit');
  expect(options.redirect).toBe('error');
  const path = new URL(url).pathname;
  const record = records.find((item) => path === `/api/v1/blog/articles/${item.slug}`);
  return new Response(JSON.stringify(path.endsWith('/sitemap') ? sitemap(records) : { success: true, data: record }));
});
const parse = (xml) => {
  const document = new (new JSDOM('').window.DOMParser)().parseFromString(xml, 'application/xml');
  expect(document.querySelector('parsererror')).toBeNull();
  expect(document.documentElement.tagName).toBe('rss');
  return document;
};

describe('RSS для ВК', () => {
  it('фиксирует отсечку UTC и исключает архив даже после обновления', async () => {
    expect(VK_RSS_START_AT).toBe('2026-12-12T14:41:00Z');
    const fetchImpl = source([
      article({ slug: 'archive', published_at: '2026-12-12T14:40:59Z' }),
      article({ slug: 'null-date', published_at: null }),
      article({ slug: 'future', published_at: '2026-12-13T10:00:00Z' }),
      article({ published_at: VK_RSS_START_AT }),
    ]);
    const doc = parse(await createVkRssXml({ fetchImpl, now }));
    expect(doc.querySelectorAll('item')).toHaveLength(1);
    expect(fetchImpl.mock.calls.filter(([url]) => new URL(url).hostname !== 's3.twcstorage.ru')).toHaveLength(2);
    expect(doc.querySelector('item pubDate').textContent).toBe('Sat, 12 Dec 2026 14:41:00 GMT');
  });

  it.each([
    { status: 'draft' }, { status: 'archived' }, { status: 'scheduled' },
    { is_published: false }, { noindex: true }, { noindex: undefined },
    { is_published_in_rss: false }, { is_published_in_rss: undefined },
    { published_at: '2026-12-11T00:00:00Z' },
    { published_at: '2026-12-13T00:00:00Z' },
    { canonical_url: 'https://other.example/blog/copy' },
    { canonical_url: 'https://user:password@1мост.рф/blog/copy' },
  ])('не выдаёт закрытые или непригодные записи: %j', async (changes) => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(sitemap([article()]))))
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: article(changes) })));
    expect(parse(await createVkRssXml({ fetchImpl, now })).querySelectorAll('item')).toHaveLength(0);
  });

  it('отдаёт только анонс, экранированный XML, HTTPS и корректное Media RSS', async () => {
    const doc = parse(await createVkRssXml({ fetchImpl: source([article()]), now }));
    expect(doc.querySelector('item title').textContent).toBe('План & факт <работ>');
    expect(doc.querySelector('item description').textContent).toBe('Короткий анонс & детали');
    expect(doc.querySelector('item link').textContent).toBe('https://xn--1-xtbgmf.xn--p1ai/blog/novaya-statya');
    const media = doc.getElementsByTagNameNS('http://search.yahoo.com/mrss/', 'content')[0];
    expect(media.getAttribute('url')).toMatch(/^https:\/\/xn--1-xtbgmf\.xn--p1ai\/blog\/vk-rss-cover\/novaya-statya\/[a-f0-9]{24}$/);
    expect(media.getAttribute('type')).toBe('image/jpeg');
    expect(media.getAttribute('medium')).toBe('image');
    expect(doc.documentElement.outerHTML).not.toContain('СЕКРЕТНОЕ');
    const enclosure = doc.querySelector('enclosure');
    expect(enclosure.getAttribute('url')).toBe(media.getAttribute('url'));
    expect(enclosure.getAttribute('type')).toBe('image/jpeg');
    expect(Number(enclosure.getAttribute('length'))).toBeGreaterThan(0);
    const response = { writeHead: vi.fn(), end: vi.fn() };
    await respondWithVkRssCover({ method: 'GET', url: new URL(enclosure.getAttribute('url')).pathname }, response, { fetchImpl: source([article()]), now });
    const jpeg = response.end.mock.calls[0][0];
    expect(jpeg.length).toBe(Number(enclosure.getAttribute('length')));
    expect(jpeg.subarray(0, 3)).toEqual(Buffer.from([255, 216, 255]));
    expect((await sharp(jpeg).metadata()).format).toBe('jpeg');
    expect(response.writeHead).toHaveBeenCalledWith(200, expect.objectContaining({ 'Content-Type': 'image/jpeg', 'Content-Length': jpeg.length }));
  });

  it('сохраняет GUID при правке slug и содержимого и убирает дубли по id и URL', async () => {
    const first = parse(await createVkRssXml({ fetchImpl: source([article()]), now }));
    const changed = article({ slug: 'new-slug', title: 'Исправление', updated_at: '2026-12-12T15:30:00Z' });
    const duplicate = article({ id: 69, slug: 'copy', canonical_url: '/blog/new-slug' });
    const second = parse(await createVkRssXml({ fetchImpl: source([changed, article(), duplicate]), now }));
    expect(second.querySelectorAll('item')).toHaveLength(1);
    expect(first.querySelector('guid').textContent).toBe('https://xn--1-xtbgmf.xn--p1ai/blog/article-id/68');
    expect(second.querySelector('guid').textContent).toBe(first.querySelector('guid').textContent);
    expect(second.querySelector('guid').getAttribute('isPermaLink')).toBe('false');
    expect(second.querySelector('item pubDate').textContent).toBe(first.querySelector('item pubDate').textContent);
  });

  it('ограничивает анонс и не выдаёт неизвестные или небезопасные обложки', async () => {
    for (const featured_image of ['javascript:alert(1)', 'https://images.example/file', 'https://user:secret@example.com/a.jpg']) {
      const doc = parse(await createVkRssXml({ fetchImpl: source([article({ excerpt: '<p>' + 'я'.repeat(900) + '</p>\u0001', featured_image })]), now }));
      expect(doc.querySelector('item description').textContent.length).toBeLessThanOrEqual(300);
      expect(doc.getElementsByTagNameNS('http://search.yahoo.com/mrss/', 'content')).toHaveLength(0);
    }
  });

  it.each([
    () => Promise.reject(new Error('private upstream details')),
    () => Promise.resolve(new Response('{}', { status: 503 })),
    () => Promise.resolve(new Response(JSON.stringify({ success: false, data: [] }))),
    () => Promise.resolve(new Response(JSON.stringify({ success: true, data: {} }))),
  ])('при отказе источника отвечает 503 без маскировки пустой лентой', async (fetchImpl) => {
    const response = { writeHead: vi.fn(), end: vi.fn() };
    await respondWithVkRss({ method: 'GET' }, response, { fetchImpl, now });
    expect(response.writeHead).toHaveBeenCalledWith(503, expect.objectContaining({ 'Cache-Control': 'no-store' }));
    expect(response.end.mock.calls[0][0]).not.toContain('<rss');
    expect(response.end.mock.calls[0][0]).not.toContain('private');
  });

  it('не публикует частичную ленту при отказе карточки', async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(sitemap([article()]))))
      .mockResolvedValueOnce(new Response('{}', { status: 500 }));
    await expect(createVkRssXml({ fetchImpl, now })).rejects.toThrow();
  });

  it('не маскирует несовместимую карточку под пустую ленту', async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(sitemap([article()]))))
      .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: {} })));
    await expect(createVkRssXml({ fetchImpl, now })).rejects.toThrow();
  });

  it('пропускает статью, снятую с публикации между запросами', async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(sitemap([article()]))))
      .mockResolvedValueOnce(new Response('{}', { status: 404 }));
    expect(parse(await createVkRssXml({ fetchImpl, now })).querySelectorAll('item')).toHaveLength(0);
  });

  it('согласует карточку и обложку после сортировки и удаления дублей', async () => {
    const records = [
      article({ slug: 'old-slug', published_at: '2026-12-12T14:42:00Z' }),
      article({ slug: 'new-slug', published_at: '2026-12-12T14:50:00Z', featured_image: 'https://s3.twcstorage.ru/prohelper-storage/new-cover.webp' }),
      article({ id: 69, slug: 'canonical-copy', canonical_url: '/blog/new-slug' }),
    ];
    const otherWebp = await sharp({ create: { width: 160, height: 90, channels: 3, background: '#fa3423' } }).webp().toBuffer();
    const api = source(records);
    const fetchImpl = vi.fn(async (url, options) => url.endsWith('/new-cover.webp')
      ? new Response(otherWebp, { headers: { 'Content-Type': 'image/webp' } }) : api(url, options));
    const doc = parse(await createVkRssXml({ fetchImpl, now }));
    expect(doc.querySelectorAll('item')).toHaveLength(1);
    expect(doc.querySelector('item link').textContent).toContain('/blog/new-slug');
    const path = new URL(doc.querySelector('enclosure').getAttribute('url')).pathname;
    const res = { writeHead: vi.fn(), end: vi.fn() };
    await respondWithVkRssCover({ method: 'GET', url: path }, res, { fetchImpl, now });
    expect(res.writeHead.mock.calls[0][0]).toBe(200);
    const pixels = await sharp(res.end.mock.calls[0][0]).raw().toBuffer();
    expect(pixels[0]).toBeGreaterThan(200);
    expect(pixels[1]).toBeLessThan(100);
    expect(pixels[2]).toBeLessThan(100);
  });

  it('не выдаёт JPEG для закрытой статьи или неверного отпечатка', async () => {
    const doc = parse(await createVkRssXml({ fetchImpl: source([article()]), now }));
    const path = new URL(doc.querySelector('enclosure').getAttribute('url')).pathname;
    for (const record of [article({ noindex: true }), article({ is_published_in_rss: false }), article({ status: 'draft' }), article({ published_at: '2026-12-11T00:00:00Z' })]) {
      const fetchImpl = source([record]);
      const res = { writeHead: vi.fn(), end: vi.fn() };
      await respondWithVkRssCover({ method: 'GET', url: path }, res, { fetchImpl, now });
      expect(res.writeHead.mock.calls[0][0]).toBe(404);
      expect(fetchImpl).toHaveBeenCalledTimes(1);
    }
    const res = { writeHead: vi.fn(), end: vi.fn() };
    await respondWithVkRssCover({ method: 'GET', url: path.replace(/[a-f0-9]{24}$/, '0'.repeat(24)) }, res, { fetchImpl: source([article()]), now });
    expect(res.writeHead.mock.calls[0][0]).toBe(404);
  });

  it('не скачивает обложку с постороннего адреса', async () => {
    const fetchImpl = source([article({ featured_image: 'https://127.0.0.1/a.webp' })]);
    const doc = parse(await createVkRssXml({ fetchImpl, now }));
    expect(doc.querySelector('enclosure')).toBeNull();
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('сохраняет безопасный отказ при недоступной или непригодной обложке', async () => {
    const cases = [
      () => new Response(webp, { headers: { 'Content-Type': 'image/webp', 'Content-Length': String(11 * 1024 * 1024) } }),
      () => new Response(new Uint8Array(10 * 1024 * 1024 + 1), { headers: { 'Content-Type': 'image/webp', 'Content-Length': '1' } }),
      () => new Response(webp, { headers: { 'Content-Type': 'text/html' } }),
      () => new Response('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>', { headers: { 'Content-Type': 'image/jpeg' } }),
      () => new Response('', { status: 302, headers: { Location: 'http://127.0.0.1/private' } }),
      () => { throw new Error('private storage detail'); },
    ];
    for (const [index, failure] of cases.entries()) {
      const records = [article({ featured_image: `https://s3.twcstorage.ru/prohelper-storage/failure-${index}.webp` })];
      const api = source(records);
      const fetchImpl = vi.fn(async (url, options) => {
        if (new URL(url).hostname === 's3.twcstorage.ru') {
          expect(options.redirect).toBe('error');
          expect(options.credentials).toBe('omit');
          return failure();
        }
        return api(url, options);
      });
      const res = { writeHead: vi.fn(), end: vi.fn() };
      await respondWithVkRss({ method: 'GET' }, res, { fetchImpl, now });
      expect(res.writeHead.mock.calls[0][0]).toBe(503);
      expect(res.end.mock.calls[0][0]).not.toContain('private');
      expect(res.end.mock.calls[0][0]).not.toContain('<rss');
      expect(fetchImpl).toHaveBeenCalledTimes(3);
    }
  });

  it('не декодирует обложку сверх допустимого количества пикселей', async () => {
    const large = await sharp({ create: { width: 5000, height: 4000, channels: 3, background: '#ffffff' } }).png().toBuffer();
    const records = [article({ featured_image: 'https://s3.twcstorage.ru/prohelper-storage/large-pixels.png' })];
    const api = source(records);
    const fetchImpl = async (url, options) => new URL(url).hostname === 's3.twcstorage.ru'
      ? new Response(large, { headers: { 'Content-Type': 'image/png' } }) : api(url, options);
    await expect(createVkRssXml({ fetchImpl, now })).rejects.toThrow(/pixel limit/);
  });

  it('работает через маршрут SSR без входа и обходится без рендеринга страницы', async () => {
    const fetchImpl = source([]);
    let handler;
    const renderPage = vi.fn();
    runInNewContext(readFileSync(require.resolve('../../server/index.cjs'), 'utf8'), {
      __dirname: '/server', process: { env: {} }, console,
      require: (name) => {
        if (name === 'http') return { createServer: (callback) => { handler = callback; return { listen() {} }; } };
        if (name === 'vike/server') return { renderPage };
        if (name.endsWith('entry.mjs')) return {};
        if (name === './holding-discovery.cjs') return { respondWithHoldingDiscovery: async () => false };
        if (name === './vk-rss.cjs') return {
          respondWithVkRss: (req, res, options) => respondWithVkRss(req, res, { ...options, fetchImpl, now }),
          respondWithVkRssCover: (req, res, options) => respondWithVkRssCover(req, res, { ...options, fetchImpl: source([article()]), now }),
        };
        return require(name.startsWith('./') ? '../../server/' + name.slice(2) : name);
      },
    });
    const server = createServer(handler);
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    try {
      const url = `http://127.0.0.1:${server.address().port}/blog/vk-rss.xml`;
      const response = await fetchLocal(url + '?source=vk');
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toBe('application/rss+xml; charset=utf-8');
      expect(response.headers.get('set-cookie')).toBeNull();
      expect(parse(await response.text()).querySelectorAll('item')).toHaveLength(0);
      const head = await fetchLocal(url, { method: 'HEAD' });
      expect(head.status).toBe(200);
      expect(await head.text()).toBe('');
      expect((await fetchLocal(url, { method: 'POST' })).status).toBe(405);
      const doc = parse(await createVkRssXml({ fetchImpl: source([article()]), now }));
      const coverPath = new URL(doc.querySelector('enclosure').getAttribute('url')).pathname;
      const jpeg = await fetchLocal(url.replace('/blog/vk-rss.xml', coverPath));
      expect(jpeg.status).toBe(200);
      expect(jpeg.headers.get('content-type')).toBe('image/jpeg');
      const buffer = Buffer.from(await jpeg.arrayBuffer());
      expect(buffer.length).toBe(Number(jpeg.headers.get('content-length')));
      expect((await sharp(buffer).metadata()).format).toBe('jpeg');
      const imageHead = await fetchLocal(url.replace('/blog/vk-rss.xml', coverPath), { method: 'HEAD' });
      expect(imageHead.status).toBe(200);
      expect(await imageHead.text()).toBe('');
      expect(renderPage).not.toHaveBeenCalled();
    } finally {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
