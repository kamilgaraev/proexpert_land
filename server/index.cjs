const http = require('http');
const path = require('path');
const fs = require('fs');
const { renderPage } = require('vike/server');
const { respondWithSitemap } = require('./sitemap.cjs');
const { respondWithVkRss, respondWithVkRssCover } = require('./vk-rss.cjs');
const { respondWithHoldingDiscovery } = require('./holding-discovery.cjs');
// Регистрация pageFiles и client манифеста, сгенерированных Vite
require(path.resolve(__dirname, './entry.mjs'));

const distDir = path.resolve(__dirname, '../client');

const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];

  if (await respondWithHoldingDiscovery(req, res)) return;

  if (url === '/robots.txt') {
    const robotsFilePath = path.resolve(__dirname, 'robots.txt');
    if (!fs.existsSync(robotsFilePath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=300' });
    fs.createReadStream(robotsFilePath).pipe(res);
    return;
  }

  if (url.startsWith('/blog/vk-rss-cover/')) {
    await respondWithVkRssCover(req, res, {
      apiBase: process.env.VITE_API_BASE || process.env.API_BASE_URL,
    });
    return;
  }

  if (url === '/blog/vk-rss.xml') {
    await respondWithVkRss(req, res, {
      apiBase: process.env.VITE_API_BASE || process.env.API_BASE_URL,
    });
    return;
  }

  if (url === '/sitemap.xml') {
    await respondWithSitemap(res, {
      apiBase: process.env.VITE_API_BASE || process.env.API_BASE_URL,
    });
    return;
  }

  if (url === '/llms.txt') {
    const llmsFilePath = path.join(distDir, 'llms.txt');

    if (!fs.existsSync(llmsFilePath) || !fs.statSync(llmsFilePath).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    res.writeHead(200, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    });
    fs.createReadStream(llmsFilePath).pipe(res);
    return;
  }

  const staticFilePath = path.join(distDir, url);
  if (fs.existsSync(staticFilePath) && fs.statSync(staticFilePath).isFile()) {
    const ext = path.extname(staticFilePath).toLowerCase();
    const mime = {
      '.js': 'application/javascript',
      '.mjs': 'application/javascript',
      '.css': 'text/css',
      '.json': 'application/json',
      '.webmanifest': 'application/manifest+json',
      '.txt': 'text/plain; charset=utf-8',
      '.svg': 'image/svg+xml',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.ico': 'image/x-icon',
      '.woff2': 'font/woff2',
      '.woff': 'font/woff',
      '.ttf': 'font/ttf',
    }[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'public, max-age=31536000, immutable' });
    fs.createReadStream(staticFilePath).pipe(res);
    return;
  }

  const pageContext = await renderPage({
    urlOriginal: req.url,
    requestHostname: (req.headers.host || '').split(':')[0],
  });
  const { httpResponse } = pageContext;
  if (!httpResponse) {
    if (path.extname(url)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }

    console.error('SSR render returned no httpResponse', {
      url,
      abortReason: pageContext.abortReason || null,
      errorWhileRendering: pageContext.errorWhileRendering
        ? String(pageContext.errorWhileRendering)
        : null,
    });

    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('SSR render failed');
    return;
  }
  res.writeHead(httpResponse.statusCode, httpResponse.headers);
  res.end(httpResponse.body);
});

const port = process.env.PORT || 3001;
server.listen(port);
