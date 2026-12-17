import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import path from 'node:path';
import fs from 'node:fs';
import JavaScriptObfuscator from 'javascript-obfuscator';

const LOCAL_BACKEND_URL = 'http://127.0.0.1:7001';

const generateRandomFileName = (length = 8) => {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let name = '';
  for (let i = 0; i < length; i += 1) {
    name += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  const randomNumber = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${randomNumber}.${name}.js`;
};

export const createRuntimeConfigPlugin = ({ enableConfigJS, enableObfuscation, extraScriptFileName }) => {
  let outputDirectory = path.resolve(__dirname, 'dist');
  return ({
  name: 'ez-runtime-config',
  configResolved(config) { outputDirectory = path.resolve(config.root, config.build.outDir); },
  async transformIndexHtml(html, context) {
    if (context?.server) {
      const response = await fetch(LOCAL_BACKEND_URL, { signal: AbortSignal.timeout(5000) });
      if (!response.ok) throw new Error('本地后端站点名称读取失败: HTTP ' + response.status);
      const title = (await response.text()).match(/<title\b[^>]*>[\s\S]*?<\/title>/i)?.[0];
      if (!title) throw new Error('本地后端首页缺少站点名称');
      const encodedTitle = JSON.stringify(title).replace(/</g, '\\u003c');
      html = html.replace('<head>', '<head>\n<script>window.XBOARD_APP_NAME = new DOMParser().parseFromString(' + encodedTitle + ', \'text/html\').title;</script>');
    }
    if (!enableConfigJS) {
      return html.replace('<!--EZ_CONFIG_SCRIPT-->', '');
    }

    return html.replace('<!--EZ_CONFIG_SCRIPT-->', `<script src="/theme/Xboard/${extraScriptFileName}"></script>`);
  },
  closeBundle() {
    const indexPath = path.join(outputDirectory, 'index.html');
    if (fs.existsSync(indexPath)) {
      const html = fs.readFileSync(indexPath, 'utf-8')
        .replace(/<title>[\s\S]*?<\/title>/, '<title>{{$title}}</title>')
        .replace('<head>', '<head>\n<script>window.XBOARD_APP_NAME = @json($title);</script>');
      fs.writeFileSync(path.join(outputDirectory, 'dashboard.blade.php'), html);
    }
    if (!enableConfigJS) return;

    const configPath = path.resolve(__dirname, 'src/config/index.js');
    const distPath = path.join(outputDirectory, extraScriptFileName);

    try {
      let content = fs.readFileSync(configPath, 'utf-8');
      content = content.replace(/window\.EZ_CONFIG\s*=\s*config\s*;?/g, '');
      content = content.replace(/export\s+const\s+config\s*=/, 'window.EZ_CONFIG =');

      if (enableObfuscation) {
        content = JavaScriptObfuscator.obfuscate(content, {
          compact: true,
          controlFlowFlattening: true,
          controlFlowFlatteningThreshold: 0.75,
          numbersToExpressions: true,
          simplify: true,
          stringArray: true,
          stringArrayEncoding: ['rc4'],
          stringArrayThreshold: 0.75,
          transformObjectKeys: true,
          unicodeEscapeSequence: true
        }).getObfuscatedCode();
      }

      fs.writeFileSync(distPath, content, 'utf-8');
      console.log(`生成獨立設定檔: ${extraScriptFileName}`);
    } catch (err) {
      console.warn('生成獨立設定檔失敗:', err);
    }
  }
});
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const isProd = mode === 'production';
  const enableConfigJS = isProd && env.VUE_APP_CONFIGJS === 'true';
  const enableObfuscation = env.VUE_APP_OBFUSCATION === 'true';
  const extraScriptFileName = enableConfigJS ? generateRandomFileName() : '';

  return {
    base: isProd ? '/theme/Xboard/' : './',
    plugins: [
      vue(),
      {
        name: 'zinc-startup-preload',
        apply: 'build',
        transformIndexHtml: {
          order: 'post',
          handler(html, { bundle }) {
            if (!isProd || !bundle) return html;
            // Fetch modules in parallel without executing them before runtime config is ready.
            const chunks = Object.values(bundle).filter(item => item.type === 'chunk');
            const files = names => {
              const seen = new Set();
              const visit = chunk => {
                if (!chunk || seen.has(chunk.fileName)) return;
                seen.add(chunk.fileName);
                for (const file of chunk.imports) visit(bundle[file]);
                for (const file of chunk.viteMetadata?.importedCss || []) seen.add(file);
              };
              for (const chunk of chunks) if (names.includes(chunk.name)) visit(chunk);
              return [...seen].filter(file => !html.includes('/theme/Xboard/' + file));
            };
            const common = files(['appInit', 'en-US']);
            const config = chunks.find(c => c.facadeModuleId?.endsWith('/src/config/index.js'));
            if (config && !enableConfigJS) common.push(config.fileName);
            const routes = {};
            for (const [route, name] of Object.entries({ dashboard: 'Dashboard', shop: 'Shop', nodes: 'NodeList', docs: 'DocsPage' })) {
              routes[route] = files(['MainBoard', name]).filter(file => !common.includes(file));
            }
            const boot = (shared, pages, chinese) => {
              const route = location.hash.slice(2).split('?')[0];
              const files = new Set([...shared, ...(Object.hasOwn(pages, route) ? pages[route] : [])]);
              let language = navigator.language;
              try { language = localStorage.getItem('language') || language; } catch {}
              if (language?.startsWith('zh')) chinese.forEach(file => files.add(file));
              const connection = navigator.connection;
              if (!connection?.saveData && !/2g/.test(connection?.effectiveType || '') && Object.hasOwn(pages, route)) {
                const warm = () => {
                  if (document.hidden) return;
                  for (const file of new Set([...pages.dashboard, ...pages.shop, ...pages.nodes])) {
                    if (files.has(file)) continue;
                    const link = document.createElement('link');
                    link.rel = 'prefetch';
                    link.as = file.endsWith('.css') ? 'style' : 'script';
                    link.href = '/theme/Xboard/' + file;
                    document.head.append(link);
                  }
                };
                window.addEventListener('load', () => {
                  if (window.requestIdleCallback) window.requestIdleCallback(warm);
                  else setTimeout(warm, 1500);
                }, { once: true });
              }
              for (const file of files) {
                const link = document.createElement('link');
                const css = file.endsWith('.css');
                link.rel = css ? 'preload' : 'modulepreload';
                if (css) link.as = 'style';
                link.crossOrigin = '';
                link.href = '/theme/Xboard/' + file;
                document.head.append(link);
              }
            };
            return [{ tag: 'script', injectTo: 'head', children: '(' + boot.toString() + ')(...' + JSON.stringify([common, routes, files(['zh-CN'])]) + ')' }];
          }
        }
      },
      {
        name: 'node-chart-url',
        resolveId(id) { if (id === 'virtual:node-chart-url') return '\0node-chart-url'; },
        load(id) {
          if (id !== '\0node-chart-url') return;
          if (!isProd) return 'export default "/src/utils/nodeCharts.js"';
          // Keep init on the real charts chunk, not a facade whose failed dependency cannot retry.
          const reference = this.emitFile({ type: 'chunk', id: path.resolve(__dirname, 'src/utils/nodeCharts.js'), preserveSignature: 'allow-extension' });
          return `export default import.meta.ROLLUP_FILE_URL_${reference}`;
        }
      },
      createRuntimeConfigPlugin({
        enableConfigJS,
        enableObfuscation,
        extraScriptFileName
      })
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src')
      }
    },
    define: {
      __VUE_OPTIONS_API__: true,
      __VUE_PROD_DEVTOOLS__: false,
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
      'process.env': {
        NODE_ENV: mode,
        VUE_APP_TITLE: env.VUE_APP_TITLE,
        VUE_APP_ENV: env.VUE_APP_ENV,
        VUE_APP_DEBUGGING: env.VUE_APP_DEBUGGING,
        VUE_APP_CONFIGJS: env.VUE_APP_CONFIGJS,
        VUE_APP_OBFUSCATION: env.VUE_APP_OBFUSCATION
      }
    },
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: '@use "@/assets/styles/base/variables.scss" as *;'
        }
      }
    },
    optimizeDeps: {
      include: ['axios', 'vue', 'vue-router', 'pinia', 'vue-i18n']
    },
    build: {
      outDir: 'dist',
      assetsDir: 'static',
      emptyOutDir: false,
      manifest: true,
      sourcemap: false,
      minify: 'terser',
      terserOptions: {
        maxWorkers: 1,
        compress: {
          drop_console: isProd,
          drop_debugger: true
        },
        mangle: true,
        format: {
          comments: false,
          ascii_only: true
        }
      },
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.endsWith('/src/utils/nodeCharts.js')) return 'charts';
            if (!id.includes('node_modules')) return undefined;

            // 這些依賴只在特定頁面使用，拆包可降低首屏主包壓力。
            if (id.includes('echarts') || id.includes('chart.js')) return 'charts';
            if (id.includes('aieditor') || id.includes('markdown-it') || id.includes('marked')) return 'editor-markdown';
            if (id.includes('qrcode') || id.includes('qrcode.vue') || id.includes('vue3-qrcode')) return 'qrcode';
            if (id.includes('crisp') || id.includes('shepherd') || id.includes('confetti')) return 'feature-widgets';
            if (id.includes('@tabler/icons-vue')) return 'icons';
            if (id.includes('crypto-js') || id.includes('jsencrypt') || id.includes('@originjs/crypto-js-wasm')) return 'crypto';
            return 'vendor';
          }
        }
      }
    },
    server: {
      host: '0.0.0.0',
      port: 5173,
      proxy: {
        '/api': LOCAL_BACKEND_URL
      }
    },
    test: {
      setupFiles: ['tests/setup/localStorage.js']
    }
  };
});
