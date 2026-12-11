#!/usr/bin/env node
/**
 * Submit updated public URLs to IndexNow (Bing, Yandex, Seznam, …).
 *
 * IndexNow lets search engines that support it discover/refresh URLs
 * immediately instead of waiting for a crawl. NOTE: Google does NOT
 * participate in IndexNow — Google discovery is driven by Search Console
 * (see .claude/docs/search-console-setup.md). This covers Bing & co.,
 * which matters because new domains often surface on Bing first.
 *
 * Key: the 32-hex key file must exist at the site root and be reachable at
 * https://solfegepro.com/<key>.txt (IndexNow verifies ownership that way).
 *
 * Usage: node tools/indexnow-submit.js [--dry] [--since <commit>]
 * Omitting --since submits the entire sitemap, for example after a migration.
 *   Reads the key from the *.txt key file at repo root (or INDEXNOW_KEY env).
 */
const fs = require('fs');
const https = require('https');
const { execFileSync } = require('node:child_process');
const { parseArgs } = require('node:util');

const HOST = 'solfegepro.com';
const ORIGIN = `https://${HOST}`;
const { values: options } = parseArgs({ options: { dry: { type: 'boolean' }, since: { type: 'string' } } });

function findKey() {
  if (process.env.INDEXNOW_KEY) return process.env.INDEXNOW_KEY.trim();
  const f = fs.readdirSync('.').find((n) => /^[0-9a-f]{32}\.txt$/.test(n));
  if (!f) throw new Error('IndexNow key file (<32hex>.txt) not found at repo root');
  return f.replace(/\.txt$/, '');
}

function sitemapUrls(xml) {
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  if (!urls.length || urls.some((url) => new URL(url).origin !== ORIGIN)) {
    throw new Error('Sitemap must contain canonical URLs for solfegepro.com.');
  }
  return new Set(urls);
}

function changedUrls(current, previousCommit) {
  if (!/^[a-f0-9]{40}$/.test(previousCommit)) throw new Error('--since requires a full commit SHA.');
  const previous = sitemapUrls(execFileSync('git', ['show', `${previousCommit}:sitemap.xml`], { encoding: 'utf8' }));
  const changedFiles = new Set(execFileSync(
    'git', ['diff', '--name-only', '--no-renames', '-z', previousCommit, 'HEAD', '--'], { encoding: 'utf8' },
  ).split('\0'));

  return [...new Set([...current, ...previous])].filter((url) => {
    const path = decodeURIComponent(new URL(url).pathname).slice(1);
    const file = url.endsWith('/') ? `${path}index.html` : path;
    return !current.has(url) || !previous.has(url) || changedFiles.has(file);
  });
}

function postIndexNow(payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const req = https.request(
      { method: 'POST', hostname: 'api.indexnow.org', path: '/indexnow',
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) } },
      (res) => { let d = ''; res.on('data', (c) => (d += c)); res.on('end', () => resolve({ status: res.statusCode, body: d })); }
    );
    req.setTimeout(20_000, () => req.destroy(new Error('IndexNow request timed out.')));
    req.on('error', reject);
    req.write(body); req.end();
  });
}

(async () => {
  const current = sitemapUrls(fs.readFileSync('sitemap.xml', 'utf8'));
  const urlList = options.since ? changedUrls(current, options.since) : [...current];
  if (!urlList.length) {
    console.log('IndexNow: no changed public URLs to submit.');
    return;
  }
  const key = findKey();
  console.log(`IndexNow: ${urlList.length} URLs.`);
  if (options.dry) { console.log('--dry: not submitting. First 3:', urlList.slice(0, 3)); return; }
  const payload = { host: HOST, key, keyLocation: `${ORIGIN}/${key}.txt`, urlList };
  const r = await postIndexNow(payload);
  console.log(`IndexNow response: HTTP ${r.status} ${r.body || '(empty=accepted)'}`);
  if (![200, 202].includes(r.status)) process.exit(1);
})().catch((e) => { console.error('IndexNow submit failed:', e.message); process.exit(1); });
