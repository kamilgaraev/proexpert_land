const { getVkRssCover } = require('./vk-rss-image.cjs');

const BASE_URL = 'https://xn--1-xtbgmf.xn--p1ai';
const VK_RSS_START_AT = '2026-12-12T14:41:00Z';
const START_TIME = Date.parse(VK_RSS_START_AT);
const ARTICLE_PATH = /^\/blog\/[a-z0-9]+(?:-[a-z0-9]+)*$/;

const escapeXml = (value) => String(value)
  .replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&apos;');

const shortText = (value, limit, stripTags = true) => {
  const text = typeof value === 'string' ? value : '';
  return Array.from((stripTags ? text.replace(/<[^>]*>/g, ' ') : text)
    .replace(/\s+/g, ' ').trim()).slice(0, limit).join('');
};

const publicationTime = (value) => typeof value === 'string'
  && /T.*(?:Z|[+-]\d{2}:\d{2})$/.test(value) ? Date.parse(value) : NaN;

const canonicalUrl = (article) => {
  try {
    const url = new URL(article.canonical_url || `/blog/${article.slug}`, BASE_URL);
    if (url.origin !== BASE_URL || url.username || url.password || url.search || url.hash
      || !ARTICLE_PATH.test(url.pathname)) return null;
    return url.href;
  } catch {
    return null;
  }
};

const eligibleArticle = (article, now) => {
  if (!article || article.status !== 'published' || article.is_published !== true
    || article.noindex !== false || article.is_published_in_rss !== true) return false;
  const time = publicationTime(article.published_at);
  return Number.isFinite(time) && time >= START_TIME && time <= now
    && Number.isSafeInteger(article.id) && article.id > 0
    && ARTICLE_PATH.test(`/blog/${article.slug}`) && canonicalUrl(article)
    && shortText(article.title, 200, false);
};

const coverUrl = (article, cover) => `${BASE_URL}/blog/vk-rss-cover/${article.slug}/${cover.hash}`;

const coverMedia = (article, cover) => cover ? [
  `      <enclosure url="${escapeXml(coverUrl(article, cover))}" length="${cover.data.length}" type="image/jpeg" />`,
  `      <media:content url="${escapeXml(coverUrl(article, cover))}" type="image/jpeg" medium="image" fileSize="${cover.data.length}" />`,
].join('\n') : null;

const selectArticles = (articles, now) => {
  const ids = new Set();
  const urls = new Set();
  return [...articles].sort((a, b) => publicationTime(b?.published_at) - publicationTime(a?.published_at))
    .filter((article) => {
      if (!eligibleArticle(article, now)) return false;
      const url = canonicalUrl(article);
      if (ids.has(article.id) || urls.has(url)) return false;
      ids.add(article.id);
      urls.add(url);
      return true;
    });
};

const renderVkRssXml = (articles, covers) => {
  const items = [];
  for (const article of articles) {
    const publishedAt = publicationTime(article.published_at);
    const url = canonicalUrl(article);
    const title = shortText(article.title, 200, false);
    items.push([
      '    <item>',
      `      <title>${escapeXml(title)}</title>`,
      `      <link>${escapeXml(url)}</link>`,
      `      <guid isPermaLink="false">${BASE_URL}/blog/article-id/${article.id}</guid>`,
      `      <pubDate>${new Date(publishedAt).toUTCString()}</pubDate>`,
      `      <description>${escapeXml(shortText(article.excerpt || article.meta_description, 300))}</description>`,
      coverMedia(article, covers.get(article.id)),
      '    </item>',
    ].filter(Boolean).join('\n'));
  }
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    '    <title>МОСТ — новые статьи</title>',
    `    <link>${BASE_URL}/blog</link>`,
    '    <description>Короткие анонсы новых публичных статей МОСТ для импорта ВКонтакте.</description>',
    '    <language>ru</language>',
    `    <atom:link href="${BASE_URL}/blog/vk-rss.xml" rel="self" type="application/rss+xml" />`,
    ...items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
};

