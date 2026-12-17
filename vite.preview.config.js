import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import baseConfig from './vite.config.js';

// Preview uses the real theme and public data, but cannot perform account actions.
function installGuard(server) {
  server.middlewares.use((request, response, next) => {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    if (!request.url.startsWith('/api/') && !pathname.startsWith('/api/')) return next();
    if (request.method === 'GET' && [
      '/api/v1/guest/comm/config',
      '/api/v1/guest/plan/fetch',
      '/api/v1/guest/notice/fetch',
      '/api/v1/guest/knowledge/fetch',
      '/api/v1/guest/server/fetch',
      '/api/v1/g/conf'
    ].includes(pathname)) {
      request.url = pathname + new URL(request.url, 'http://localhost').search;
      return next();
    }
    response.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify({ message: '只读测试版本，不支持登录、下单或支付' }));
  });
}

export default context => {
  const config = baseConfig(context);
  config.plugins.unshift({
    name: 'read-only-theme-preview',
    configureServer: installGuard,
    configurePreviewServer(server) {
      installGuard(server);
      const html = readFileSync(join(server.config.build.outDir, 'index.html'), 'utf8')
        .replace('%VUE_APP_TITLE%', 'ZINC NET')
        .replace('<head>', '<head><script>window.XBOARD_APP_NAME="ZINC NET";</script>');
      server.middlewares.use((req, res, next) => {
        const path = req.url.split('?')[0];
        if (/^\/theme\/Xboard\/static\/[\w.-]+-[\w-]{8}\.(?:js|css|woff2|webp|svg)$/.test(path)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
        if (path !== '/') return next();
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(html);
      });
    }
  });
  config.server.host = '127.0.0.1';
  config.server.strictPort = true;
  config.preview = {
    host: '127.0.0.1', strictPort: true, cors: false,
    proxy: { '/api/': { target: 'https://net.zinc.run', changeOrigin: true } }
  };
  return config;
};
