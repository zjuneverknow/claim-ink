import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.md': 'text/markdown; charset=utf-8',
};

/** Static server used by the end-to-end tests to open the extension's pages. Listens on 127.0.0.1 only and never serves outside the project root. */
export function startServer({ port = 0 } = {}) {
  const base = ROOT.endsWith(sep) ? ROOT : ROOT + sep;
  return new Promise((ready, reject) => {
    const server = createServer(async (request, response) => {
      try {
        const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
        if (pathname === '/') {
          response.writeHead(302, { location: '/pages/reader/index.html' }).end();
          return;
        }
        const target = resolve(ROOT, `.${pathname}`);
        if (!target.startsWith(base)) {
          response.writeHead(403).end('Forbidden');
          return;
        }
        // Read first, write headers second: a missing file must still get a clean 404.
        const body = await readFile(target);
        response.writeHead(200, { 'content-type': TYPES[extname(target)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
      } catch {
        if (!response.headersSent) response.writeHead(404);
        response.end('Not found');
      }
    });
    server.on('error', reject);
    server.listen(port, '127.0.0.1', () => {
      ready({ port: server.address().port, close: () => new Promise(done => server.close(done)) });
    });
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { port } = await startServer({ port: Number(process.env.PORT ?? 8787) });
  console.log(`Claim Ink preview: http://127.0.0.1:${port}/`);
}
