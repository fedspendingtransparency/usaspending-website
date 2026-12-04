/**
 * generateDarkMode.js
 *
 * Generates src/_scss/darkMode/_generated.scss, the dark mode "mirror" of the site's color rules.
 *
 * Why generate: the light surfaces on the search page sit behind selectors nested 5-6 classes deep
 * (e.g. `.search-sidebar .search-filters-wrapper .tab-filter-wrap .filter-item-wrap ul.toggle-buttons li`).
 * A hand-written override can't reliably out-rank them, and colors are compile-time Sass variables.
 *
 * How it works: compile the real stylesheets, and for every rule that sets a solid background, text, svg or
 * border color, emit the same selector prefixed with `html.dark-mode` (3 extra specificity points) with the
 * color mapped to the dark palette. Colors that are not remapped (brand colors) are mirrored unchanged, so the
 * original cascade between states (default / hover / selected / disabled) is preserved exactly.
 *
 * Run `npm run build-dark-mode` after changing colors in the SCSS, then commit the regenerated file.
 */

const fs = require('fs');
const path = require('path');
const sass = require('sass');
const postcss = require('postcss');
const tinycolor = require('tinycolor2');

const ROOT = path.resolve(__dirname, '../..');
const OUTPUT = path.join(ROOT, 'src/_scss/darkMode/_generated.scss');
const LOAD_PATHS = [
    path.join(ROOT, 'src/_scss'),
    path.join(ROOT, 'node_modules'),
    path.join(ROOT, 'node_modules/bourbon/app/assets/stylesheets'),
    path.join(ROOT, 'node_modules/bourbon-neat/app/assets/stylesheets')
];

// The Advanced Search page re-emits the whole global stylesheet nested under .usa-da-search-page, so compiling it
// covers the page plus the header/footer inside it.
const SEARCH_PAGE_ENTRY = path.join(ROOT, 'src/_scss/pages/search/searchPage.scss');
// Header, footer and portal-rendered modals live outside .usa-da-search-page on other pages, so they are also
// taken from the global stylesheet, limited to selectors that start with one of these classes.
// (all.scss, not css/main.scss: main.scss also imports the generated dark mode file itself)
const GLOBAL_ENTRY = path.join(ROOT, 'src/_scss/all.scss');
const GLOBAL_ALLOW = [
    '.site-header', '.usa-da-header', '.usa-banner', '.gov-banner', '.usa-da-footer', '.footer', '.stay-in-touch',
    '.usa-dt-modal', '.new-full-download-modal', '.search-section-extra-modal', '.bulk-download-modal',
    '.recipients-modal', '.redirect-modal', '.stay-in-touch-modal', '.driver-popover', '.floating-download-bottom-bar'
];

// ---- palette (see _tokens.scss for the contrast notes) ----------------------------------------------------------
const PALETTE = {
    surface: '#232830', // was white (cards, inputs, dropdowns)
    page: '#1a1e24', // was light gray (page and section backgrounds, disabled and inactive fills)
    sunken: '#12151a', // was mid-light gray (pressed, track and divider fills)
    text: '#f1f3f5',
    textMuted: '#c4cad2',
    link: '#8ec8ff',
    red: '#ff9b9b',
    green: '#8fe0a4',
    amber: '#ffd27a',
    purple: '#d0b0ff',
    border: '#7a8491',
    borderStrong: '#aab2bd'
};

// Buttons whose background is $blue-60v (#005ea2) become white with $gray-60 text in dark mode, instead of staying
// a saturated blue block on the dark page.
const BUTTON_BLUE = '005ea2';
const BUTTON_BACKGROUND = '#ffffff';
const BUTTON_TEXT = '#5c5c5c';

// Visible hover / pressed cue for the white buttons: an underline plus a ring around the button (blue on hover, amber
// while pressed). They are drawn as a box-shadow and a text decoration, so the white background and gray text that were
// asked for stay as they are. Order matters: :active is tested first because a pressed button is also hovered.
const HOVER_CUES = [
    {
        state: /:active/,
        declarations: [{ prop: 'text-decoration', value: 'underline' }, { prop: 'box-shadow', value: '0 0 0 3px #ffd27a' }]
    },
    {
        state: /:hover/,
        declarations: [{ prop: 'text-decoration', value: 'underline' }, { prop: 'box-shadow', value: '0 0 0 2px #8ec8ff' }]
    }
];

