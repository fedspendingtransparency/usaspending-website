#!/usr/bin/env node
/**
 * Minimal static server for ./dist that mimics the nginx rule the prerendered pages need:
 *     try_files $uri $uri/index.html /index.html;
 * (`vite preview` always falls back to the root index.html, so it hides the per-route files.)
 *   node scripts/seo/serve-dist.mjs [port]
 */
import http from 'http';
import fs from 'fs';
import path from 'path';

const root = path.resolve('dist');
const port = Number(process.argv[2]) || 4174;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.txt': 'text/plain', '.xml': 'application/xml', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

const resolveFile = (urlPath) => {
    const rel = path.normalize(decodeURIComponent(urlPath.split('?')[0])).replace(/^(\.\.[/\\])+/, '');
    const candidates = [path.join(root, rel), path.join(root, rel, 'index.html')];
    return candidates.find((f) => f.startsWith(root) && fs.existsSync(f) && fs.statSync(f).isFile());
};

http.createServer((req, res) => {
    const file = resolveFile(req.url);
    const isAsset = /\.[a-z0-9]+$/i.test(req.url.split('?')[0]);
    // a missing file with an extension is a real 404 (e.g. /llms.txt on a build without it); anything else is an SPA route
    const target = file || (isAsset ? null : path.join(root, 'index.html'));
    if (!target) {
        res.writeHead(404).end('Not found');
        return;
    }
    res.writeHead(200, { 'content-type': types[path.extname(target)] || 'application/octet-stream' });
    fs.createReadStream(target).pipe(res);
}).listen(port, () => console.log(`serving dist on http://localhost:${port}`));
