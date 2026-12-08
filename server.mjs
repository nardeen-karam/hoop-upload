// Hoop Upload: a tiny file-upload server with no dependencies.
// Files arrive as raw request bodies on POST /upload?name=<file name>
// and are stored in ./uploads. The page in ./public turns each file into
// a basketball; a file is only sent once its ball goes through the hoop.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS = path.join(ROOT, 'uploads');
const INDEX = path.join(ROOT, 'public', 'index.html');
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '127.0.0.1'; // local only unless you choose otherwise
const MAX_BYTES = 100 * 1024 * 1024;

fs.mkdirSync(UPLOADS, { recursive: true });

// Keep only a plain file name: no folders, no odd characters, no dotfiles.
function safeName(raw) {
  let name = path.basename(String(raw || 'file')).replace(/[^\w.\- ()]+/g, '_').trim().slice(0, 120);
  if (!name || name.startsWith('.')) name = 'file' + name;
  return name;
}

// Never overwrite: "photo.jpg" becomes "photo (1).jpg" if it already exists.
function uniqueName(name) {
  if (!fs.existsSync(path.join(UPLOADS, name))) return name;
  const ext = path.extname(name);
  const base = path.basename(name, ext);
  for (let i = 1; ; i++) {
    const candidate = `${base} (${i})${ext}`;
    if (!fs.existsSync(path.join(UPLOADS, candidate))) return candidate;
  }
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

function listFiles() {
  return fs.readdirSync(UPLOADS)
    .filter((n) => !n.endsWith('.part') && !n.startsWith('.'))
    .map((name) => {
      const st = fs.statSync(path.join(UPLOADS, name));
      return { name, size: st.size, uploadedAt: st.mtime.toISOString(), url: '/uploads/' + encodeURIComponent(name) };
    })
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

function handleUpload(req, res, url) {
  const name = uniqueName(safeName(url.searchParams.get('name')));
  const dest = path.join(UPLOADS, name);
  const tmp = dest + '.part';
  const out = fs.createWriteStream(tmp);
  let bytes = 0;
  let failed = false;

  const fail = (status, error) => {
    if (failed) return;
    failed = true;
    req.unpipe(out);
    out.destroy();
    fs.rm(tmp, { force: true }, () => {});
    req.resume();
    sendJson(res, status, { error });
  };

  req.on('data', (chunk) => {
    bytes += chunk.length;
    if (bytes > MAX_BYTES) fail(413, 'File is larger than 100 MB');
  });
  req.on('aborted', () => fail(400, 'Upload aborted'));
  out.on('error', () => fail(500, 'Could not save file'));
  out.on('finish', () => {
    if (failed) return;
    fs.renameSync(tmp, dest);
    sendJson(res, 201, { name, size: bytes, url: '/uploads/' + encodeURIComponent(name) });
  });
  req.pipe(out);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return fs.createReadStream(INDEX).pipe(res);
  }
  if (req.method === 'POST' && url.pathname === '/upload') return handleUpload(req, res, url);
  if (req.method === 'GET' && url.pathname === '/files') return sendJson(res, 200, listFiles());

  if (req.method === 'GET' && url.pathname.startsWith('/uploads/')) {
    let name;
    try { name = decodeURIComponent(url.pathname.slice('/uploads/'.length)); } catch { name = ''; }
    const file = path.join(UPLOADS, name);
    if (!name || safeName(name) !== name || name.endsWith('.part') || !fs.existsSync(file)) {
      return sendJson(res, 404, { error: 'Not found' });
    }
    // Always download, never render: an uploaded .html file must not run in this site.
    res.writeHead(200, {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${name.replace(/"/g, '')}"`,
      'X-Content-Type-Options': 'nosniff',
    });
    return fs.createReadStream(file).pipe(res);
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, HOST, () => {
  console.log(`Hoop Upload running at http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
});
