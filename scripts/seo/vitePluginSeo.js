import fs from 'fs';
import path from 'path';
import {
    homePageMetaTags,
    aboutPageMetaTags,
    accessibilityPageMetaTags,
    privacyPageMetaTags,
    foiaPageMetaTags,
    dbInfoPageMetaTags,
    explorerPageMetaTags,
    agencyLandingPageMetaTags,
    covidPageMetaTags,
    covidDataSourcesMetaTags,
    dataDictionaryPageMetaTags,
    keywordPageMetaTags,
    recipientLandingPageMetaTags,
    stateLandingPageMetaTags,
    accountLandingPageMetaTags,
    downloadAwardPageMetaTags,
    trainingVideosMetaTags,
    analystGuideMetaTags,
    aboutTheDataMetaTags
} from '../../src/js/helpers/metaTagHelper.js';

/**
 * Build-time SEO / agent-readability plugin.
 *
 * The app is a client-rendered SPA: index.html ships an empty <div id="app">, and titles, descriptions,
 * canonicals and Open Graph tags are only added by React Helmet after JS runs. Crawlers and AI agents that
 * do not execute JS (most LLM fetchers) therefore see nothing. This plugin runs after the bundle is written
 * and, for each static route, emits dist/<route>/index.html containing:
 *   - route-specific <title>, meta description, canonical, Open Graph and Twitter tags
 *   - schema.org JSON-LD (WebSite + Organization on every page, WebPage on route pages)
 *   - a crawlable text/link block inside #app (React replaces it on mount, so users never see it)
 * Metadata comes from helpers/metaTagHelper.js, the same source the runtime uses, so the two cannot drift.
 */

const SITE = 'https://www.usaspending.gov';

// route -> metadata. Dynamic pages (award, recipient, agency detail...) need API data and are out of scope here.
const STATIC_ROUTES = {
    '/': homePageMetaTags,
    '/about': aboutPageMetaTags,
    '/about/accessibility': accessibilityPageMetaTags,
    '/about/privacy': privacyPageMetaTags,
    '/about/foia': foiaPageMetaTags,
    '/db_info': dbInfoPageMetaTags,
    '/explorer': explorerPageMetaTags,
    '/agency': agencyLandingPageMetaTags,
    '/disaster/covid-19': covidPageMetaTags,
    '/disaster/covid-19/data-sources': covidDataSourcesMetaTags,
    '/data-dictionary': dataDictionaryPageMetaTags,
    '/keyword_search': keywordPageMetaTags,
    '/recipient': recipientLandingPageMetaTags,
    '/state': stateLandingPageMetaTags,
    '/federal_account': accountLandingPageMetaTags,
    '/download_center': downloadAwardPageMetaTags,
    '/training-videos': trainingVideosMetaTags,
    '/federal-spending-guide': analystGuideMetaTags,
    '/data-sources': aboutTheDataMetaTags
};

// Plain links so an agent can discover the main sections without running JS.
const SECTION_LINKS = [
    ['/search', 'Award Search: find federal contracts, grants, loans and other awards'],
    ['/explorer', 'Spending Explorer: federal spending by budget function, agency and object class'],
    ['/agency', 'Agency profiles'],
    ['/recipient', 'Recipient profiles'],
    ['/state', 'State profiles'],
    ['/federal_account', 'Federal account profiles'],
    ['/download_center', 'Download Center: bulk award and account data'],
    ['/data-dictionary', 'Data Dictionary'],
    ['/disaster/covid-19', 'COVID-19 spending'],
    ['/about', 'About USAspending']
];

const esc = (s = '') => String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

// JSON inside <script> must not be able to close the tag
const jsonLd = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

const baseGraph = [
    {
        '@type': 'WebSite',
        '@id': `${SITE}/#website`,
        url: SITE,
        name: 'USAspending.gov',
        potentialAction: {
            '@type': 'SearchAction',
            target: `${SITE}/keyword_search/{search_term_string}`,
            'query-input': 'required name=search_term_string'
        }
    },
    {
        '@type': 'Organization',
        '@id': `${SITE}/#org`,
        name: 'USAspending.gov',
        url: SITE,
        parent: { '@type': 'GovernmentOrganization', name: 'U.S. Department of the Treasury, Bureau of the Fiscal Service' },
        sameAs: ['https://x.com/usaspending']
    }
];

const buildHead = (route, meta) => {
    const canonical = route === '/' ? SITE : `${SITE}${route}`;
    const graph = [...baseGraph];
    if (route !== '/') {
        graph.push({
            '@type': 'WebPage',
            '@id': `${canonical}#webpage`,
            url: canonical,
            name: meta.og_title,
            description: meta.og_description?.trim(),
            isPartOf: { '@id': `${SITE}/#website` }
        });
    }
    return [
        `<title>${esc(meta.og_title)}</title>`,
        `<meta name="description" content="${esc(meta.og_description?.trim())}" />`,
        `<link rel="canonical" href="${canonical}" />`,
        `<meta property="og:url" content="${canonical}" />`,
        `<meta property="og:title" content="${esc(meta.og_title)}" />`,
        `<meta property="og:description" content="${esc(meta.og_description?.trim())}" />`,
        `<meta property="og:site_name" content="${esc(meta.og_site_name)}" />`,
        `<meta property="og:image" content="${esc(meta.og_image)}" />`,
        `<meta name="twitter:title" content="${esc(meta.og_title)}" />`,
        `<meta name="twitter:description" content="${esc(meta.og_description?.trim())}" />`,
        `<meta name="twitter:image" content="${esc(meta.og_image)}" />`,
        jsonLd({ '@context': 'https://schema.org', '@graph': graph })
    ].join('\n    ');
};

const buildBody = (meta) => `<main data-prerendered="true">
        <h1>${esc(meta.og_title.split('|')[0].trim())}</h1>
        <p>${esc(meta.og_description?.trim())}</p>
        <nav aria-label="Site sections"><ul>
${SECTION_LINKS.map(([href, label]) => `            <li><a href="${href}">${esc(label)}</a></li>`).join('\n')}
        </ul></nav>
    </main>`;

export default function seoPrerender() {
    let outDir;
    return {
        name: 'usaspending-seo-prerender',
        apply: 'build',
        configResolved(config) {
            outDir = path.resolve(config.root, config.build.outDir);
        },
        closeBundle() {
            const templatePath = path.join(outDir, 'index.html');
            if (!fs.existsSync(templatePath)) return;
            const template = fs.readFileSync(templatePath, 'utf8');

            // drop the generic title so each page carries exactly one
            const stripped = template.replace(/<title>[^<]*<\/title>/, '');
            let written = 0;
            Object.entries(STATIC_ROUTES).forEach(([route, meta]) => {
                const html = stripped
                    .replace('</head>', `    ${buildHead(route, meta)}\n</head>`)
                    .replace('<div id="app"></div>', `<div id="app">${buildBody(meta)}</div>`);
                const file = route === '/' ? templatePath : path.join(outDir, route, 'index.html');
                fs.mkdirSync(path.dirname(file), { recursive: true });
                fs.writeFileSync(file, html);
                written += 1;
            });
            // eslint-disable-next-line no-console
            console.log(`[seo] wrote ${written} prerendered route shells`);
        }
    };
}