// selector (as compiled) -> the text color it had in the light theme, for every skinned button
const skinnedButtons = new Map();
// :hover / :active / :focus on a selector: capture 1 is the selector without the state, capture 2 the state
const BUTTON_STATE = /^(.*?)(:hover|:active|:focus-visible|:focus)(?![\w-])/;

// The active-filter chips (.filter-item buttons under .search-top-filters) keep their light theme look: a white button
// with dark text, mirrored unchanged. Their labels and the surrounding band follow the normal dark theme. The
// (?![\w-]) after .filter-item keeps this from matching .filter-item-container, which is only layout.
const ISLAND_SELECTOR = /\.search-top-filters(?![\w-])[^,]*\.filter-item(?![\w-])/;
// the light theme's chip border (#dfe1e2) is nearly invisible on white; #757575 is 4.6:1 against it
const ISLAND_BORDER = '#757575';

const SKIP_AT_RULES = /keyframes|font-face|page|counter-style/;
// colors (and url(...) so colors inside urls are skipped) anywhere in a value, for recoloring gradient stops
const GRADIENT_TOKEN = /url\([^)]*\)|#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|\b(?:white|black)\b/gi;
const COLOR_TOKEN = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|\b(?:white|black)\b/gi;

const isHue = (h, from, to) => h >= from && h <= to;

// light backgrounds -> dark surfaces. Returns null to leave the color alone.
const mapBackground = (color) => {
    const { h, s } = color.toHsl();
    const lum = color.getLuminance();
    const alpha = color.getAlpha();
    if (lum < 0.45) return null; // brand / dark colors stay
    if (alpha < 1) {
        // translucent light overlays (e.g. rgba(229, 250, 255, 0.4) cards) would wash out a dark page; use a dark
        // equivalent: tinted ones become an opaque dark tint, white/gray ones keep their alpha over the dark surface
        if (alpha < 0.15) return null;
        if (s > 0.1) return tinycolor({ h, s: Math.min(s, 0.45), l: 0.17 }).toHexString();
        return tinycolor(PALETTE.surface).setAlpha(alpha).toRgbString();
    }
    if (s > 0.25 && lum > 0.6) {
        // tinted light backgrounds (warning yellow, error pink, info blue): keep the hue, make it dark
        return tinycolor({ h, s: Math.min(s, 0.45), l: 0.17 }).toHexString();
    }
    if (s > 0.25) return null;
    if (lum >= 0.93) return PALETTE.surface;
    if (lum >= 0.8) return PALETTE.page;
    return PALETTE.sunken;
};

// dark text / icon colors -> light. Returns null to leave the color alone.
const mapText = (color) => {
    const { h, s } = color.toHsl();
    const lum = color.getLuminance();
    if (lum > 0.22) return null; // already light or mid: white-on-dark text, brand accents on dark backgrounds
    if (s > 0.35) {
        if (isHue(h, 170, 265)) return PALETTE.link;
        if (h < 20 || h > 335) return PALETTE.red;
        if (isHue(h, 75, 165)) return PALETTE.green;
        if (isHue(h, 20, 74)) return PALETTE.amber;
        return PALETTE.purple;
    }
    return lum <= 0.12 ? PALETTE.text : PALETTE.textMuted;
};

const mapBorder = (color) => {
    const { s } = color.toHsl();
    const lum = color.getLuminance();
    if (s > 0.35) return null; // colored borders (focus, error, brand) stay
    if (lum > 0.45) return PALETTE.border;
    if (lum < 0.2) return PALETTE.borderStrong;
    return null;
};

// Every declaration of these properties is mirrored (recolored or copied unchanged) so the relative order of
// competing rules is exactly what it is in the light theme. Mirroring only the recolored ones would let e.g.
// `button { background: blue }` (mirrored) beat `.link-button { background: transparent }` (not mirrored).
const BACKGROUND_PROPS = new Set([
    'background', 'background-color', 'background-image', 'background-position', 'background-size',
    'background-repeat', 'background-attachment', 'background-origin', 'background-clip'
]);
const TEXT_PROPS = new Set(['color', 'fill', 'stroke']);
const BORDER_PROP = /^border(-(top|right|bottom|left))?(-color)?$/;

