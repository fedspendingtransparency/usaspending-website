import fs from 'fs';
import path from 'path';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, createLogger } from 'vite';
import { fileURLToPath } from 'url';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import { createHtmlPlugin } from 'vite-plugin-html';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import autoprefixer from 'autoprefixer';
import mdx from '@mdx-js/rollup';
import svgr from 'vite-plugin-svgr';
import seoPrerender from './scripts/seo/vitePluginSeo.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Bare imports like 'components/x', 'redux/...' or '_global.scss' fall back to
// src/js and src/_scss after node_modules / aliases have had a chance to resolve them.
const LOCAL_ROOTS = [path.resolve(__dirname, 'src/js'), path.resolve(__dirname, 'src/_scss')];
// Top-level names (with and without extension) that can only be local imports. Anything else
// (react, lodash-es, ...) is skipped so Vite resolves it once instead of twice per import.
const readLocalTopLevel = () => new Set(LOCAL_ROOTS.flatMap((dir) => fs.readdirSync(dir).flatMap((name) => [name, name.replace(/\.[^.]+$/, '')])));
let LOCAL_TOP_LEVEL = readLocalTopLevel();
const localRootsResolver = () => ({
    name: 'local-roots-resolver',
    enforce: 'pre',
    // a file or folder added to (or removed from) the top of src/js or src/_scss while the dev server runs
    configureServer(server) {
        const refresh = (file) => {
            if (LOCAL_ROOTS.includes(path.dirname(file))) LOCAL_TOP_LEVEL = readLocalTopLevel();
        };
        ['add', 'addDir', 'unlink', 'unlinkDir'].forEach((event) => server.watcher.on(event, refresh));
    },
    async resolveId(source, importer, options) {
        if (!importer || options?.isEntry) return null;
        if (/^(\.|\/|[a-zA-Z]:|https?:|data:)/.test(source) || source.startsWith('\0') || source.startsWith('virtual:')) return null;
        if (!LOCAL_TOP_LEVEL.has(source.split('/')[0])) return null;
        const normal = await this.resolve(source, importer, { ...options, skipSelf: true });
        if (normal) return normal;
        for (const dir of LOCAL_ROOTS) {
            const resolved = await this.resolve(path.join(dir, source), importer, { ...options, skipSelf: true });
            if (resolved) return resolved;
        }
        return null;
    }
});

// Get the default Vite logger instance
const logger = createLogger();
const originalWarn = logger.warn;
const SUPPRESSED_WARNINGS = ['global-builtin', 'color-functions', 'slash-div'];

