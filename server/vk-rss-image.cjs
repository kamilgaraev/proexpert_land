const { createHash } = require('node:crypto');
const sharp = require('sharp');

const BASE_URL = 'https://xn--1-xtbgmf.xn--p1ai';
const MAX_INPUT_BYTES = 10 * 1024 * 1024;
const MAX_OUTPUT_BYTES = 2 * 1024 * 1024;
const cache = new Map();
const pending = new Map();

const coverSource = (article) => {
  for (const candidate of [article.featured_image, article.og_image]) {
    if (typeof candidate !== 'string' || !candidate) continue;
    try {
      const url = new URL(candidate, BASE_URL);
      const allowed = (url.origin === 'https://s3.twcstorage.ru' && url.pathname.startsWith('/prohelper-storage/'))
        || (url.origin === BASE_URL && /^\/(?:images\/blog|og)\//.test(url.pathname));
      if (allowed && !url.username && !url.password && !url.hash
        && /\.(jpe?g|png|webp|gif|avif)$/i.test(url.pathname)) return url.href;
    } catch {
      continue;
    }
  }
  return null;
};

const loadJpeg = async (url, fetchImpl) => {
  const response = await fetchImpl(url, {
    headers: { Accept: 'image/jpeg, image/png, image/webp, image/gif, image/avif' },
    credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(10000),
  });
  const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (!response.ok || !['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'].includes(type)
    || Number(response.headers.get('content-length')) > MAX_INPUT_BYTES || !response.body) {
    await response.body?.cancel();
    throw new Error('Public cover unavailable');
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of response.body) {
    length += chunk.length;
    if (length > MAX_INPUT_BYTES) throw new Error('Public cover too large');
    chunks.push(Buffer.from(chunk));
  }
  const image = sharp(Buffer.concat(chunks), { limitInputPixels: 16000000, failOn: 'warning' });
  const metadata = await image.metadata();
  if (!['jpeg', 'png', 'webp', 'gif', 'heif', 'avif'].includes(metadata.format)) {
    throw new Error('Unsupported public cover');
  }
  const data = await image.rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#ffffff' }).jpeg({ quality: 82, progressive: false }).toBuffer();
  if (data.length > MAX_OUTPUT_BYTES) throw new Error('JPEG cover too large');
  return { data, hash: createHash('sha256').update(data).digest('hex').slice(0, 24) };
};

const getVkRssCover = async (article, { fetchImpl = globalThis.fetch } = {}) => {
  const source = coverSource(article);
  if (!source) return null;
  const existing = cache.get(source);
  if (existing && existing.expires > Date.now()) return existing.cover;
  if (pending.has(source)) return pending.get(source);
  if (pending.size >= 2) throw new Error('Cover processing busy');
  const job = loadJpeg(source, fetchImpl).then((cover) => {
    cache.delete(source);
    while (cache.size >= 24) cache.delete(cache.keys().next().value);
    cache.set(source, { cover, expires: Date.now() + 300000 });
    return cover;
  }).finally(() => pending.delete(source));
  pending.set(source, job);
  return job;
};

module.exports = { getVkRssCover };
