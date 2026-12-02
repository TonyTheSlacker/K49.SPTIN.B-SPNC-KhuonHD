const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { loadEnv } = require('./backend/env');
const { createDatabase } = require('./backend/db');
const { createApiHandler } = require('./backend/app');

loadEnv();

const ROOT_DIR = __dirname;
const PORT = Number(process.env.PORT || 3000);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff'
};

const BLOCKED_PREFIXES = ['/backend/', '/api/', '/tests/', '/node_modules/', '/.'];
const BLOCKED_FILES = new Set(['/server.js', '/package.json', '/package-lock.json', '/vercel.json']);

function serveStatic(req, res) {
  const urlObj = new URL(req.url, 'http://localhost');
  let reqPath = decodeURIComponent(urlObj.pathname);
  if (reqPath === '/') reqPath = '/index.html';

  if (
    BLOCKED_PREFIXES.some((p) => reqPath.startsWith(p)) ||
    BLOCKED_FILES.has(reqPath)
  ) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const resolvedPath = path.resolve(ROOT_DIR, '.' + reqPath);
  if (!resolvedPath.startsWith(ROOT_DIR + path.sep) && resolvedPath !== ROOT_DIR) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(resolvedPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(resolvedPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    if (ext === '.mp4' && req.headers.range) {
      const range = req.headers.range;
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
      if (Number.isNaN(start) || start >= stat.size || end >= stat.size) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': contentType
      });
      fs.createReadStream(resolvedPath, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size
    });
    fs.createReadStream(resolvedPath).pipe(res);
  });
}

async function startServer() {
  const db = createDatabase();
  const handleApi = createApiHandler({ db, skipEnv: true });

  await db.ensureReady();
  console.log(`[DB] Chế độ dữ liệu: ${db.repo.mode}`);
  if (!process.env.TURSO_DATABASE_URL) {
    console.warn('[DB] Chưa cấu hình TURSO_DATABASE_URL trong .env — đang dùng .local-db.json để chạy thử cục bộ.');
  }
  console.log(`[AUTH] Mã giáo viên mặc định (ADMIN_CODE): ${db.adminCode}`);

  const server = http.createServer((req, res) => {
    const reqUrl = req.url || '/';
    if (reqUrl.startsWith('/api/')) {
      handleApi(req, res);
    } else {
      serveStatic(req, res);
    }
  });

  server.listen(PORT, () => {
    console.log(`[SERVER] Hỗ trợ Tin học 6 đang chạy tại http://localhost:${PORT}`);
  });

  return server;
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('[FATAL] Không thể khởi động server:', err);
    process.exit(1);
  });
}

module.exports = { startServer, serveStatic };