const mapperFor = (prop) => {
    if (prop === 'background' || prop === 'background-color') return mapBackground;
    if (TEXT_PROPS.has(prop)) return mapText;
    if (BORDER_PROP.test(prop)) return mapBorder;
    return null; // other background-* longhands are copied unchanged
};

// the single color literal in a plain (non-gradient) background value, or null
const singleBackgroundColor = (decl) => {
    if (!/^background(-color)?$/i.test(decl.prop) || /gradient\(/i.test(decl.value)) return null;
    const matches = decl.value.replace(/url\([^)]*\)/gi, '').match(COLOR_TOKEN);
    return matches && matches.length === 1 ? matches[0] : null;
};

const isButtonBlue = (token) => {
    const color = tinycolor(token);
    return color.isValid() && color.getAlpha() === 1 && color.toHex() === BUTTON_BLUE;
};

const hasButtonBlueBackground = (rule) => {
    let found = false;
    rule.each((node) => {
        if (node.type !== 'decl') return;
        const token = singleBackgroundColor(node);
        if (token && isButtonBlue(token)) found = true;
    });
    return found;
};

// class/element names that identify a button (dtui .button-type__*, .usa-button, <button>, *__button...)
const isButtonSelector = (selector) => /button|\.button-type__/i.test(selector) && !/::?(before|after)\s*$/.test(selector);

