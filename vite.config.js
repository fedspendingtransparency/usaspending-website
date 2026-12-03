// / <reference types="@vitest/browser-playwright" />
import path from 'path';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, createLogger } from 'vite';
import { fileURLToPath } from 'url';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import { createHtmlPlugin } from 'vite-plugin-html';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import autoprefixer from 'autoprefixer';
import mdx from '@mdx-js/rollup';
import { configDefaults } from 'vitest/config';
import svgr from 'vite-plugin-svgr';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dirname = typeof __dirname !== 'undefined' ? __dirname : path.dirname(fileURLToPath(import.meta.url));
// Mirrors webpack's old resolve.modules: bare imports like 'components/x', 'redux/...' or '_global.scss'
// fall back to src/js and src/_scss after node_modules / aliases have had a chance to resolve them.
const LOCAL_ROOTS = [path.resolve(__dirname, 'src/js'), path.resolve(__dirname, 'src/_scss')];
const localRootsResolver = () => ({
    name: 'local-roots-resolver',
    enforce: 'pre',
    async resolveId(source, importer, options) {
        if (!importer || options?.isEntry) return null;
        if (/^(\.|\/|\u0000|[a-zA-Z]:|https?:|data:)/.test(source) || source.startsWith('virtual:')) return null;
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

// Override the warn method to filter out targeted messages
logger.warn = (msg, options) => {
    // Suppress generic vite:css warnings or specific sub-messages
    if (msg.includes('vite:css') || msg.includes('EVAL') || msg.includes('global-builtin') || msg.includes('color-functions') || msg.includes('slash-div')) {
    // Optional: Only suppress a specific pattern (e.g., 'is empty')
    // if (msg.includes('is empty')) return;
        return;
    }
    originalWarn(msg, options);
};
// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
export default defineConfig(({ command, mode }) => {
    // Load environment variables based on the current mode (e.g., .env.production)
    const env = loadEnv(mode, process.cwd(), '');
    const apiUrl = env.VITE_USASPENDING_API || env.USASPENDING_API || 'https://api.usaspending.gov/api/';
    const appEnv = env.ENV || 'qat';
    // Storybook merges this config into its own; skip the app-shell plugins it doesn't need (and that conflict with its MDX handling)
    const isStorybook = process.env.STORYBOOK === 'true';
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
            'import.meta.env.X_LLM_API_KEY': JSON.stringify(env.X_LLM_API_KEY || '')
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
                chunksSortMode: '',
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
            !isStorybook && viteStaticCopy({
                targets: [
                    {
                        src: '*.xml',
                        dest: '.',
                        suppressError: true
                    },
                    {
                        src: 'robots.txt',
                        dest: '.',
                        suppressError: true
                    },
                    {
                        src: 'redirect-config.json',
                        dest: '.',
                        suppressError: true
                    },
                    {
                        src: 'src/img/**/*',
                        dest: 'img',
                        rename: { stripBase: 2 },
                        suppressError: true
                    },
                    {
                        src: 'src/graphics/**/*',
                        dest: 'graphics',
                        rename: { stripBase: 2 },
                        suppressError: true
                    },
                    {
                        src: 'src/data/**/*',
                        dest: 'data',
                        rename: { stripBase: 2 },
                        suppressError: true
                    }],
                silent: true })
        ].filter(Boolean),
        resolve: {
            alias: {
                '@': path.resolve(__dirname, './src/_scss'),
                '~': path.resolve(__dirname, './node_modules'),
                'components': path.resolve(__dirname, './src/js/components'),
                'helpers': path.resolve(__dirname, './src/js/helpers'),
                'containers': path.resolve(__dirname, './src/js/containers'),
                'apis': path.resolve(__dirname, './src/js/apis'),
                'dataMapping': path.resolve(__dirname, './src/js/dataMapping'),
                'context': path.resolve(__dirname, './src/js/context'),
                'GlobalConstants': path.resolve(__dirname, './src/js/GlobalConstants.js'),
                'propTypes': path.resolve(__dirname, './src/js/propTypes/index.js'),
                'hooks': path.resolve(__dirname, './src/js/hooks'),
                'features': path.resolve(__dirname, './src/js/features'),
                'models': path.resolve(__dirname, './src/js/models'),
                'img': path.resolve(__dirname, './src/img'),
                'lodash': 'lodash-es',
                'querystring': 'querystring-es3'
            }
        },
        build: {
            assetsInlineLimit: 0,
            commonjsOptions: { transformMixedEsModules: true },
            rolldownOptions: {
                input: {
                    main: path.resolve(__dirname, 'index.html')
                },
                external: [/^moment\/locale\//]
            }
        },
        test: {
            dir: './tests',
            globals: true, // Enables Jest-like global APIs (describe, test, expect)
            environment: 'jsdom', // Simulates browser DOM for UI tests
            setupFiles: ['./tests/setup.js'], // Runs before each test file
            exclude: [...configDefaults.exclude], // Ignores specific folders
            include: ['**/*-{test,spec}.?(c|m)[jt]s?(x)'],
            coverage: {
                provider: 'v8', // Code coverage tool
                reporter: ['text', 'json', 'html']
            }
        }
    };

    const isDevMode = mode === 'development';
    const config = {
        ...sharedConfig,
        build: {
            ...sharedConfig.build,
            sourcemap: true,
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
            hmr: { overlay: false },
            port: 3000,
            open: true,
            fs: {
                allow: ['..']
            },
            cors: true,
            proxy: {
                '/api': {
                    target: apiUrl,
                    changeOrigin: true,
                    rewrite: (reqPath) => reqPath.replace(/^\/api/, '')
                }
            }
        };
    }
    return config;
});
