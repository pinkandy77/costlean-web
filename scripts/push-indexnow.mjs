#!/usr/bin/env node
/**
 * Reads all <loc> URLs from dist/sitemap.xml and submits them to Microsoft Bing & IndexNow.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sitemapPath = path.resolve(__dirname, '../dist/sitemap.xml');

const HOST = 'www.costlean.com';
const KEY = '7c4e9a2b6d8f1e3a5c7b9d0e2f4a6b8c';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;

if (!fs.existsSync(sitemapPath)) {
  console.error(`[indexnow] dist/sitemap.xml not found at ${sitemapPath}. Run "npm run build" first.`);
  process.exit(1);
}

const xml = fs.readFileSync(sitemapPath, 'utf-8');
const urls = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1].trim());

if (urls.length === 0) {
  console.error('[indexnow] No <loc> URLs found in dist/sitemap.xml');
  process.exit(1);
}

const payload = {
  host: HOST,
  key: KEY,
  keyLocation: KEY_LOCATION,
  urlList: urls,
};

for (const endpoint of ['https://api.indexnow.org/indexnow', 'https://www.bing.com/indexnow']) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });
  const body = await res.text();
  console.log(`[indexnow] ${endpoint} -> HTTP ${res.status} (${urls.length} URLs submitted) ${body}`.trim());
}