// returns [{ prop, value }] to emit for this declaration (empty when the property isn't tracked).
// buttonSkin: the declaration belongs to a button that is $blue-60v in the light theme.
// mode: 'whiteState' = a hover/active rule of such a button (white background, gray text, like its resting state);
//       'island' = inside the top filter bar, which keeps its light theme colors on a white background.
const mirrorDeclaration = (decl, buttonSkin = false, mode = '') => {
    const prop = decl.prop.toLowerCase();
    if (!BACKGROUND_PROPS.has(prop) && !TEXT_PROPS.has(prop) && !BORDER_PROP.test(prop)) return [];

    const important = decl.important ? ' !important' : '';
    const unchanged = [{ prop: decl.prop, value: `${decl.value}${important}` }];

    if (mode === 'whiteState') {
        if (prop === 'color') return [{ prop: decl.prop, value: `${BUTTON_TEXT}${important}` }];
        if (/^background(-color)?$/.test(prop) && !/gradient\(/i.test(decl.value)) {
            const token = singleBackgroundColor(decl);
            if (token) return [{ prop: decl.prop, value: `${decl.value.replace(token, BUTTON_BACKGROUND)}${important}` }];
        }
        return unchanged;
    }

    if (mode === 'island') {
        // keep the light theme values; only borders that are too pale to see against white get darker (needs 3:1)
        if (BORDER_PROP.test(prop)) {
            const matches = decl.value.match(COLOR_TOKEN);
            const color = matches && matches.length === 1 ? tinycolor(matches[0]) : null;
            if (color && color.isValid() && color.getAlpha() === 1 && color.toHsl().s < 0.25 && color.getLuminance() > 0.6) {
                return [{ prop: decl.prop, value: `${decl.value.replace(matches[0], ISLAND_BORDER)}${important}` }];
            }
        }
        return unchanged;
    }

    if (buttonSkin) {
        if (prop === 'color') return [{ prop: decl.prop, value: `${BUTTON_TEXT}${important}` }];
        const token = singleBackgroundColor(decl);
        if (token && isButtonBlue(token)) {
            return [{ prop: decl.prop, value: `${decl.value.replace(token, BUTTON_BACKGROUND)}${important}` }];
        }
    }

    const mapper = mapperFor(prop);
    if (!mapper) return unchanged;

    // gradients can hold several colors (e.g. a light fill layer plus a brand-colored border layer): recolor each
    // stop on its own with the background mapping; brand colors map to null and stay as they are
    if (/gradient\(/i.test(decl.value)) {
        if (mapper !== mapBackground) return unchanged;
        const value = decl.value.replace(GRADIENT_TOKEN, (token) => {
            if (token.toLowerCase().startsWith('url(')) return token;
            const stop = tinycolor(token);
            return (stop.isValid() && mapBackground(stop)) || token;
        });
        return [{ prop: decl.prop, value: `${value}${important}` }];
    }

    // look for literal colors outside of url(...); exactly one is recolored in place, keeping the rest of a
    // shorthand (width, style, position...) intact
    const scan = decl.value.replace(/url\([^)]*\)/gi, '');
    const matches = scan.match(COLOR_TOKEN);
    if (!matches || matches.length !== 1) return unchanged;
    const color = tinycolor(matches[0]);
    if (!color.isValid()) return unchanged;
    // only backgrounds are remapped when translucent; translucent text/borders are left as they are
    if (color.getAlpha() < 0.6 && mapper !== mapBackground) return unchanged;
    const mapped = mapper(color);
    if (!mapped) return unchanged;
    return [{ prop: decl.prop, value: `${decl.value.replace(matches[0], mapped)}${important}` }];
};

// WCAG 1.4.3: normal text needs 4.5:1. Mapping text and backgrounds independently can pair a light text color with a
// brand background that stays light (e.g. white-ish text on the #00a6d2 active page button). When a single rule ends up
// with a text/background pair below 4.5:1, use the light theme's own text color if it reads, else white or near-black.
const MIN_TEXT_CONTRAST = 4.5;
let contrastFixes = 0;
const guardContrast = (declarations, originalColor) => {
    const colorDecl = [...declarations].reverse().find((d) => d.prop.toLowerCase() === 'color');
    const bgDecl = [...declarations].reverse().find((d) => /^background(-color)?$/i.test(d.prop) && !/gradient\(/i.test(d.value));
    if (!colorDecl || !bgDecl) return;
    const important = /!important/i.test(colorDecl.value) ? ' !important' : '';
    const fg = tinycolor(colorDecl.value.replace(/!important/i, '').trim());
    const bgToken = singleBackgroundColor(bgDecl);
    if (!bgToken) return;
    const bg = tinycolor(bgToken);
    if (!fg.isValid() || !bg.isValid() || fg.getAlpha() < 1 || bg.getAlpha() < 1) return;
    if (tinycolor.readability(fg, bg) >= MIN_TEXT_CONTRAST) return;

    const original = originalColor ? tinycolor(originalColor.replace(/!important/i, '').trim()) : null;
    const candidates = [original && original.isValid() ? original.toHexString() : null, '#ffffff', '#1b1b1b'].filter(Boolean);
    const readable = candidates.find((c) => tinycolor.readability(c, bg) >= MIN_TEXT_CONTRAST);
    const best = readable || candidates.sort((a, b) => tinycolor.readability(b, bg) - tinycolor.readability(a, bg))[0];
    colorDecl.value = `${best}${important}`;
    contrastFixes += 1;
};

const atRuleContext = (rule) => {
    const parts = [];
    let node = rule.parent;
    while (node && node.type !== 'root') {
        if (node.type === 'atrule') {
            if (SKIP_AT_RULES.test(node.name)) return null;
            parts.unshift(`@${node.name} ${node.params}`);
        }
        node = node.parent;
    }
    return parts.join(' | ');
};

const prefixSelector = (selector) => {
    const s = selector.trim();
    if (/^html\b/.test(s)) return s.replace(/^html/, 'html.dark-mode');
    if (/^:root\b/.test(s)) return s;
    return `html.dark-mode ${s}`;
};

const compile = (entry) => sass.compile(entry, {
    loadPaths: LOAD_PATHS,
    quietDeps: true,
    logger: sass.Logger.silent,
    style: 'expanded'
}).css;

const startsWithAllowed = (selector) => {
    const s = selector.trim();
    return GLOBAL_ALLOW.some((cls) => s === cls || s.startsWith(`${cls} `) || s.startsWith(`${cls}.`) ||
        s.startsWith(`${cls}:`) || s.startsWith(`${cls}__`) || s.startsWith(`${cls}-`) || s.startsWith(`${cls}>`));
};

const collect = (css, selectorFilter, bucket, seen) => {
    const root = postcss.parse(css);
    root.walkRules((rule) => {
        const context = atRuleContext(rule);
        if (context === null) return;
        const selectors = rule.selectors.filter(selectorFilter);
        if (!selectors.length) return;

        // restoreColor: a hover/active/focus state of a skinned button. It usually inherits its text color from the
        // base rule, which is now gray-60, so give it back the text color it had in the light theme.
        const emit = (sels, { buttonSkin = false, restoreColor = null, mode = '' } = {}) => {
            if (!sels.length) return;
            const declarations = [];
            let hasColor = false;
            let originalColor = null;
            rule.each((node) => {
                if (node.type !== 'decl') return;
                if (node.prop.toLowerCase() === 'color') {
                    hasColor = true;
                    originalColor = node.value;
                }
                declarations.push(...mirrorDeclaration(node, buttonSkin, mode));
            });
            // a blue button that inherits its text color still needs the gray-60 text on its new white background
            if ((buttonSkin || mode === 'whiteState') && !hasColor) declarations.push({ prop: 'color', value: BUTTON_TEXT });
            if (restoreColor && !hasColor) declarations.push({ prop: 'color', value: restoreColor });
            // white buttons look the same at rest, hover and active, so give those states a visible cue
            if (mode === 'whiteState' || buttonSkin) {
                const cue = HOVER_CUES.find(({ state }) => state.test(sels.join(',')));
                if (cue) declarations.push(...cue.declarations);
            }
            if (buttonSkin && originalColor) sels.forEach((s) => skinnedButtons.set(s.trim(), originalColor));
            if (mode !== 'island') guardContrast(declarations, originalColor);
            if (!declarations.length) return;
            const body = declarations.map((d) => `${d.prop}: ${d.value};`).join(' ');
            const key = `${context}\u0000${sels.join(',')}\u0000${body}`;
            if (seen.has(key)) return; // exact duplicate of a rule already emitted
            seen.add(key);
            bucket.push({ context, selectors: sels.map(prefixSelector), body });
        };

        const buttonSelectors = hasButtonBlueBackground(rule) ? selectors.filter(isButtonSelector) : [];
        emit(buttonSelectors, { buttonSkin: true });

        const rest = selectors.filter((s) => !buttonSelectors.includes(s));
        const islandSelectors = rest.filter((s) => ISLAND_SELECTOR.test(s));
        emit(islandSelectors, { mode: 'island' });

        const plainSelectors = [];
        rest.filter((s) => !islandSelectors.includes(s)).forEach((s) => {
            const state = s.match(BUTTON_STATE);
            if (!state || !skinnedButtons.has(state[1].trim())) {
                plainSelectors.push(s);
            }
            else if (state[2] === ':hover' || state[2] === ':active') {
                // hover/active of a white button stay white with gray text (focus keeps its own look)
                emit([s], { mode: 'whiteState' });
            }
            else {
                emit([s], { restoreColor: skinnedButtons.get(state[1].trim()) });
            }
        });
        emit(plainSelectors);
    });
};

const render = (entries) => {
    const lines = [];
    let openContext = '';
    // contexts are the enclosing at-rules, outermost first, joined with ' | '; every one of them is opened and closed
    const closeContext = () => {
        if (openContext) lines.push('}'.repeat(openContext.split(' | ').length));
        openContext = '';
    };
    entries.forEach(({ context, selectors, body }) => {
        if (context !== openContext) {
            closeContext();
            if (context) {
                context.split(' | ').forEach((atRule) => lines.push(`${atRule} {`));
                openContext = context;
            }
        }
        lines.push(`${selectors.join(',\n')} { ${body} }`);
    });
    closeContext();
    return lines.join('\n');
};

const main = () => {
    const seen = new Set();
    const entries = [];

    // 1. everything under the search page wrapper
    collect(compile(SEARCH_PAGE_ENTRY), (sel) => sel.trim().startsWith('.usa-da-search-page'), entries, seen);
    // 2. shared shell + modals from the global stylesheet
    collect(compile(GLOBAL_ENTRY), startsWithAllowed, entries, seen);

    const banner = [
        '// GENERATED FILE - do not edit by hand. Run `npm run build-dark-mode` (scripts/darkMode/generateDarkMode.js).',
        '// Mirrors every solid background / text / svg / border color rule under html.dark-mode with the dark palette.',
        `// ${entries.length} rules.`,
        ''
    ].join('\n');
    fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
    fs.writeFileSync(OUTPUT, `${banner}${render(entries)}\n`);
    const kb = Math.round(fs.statSync(OUTPUT).size / 1024);
    console.log(`Wrote ${path.relative(ROOT, OUTPUT)}: ${entries.length} rules, ${kb} KB (${contrastFixes} text colors adjusted to stay >= ${MIN_TEXT_CONTRAST}:1)`);
};

main();