// Override the warn method to filter out targeted messages
logger.warn = (msg, options) => {
    // Suppress only the known Sass deprecation noise; anything else (including real CSS problems) still shows
    if (SUPPRESSED_WARNINGS.some((pattern) => msg.includes(pattern))) {
        return;
    }
    originalWarn(msg, options);
};
export default defineConfig(({ command, mode }) => {
    // Load environment variables based on the current mode (e.g., .env.production)
    const env = loadEnv(mode, process.cwd(), '');
    const apiUrl = env.VITE_USASPENDING_API || env.USASPENDING_API || 'https://api.usaspending.gov/api/';
    // defaults to prod everywhere; set ENV=qat (or staging/sandbox) to override
    const appEnv = env.ENV || 'prod';
    // Storybook merges this config into its own; skip the app-shell plugins it doesn't need (and that conflict with its MDX handling)
    const isStorybook = process.env.STORYBOOK === 'true';
    // robots.txt and the sitemaps are generated into scripts/sitemaps/sitemapFiles (see buildSitemap.js), and they
    // name the production site, so only production builds ship them. The *.xml files only exist after the
    // sitemap script has run, so they are copied when present rather than failing every build without them.
    const sitemapDir = path.resolve(__dirname, 'scripts/sitemaps/sitemapFiles');
    const sitemapTargets = [];
    if (appEnv === 'prod') {
        sitemapTargets.push({ src: 'scripts/sitemaps/sitemapFiles/robots.txt', dest: '.', rename: { stripBase: 3 } });
        if (fs.existsSync(sitemapDir) && fs.readdirSync(sitemapDir).some((name) => name.endsWith('.xml'))) {
            sitemapTargets.push({ src: 'scripts/sitemaps/sitemapFiles/*.xml', dest: '.', rename: { stripBase: 3 } });
        }
    }
    // Shared options used in both development and production
    const sharedConfig = {
        base: './',
        logLevel: 'info',
        customLogger: logger,
        css: {
            preprocessorOptions: {
                scss: {
                    api: 'modern-compiler', // Eliminates the legacy JS API warning
                    loadPaths: [path.resolve(__dirname, 'src/_scss'), path.resolve(__dirname, 'node_modules')],
                    quietDeps: true // Silences warnings coming from node_modules (e.g., Bootstrap, Vuetify)
                }
            },
            postcss: {
                plugins: [
                    autoprefixer
                ]
            }
        },
        // Individual keys (not the whole 'import.meta.env' object) so Vite's own import.meta.env.DEV/PROD/MODE keep working.
        define: {
            'import.meta.env.ENV': JSON.stringify(appEnv),
            'import.meta.env.FILES_SERVER_BASE_URL': JSON.stringify(env.FILES_SERVER_BASE_URL || ''),
            'import.meta.env.VITE_USASPENDING_API': JSON.stringify(apiUrl),
            'import.meta.env.MAPBOX_TOKEN': JSON.stringify(env.MAPBOX_TOKEN || ''),
            // development builds only (npm start, npm run dev): any other mode gets an empty value, so the key can never
            // be built into a qat, staging or production bundle
            'import.meta.env.X_LLM_API_KEY': JSON.stringify(mode === 'development' ? env.X_LLM_API_KEY || '' : '')
        },
        plugins: [
            localRootsResolver(),
            svgr(),
            nodePolyfills({
                include: ['buffer', 'process', 'util'],
                globals: {
                    Buffer: true,
                    process: true,
                    global: true
                }
            }),
            react({
                // Tell the React plugin to handle JSX inside regular .js files
                include: /\.(jsx|tsx|js)$/
            }),
            !isStorybook && mdx(),
            !isStorybook && createHtmlPlugin({
                // must stay relative: with an absolute path the plugin's closeBundle
                // moves the source index.html into the output dir, deleting it
                template: 'index.html',
                inject: {
                    // available in index.html as EJS variables, e.g. <%= GTM_ID %>
                    data: {
                        GA_TRACKING_ID: env.GA_TRACKING_ID || '',
                        USE_GTM: appEnv === 'qat' || appEnv === 'sandbox',
                        GTM_ID: env.GTM_ID || '',
                        IS_PROD: appEnv === 'prod'
                    }
                }
            }),
            // per-route head tags, JSON-LD and crawlable text for clients that don't run JS; must come after
            // createHtmlPlugin so it sees the final dist/index.html. Production only: the tags name the prod site.
            !isStorybook && appEnv === 'prod' && seoPrerender(),
            !isStorybook && viteStaticCopy({
                targets: [
                    ...sitemapTargets,
                    {
                        src: 'redirect-config.json',
                        dest: '.'
                    },
                    {
                        src: 'src/img/**/*',
                        dest: 'img',
                        rename: { stripBase: 2 }
                    },
                    {
                        src: 'src/graphics/**/*',
                        dest: 'graphics',
                        rename: { stripBase: 2 }
                    },
                    {
                        src: 'src/data/**/*',
                        dest: 'data',
                        rename: { stripBase: 2 }
                    }],
                silent: true })
        ].filter(Boolean),
        resolve: {
            // Bare imports into src/js (components/..., helpers/..., GlobalConstants, propTypes, etc.) are
            // handled by localRootsResolver above, so only non-src/js aliases belong here.
            alias: {
                '@': path.resolve(__dirname, './src/_scss'),
                '~': path.resolve(__dirname, './node_modules'),
                'img': path.resolve(__dirname, './src/img'),
                'lodash': 'lodash-es',
                'querystring': 'querystring-es3'
            }
        },
        build: {
            assetsInlineLimit: 0,
            rolldownOptions: {
                input: {
                    main: path.resolve(__dirname, 'index.html')
                }
            }
        }
    };

    const isDevMode = mode === 'development';
    const config = {
        ...sharedConfig,
        build: {
            ...sharedConfig.build,
            sourcemap: isDevMode,
            minify: !isDevMode,
            cssCodeSplit: true,
            // dev builds keep the existing dist (previous behavior)
            emptyOutDir: !isDevMode,
            rolldownOptions: {
                ...sharedConfig.build.rolldownOptions,
                ...(isDevMode ? { output: { codeSplitting: true } } : {})
            }
        }
    };

    // dev server / preview settings only matter when serving, not building
    if (command === 'serve') {
        config.server = {
            port: 3000,
            proxy: {
                '/api': {
                    target: apiUrl.replace(/\/+$/, ''),
                    changeOrigin: true,
                    rewrite: (reqPath) => reqPath.replace(/^\/api/, '')
                }
            }
        };
    }
    return config;
});
