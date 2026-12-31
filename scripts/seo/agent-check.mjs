#!/usr/bin/env node
/**
 * Agent-visibility check. Fetches pages the way a non-JS crawler / LLM fetch tool does (plain HTTP GET, no
 * script execution) and scores what the agent can actually read.
 *
 *   node scripts/seo/agent-check.mjs https://www.usaspending.gov            # "before" (current production)
 *   node scripts/seo/agent-check.mjs http://localhost:4173                  # "after"  (npm run prod && npm run preview)
 *   node scripts/seo/agent-check.mjs http://localhost:4173 /about /explorer # specific paths
 *   add --json for machine-readable output
 */
const args = process.argv.slice(2);
const asJson = args.includes('--json');
const positional = args.filter((a) => !a.startsWith('--'));
const base = (positional[0] || 'http://localhost:4173').replace(/\/$/, '');
const paths = positional.slice(1).length ? positional.slice(1) : ['/', '/about', '/explorer', '/agency', '/data-dictionary', '/disaster/covid-19'];

const UA = 'Mozilla/5.0 (compatible; AgentVisibilityCheck/1.0; no-js)';
const get = async (url) => {
    try {
        const res = await fetch(url, { headers: { 'user-agent': UA }, redirect: 'follow' });
        return { status: res.status, text: await res.text() };
    }
    catch (e) {
        return { status: 0, text: '' };
    }
};

const first = (re, s) => (s.match(re) || [])[1]?.trim();

const checkPage = async (p) => {
    const { status, text: html } = await get(base + p);
    const body = first(/<body[^>]*>([\s\S]*)<\/body>/i, html) || '';
    const visible = body
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    const title = first(/<title>([^<]*)<\/title>/i, html);
    const checks = {
        'HTTP 200': status === 200,
        'specific <title>': !!title && title !== 'USAspending.gov',
        'meta description': !!first(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i, html),
        'canonical link': /<link[^>]+rel="canonical"/i.test(html),
        'Open Graph tags': /property="og:title"/i.test(html),
        'JSON-LD': /application\/ld\+json/i.test(html),
        'readable text >= 100 chars': visible.length >= 100,
        'crawlable links >= 5': (body.match(/<a\s[^>]*href=/gi) || []).length >= 5
    };
    const passed = Object.values(checks).filter(Boolean).length;
    return { path: p, title, visibleChars: visible.length, checks, score: Math.round((passed / Object.keys(checks).length) * 100) };
};

const checkSite = async () => {
    const [robots, llms, sitemap] = await Promise.all(['/robots.txt', '/llms.txt', '/sitemap.xml'].map((p) => get(base + p)));
    // an SPA host often answers unknown paths with index.html + 200, so check the content type of the body too
    const looksLikeHtml = (t) => /<!doctype html|<html/i.test(t);
    return {
        'robots.txt': robots.status === 200 && !looksLikeHtml(robots.text),
        'llms.txt': llms.status === 200 && !looksLikeHtml(llms.text),
        'sitemap.xml': sitemap.status === 200 && !looksLikeHtml(sitemap.text)
    };
};

const [pages, site] = [await Promise.all(paths.map(checkPage)), await checkSite()];
const overall = Math.round(pages.reduce((a, p) => a + p.score, 0) / pages.length);

if (asJson) {
    console.log(JSON.stringify({ base, overall, site, pages }, null, 2));
}
else {
    const mark = (ok) => (ok ? 'PASS' : 'FAIL');
    console.log(`\nAgent visibility report for ${base}  (fetched without running JavaScript)\n`);
    Object.entries(site).forEach(([k, v]) => console.log(`  ${mark(v)}  ${k}`));
    pages.forEach((p) => {
        console.log(`\n  ${p.path}   score ${p.score}/100   title: ${p.title || '(none)'}   readable chars: ${p.visibleChars}`);
        Object.entries(p.checks).filter(([, v]) => !v).forEach(([k]) => console.log(`      missing: ${k}`));
    });
    console.log(`\n  OVERALL AGENT-VISIBILITY SCORE: ${overall}/100\n`);
}