const readPublicBlog = async (path, { apiBase, fetchImpl = globalThis.fetch, signal } = {}, allowMissing = false) => {
  const base = (apiBase || 'https://api.1мост.рф').replace(/\/+$/, '');
  const response = await fetchImpl(`${base}/api/v1/blog/${path}`, {
    headers: { Accept: 'application/json' }, credentials: 'omit', redirect: 'error',
    signal: signal || AbortSignal.timeout(10000),
  });
  if (allowMissing && response.status === 404) return null;
  if (!response.ok) throw new Error('Public blog source unavailable');
  const payload = await response.json();
  if (payload?.success !== true || !payload.data || typeof payload.data !== 'object') {
    throw new Error('Invalid public blog response');
  }
  if (allowMissing && (Array.isArray(payload.data) || !Number.isSafeInteger(payload.data.id)
    || typeof payload.data.status !== 'string' || typeof payload.data.slug !== 'string')) {
    throw new Error('Invalid public blog article');
  }
  return payload.data;
};

const createVkRssXml = async ({ apiBase, fetchImpl = globalThis.fetch, now = Date.now() } = {}) => {
  const signal = AbortSignal.timeout(10000);
  const read = (path, allowMissing = false) => readPublicBlog(path, { apiBase, fetchImpl, signal }, allowMissing);
  const entries = await read('sitemap');
  if (!Array.isArray(entries) || entries.some((entry) => !entry || typeof entry.slug !== 'string'
    || !ARTICLE_PATH.test(`/blog/${entry.slug}`))) throw new Error('Invalid public blog article list');
  const candidates = [...new Set(entries.filter((entry) => {
    const time = publicationTime(entry.published_at);
    return Number.isFinite(time) && time >= START_TIME && time <= now;
  }).map((entry) => entry.slug))];
  const articles = [];
  for (let offset = 0; offset < candidates.length; offset += 4) {
    const batch = await Promise.all(candidates.slice(offset, offset + 4).map((slug) => read(`articles/${encodeURIComponent(slug)}`, true)));
    articles.push(...batch);
  }
  const selected = selectArticles(articles, now);
  const covers = new Map();
  for (const article of selected) {
    covers.set(article.id, await getVkRssCover(article, { fetchImpl }));
  }
  return renderVkRssXml(selected, covers);
};

const respondWithVkRss = async (req, res, options = {}) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD', 'Cache-Control': 'no-store' });
    res.end();
    return;
  }
  try {
    const xml = await createVkRssXml(options);
    res.writeHead(200, {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : xml);
  } catch {
    res.writeHead(503, {
      'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '60',
    });
    res.end(req.method === 'HEAD' ? undefined : 'RSS временно недоступен');
  }
};

const respondWithVkRssCover = async (req, res, options = {}) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD', 'Cache-Control': 'no-store' });
    res.end();
    return;
  }
  const match = req.url.split('?')[0].match(/^\/blog\/vk-rss-cover\/([a-z0-9]+(?:-[a-z0-9]+)*)\/([a-f0-9]{24})$/);
  try {
    const article = match ? await readPublicBlog(`articles/${match[1]}`, options, true) : null;
    if (!eligibleArticle(article, options.now ?? Date.now()) || article.slug !== match[1]) {
      res.writeHead(404, { 'Cache-Control': 'no-store' });
      res.end();
      return;
    }
    const cover = await getVkRssCover(article, options);
    if (!cover || cover.hash !== match[2]) {
      res.writeHead(404, { 'Cache-Control': 'no-store' });
      res.end();
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'image/jpeg', 'Content-Length': cover.data.length,
      'Cache-Control': 'public, max-age=300', 'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : cover.data);
  } catch {
    res.writeHead(503, { 'Cache-Control': 'no-store', 'Retry-After': '60' });
    res.end();
  }
};

module.exports = { VK_RSS_START_AT, createVkRssXml, respondWithVkRss, respondWithVkRssCover };
