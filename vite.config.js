// / <reference types="@vitest/browser-playwright" />
import path, { extname } from 'path';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig, loadEnv, createLogger } from 'vite';
import { fileURLToPath } from 'url';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import { createHtmlPlugin } from 'vite-plugin-html';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import autoprefixer from 'autoprefixer';
import mdx from '@mdx-js/rollup';
import babel from 'vite-plugin-babel';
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
    console.info('CURRENT ENV: ', env.VITE_USASPENDING_API);
    // Shared options used in both development and production
    const sharedConfig = {
        base: './',
        loglevel: 'error',
        emptyOutDir: false,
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
            'import.meta.env.ENV': JSON.stringify(env.ENV || 'qat'),
            'import.meta.env.FILES_SERVER_BASE_URL': JSON.stringify(env.FILES_SERVER_BASE_URL || ''),
            'import.meta.env.VITE_USASPENDING_API': JSON.stringify(env.VITE_USASPENDING_API || env.USASPENDING_API || 'https://api.usaspending.gov/api/'),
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
            mdx(),
            createHtmlPlugin({
                // must stay relative: with an absolute path the plugin's closeBundle
                // moves the source index.html into the output dir, deleting it
                template: 'index.html',
                chunksSortMode: '',
                inject: {
                    // available in index.html as EJS variables, e.g. <%= GTM_ID %>
                    data: {
                        GA_TRACKING_ID: env.GA_TRACKING_ID || '',
                        USE_GTM: env.ENV === 'qat' || env.ENV === 'sandbox',
                        GTM_ID: env.GTM_ID || '',
                        IS_PROD: env.ENV === 'prod'
                    }
                }
            }),
            viteStaticCopy({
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
                        src: 'src/fonts/*',
                        dest: 'fonts',
                        rename: { stripBase: 2 },
                        suppressError: false
                    },
                    {
                        src: 'src/data/**/*',
                        dest: 'data',
                        rename: { stripBase: 2 },
                        suppressError: true
                    }],
                silent: true })
        ],
        server: {
            watch: {
                usePolling: true
            }
        },
        resolve: {
            tsconfigPaths: true,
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
                external: [/^moment\/locale\//],
                usedExports: true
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

    if (mode === 'development') {
        return {
            ...sharedConfig,
            build: {
                emptyOutDir: false,
                assetsInlineLimit: 0,
                sourcemap: true,
                minify: false,
                cssCodeSplit: true,
                rolldownOptions: {
                    input: path.resolve(__dirname, 'index.html'),
                    output: {
                        codeSplitting: true
                    }
                }
            },
            logLevel: 'info',
            server: {
                hmr: {
                    overlay: false
                },
                port: 3000,
                open: true,
                fs: {
                    allow: ['..']
                },
                cors: true,
                proxy: {
                    '/api': {
                        target: env.VITE_USASPENDING_API,
                        changeOrigin: true,
                        rewrite: (path) => path.replace(/^\/api/, '')
                    }
                }
            }
        };
    }
    // Production-specific configurations (command === 'build')
    // production build
    return {
        ...sharedConfig,
        build: {
            sourcemap: true,
            emptyOutDir: true,
            minify: true,
            cssCodeSplit: true

        },
        logLevel: 'info',
        server: {
            port: 3000,
            open: true,
            fs: {
                allow: ['..']
            },
            cors: true,
            proxy: {
                '/api': {
                    target: 'https://api.usaspending.gov/',
                    changeOrigin: true,
                    rewrite: (path) => path.replace(/^\/api/, '')
                }
            }
        }
    };
});
