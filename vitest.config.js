import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig, mergeConfig, configDefaults } from 'vitest/config';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import viteConfig from './vite.config.js';

const dirname = path.dirname(fileURLToPath(import.meta.url));

// Used by `vitest` and by the Storybook vitest addon ("storybook/test").
// Reuses the app's Vite config (resolver, aliases, svgr, polyfills) and defines two projects.
// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
export default defineConfig((env) => mergeConfig(viteConfig({ ...env, command: 'serve' }), {
    test: {
        projects: [
            {
                extends: true,
                test: {
                    name: 'unit',
                    dir: './tests',
                    globals: true, // Enables Jest-like global APIs (describe, test, expect)
                    environment: 'jsdom',
                    setupFiles: ['./tests/setup.js'],
                    exclude: [...configDefaults.exclude],
                    include: ['**/*-{test,spec}.?(c|m)[jt]s?(x)'],
                    coverage: {
                        provider: 'v8',
                        reporter: ['text', 'json', 'html']
                    }
                }
            },
            {
                extends: true,
                plugins: [
                    // runs the stories defined in the Storybook config as tests
                    storybookTest({ configDir: path.join(dirname, '.storybook') })
                ],
                test: {
                    name: 'storybook',
                    browser: {
                        enabled: true,
                        headless: true,
                        provider: playwright({}),
                        instances: [{ browser: 'chromium' }]
                    },
                    setupFiles: ['.storybook/vitest.setup.js']
                }
            }
        ]
    }
}));
