const presets = [
    // targets come from the "browserslist" field in package.json
    "@babel/preset-env",
    [
        "@babel/preset-react",
        {
            // Babel 8 defaults this to true whenever NODE_ENV is unset (as in `npm run prod`),
            // emitting jsxDEV calls that don't exist in React's production runtime.
            development: process.env.NODE_ENV === "development"
        }
    ]
];

// Jest (CommonJS) can't parse Vite-only `import.meta`; stub it so modules that use
// import.meta.glob() / import.meta.env load under test. Only applied when NODE_ENV === 'test'.
const stubViteImportMeta = ({ types: t }) => ({
    visitor: {
        CallExpression(path) {
            const callee = path.get('callee');
            if (callee.isMemberExpression() &&
                callee.get('object').isMetaProperty() &&
                callee.get('property').isIdentifier({ name: 'glob' })) {
                path.replaceWith(t.objectExpression([]));
            }
        },
        MetaProperty(path) {
            if (path.node.meta.name === 'import' && path.node.property.name === 'meta') {
                path.replaceWith(t.objectExpression([
                    t.objectProperty(t.identifier('env'), t.memberExpression(t.identifier('process'), t.identifier('env')))
                ]));
            }
        }
    }
});

const plugins = [
    ...(process.env.NODE_ENV === 'test' ? [stubViteImportMeta] : []),
    // 'babel-plugin-react-compiler', (package removed; re-add it to enable the React Compiler)
    [
        "module-resolver",
        {
            root: ["src/js"]
        }
    ],
    "@babel/plugin-transform-runtime"
];

// Expands `require("core-js")` in the app entry into targeted imports.
// Scoped to app.jsx because it makes transform-runtime emit @babel/runtime-corejs3 helpers.
const overrides = [
    {
        test: "./src/js/app.jsx",
        plugins: [
            [
                "polyfill-corejs3",
                {
                    method: "entry-global",
                    version: "3",
                    proposals: true
                }
            ]
        ]
    }
];

module.exports = {
    presets,
    plugins,
    overrides
};
