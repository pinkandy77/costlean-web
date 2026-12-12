#!/usr/bin/env node
/**
 * CostLean AI — Automated Content, Schema & Zero-Doxxing Prebuild Gatekeeper
 * Executed automatically via `npm run prebuild` before every `astro build`.
 *
 * Public-Repository Security Design:
 * All protected personal, institutional, client, and compliance tokens are stored
 * exclusively as irreversible salted SHA-256 digests (`sha256("costlean-guard-v1:" + token.toLowerCase())`).
 * Zero sensitive strings or reversible character-escape sequences exist in this file,
 * and this script scans its own source file during every execution.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const ALLOWED_AUTHORS = new Set(['Andy', 'Dr. Ye', '叶博士', '葉博士']);
const ALLOWED_LANGS = new Set(['en', 'zh', 'ja']);
const ALLOWED_CTA_TYPES = new Set(['scanner', 'workbench', 'none']);

const GUARD_SALT = 'costlean-guard-v1:';

// Irreversible salted SHA-256 token & 2/3/4-gram blocklist:
// sha256("costlean-guard-v1:" + token.toLowerCase())
const PROTECTED_TOKEN_DIGESTS = new Set([
  '06235477ab75e6a5c31f661d98e1a2e2c0649a32035e751961683409f0926081',
  '0f4fe03c04f88f782fa836d7d1102c26afe74038e13c1e4190c1533eafb344db',
  '2e311f3ba4d23da688de3f7329e8cca5577ab2b6d220d749e12d3e26ba42bfe9',
  '37247366b09f744949c70a82df4caa3e7e957c07cad87e6539b264a66fffce66',
  '3c6111202731b5118d1dc2ce200b7a4b14f0c1f22003f3462341ae3411b3995a',
  '400214fe61d4bd9a6d335bc7114f8b8e4f4f7f18e75c48b4916fb14da2d932f3',
  '41edc85b0131a77d71b592fd178cd4ae8fc63fa43c7ec6f56c14ca58b1459cb5',
  '57ef91d0098154d271579fb35a53bcac0671c87864f071882ed96beb1a4bf23c',
  '5825279ecd3f9fdc3e811d90991abe57694cf168542b1c28a90d4fbd11989fb2',
  '58990cdffcb52a9bb5d2021e4bf1413a44ac27c4c4b785d11f2011d44f5601f6',
  '63aa4f2f00c54015a281f9bab05f37926fd2267ca7f87e4e20376d69066ed7ea',
  '65aab04e8499d8f0352ecaf012326a2cf92f5b7acf279122d9f4e186767bf2ff',
  '8b6365c2cdddeb00f7f70710dfef9b773ea5b6599ad053a4a6d504842ebbb393',
  '97bc0631ad7d06d9366abe79e9a2066b6bec6570fecd8bfb341585cfaab29c33',
  '9c2aacddbc835c71f9e3286a787232fbe5f5edcbdfb9609ed3e74f564fd72585',
  '9ee6b3fb5a8bcf9cc736bcd48744095038abd8876e415d441f8076510aaff6dd',
  'a26ab4c6f644286d45a053a057576c2c8da2a6f5eafb8ece7a768eea12d749d5',
  'a6119145eec043ef45f5e0e88cb4100d05b1cafd48e638fc5c26c77f337ee60d',
  'b0eef127b93f20d3cfda421490209a67e818fb39307ac342701f78e010dfc22c',
  'b50774a2e91f3e789cdcbb18c9ffb4298f2046e547e703223b15ab9107077457',
  'cf42f499c9050b7dc00f2a6ef34fdca8e8286c7f44415a408d7514a8bcb8a131',
  'd2c1ec789fb896fd74e4a53e490db9fbd03e5fc84d30b33783706f5d9ae13695',
  'e13433924819d7cd58d8abe070d1a10f2bc76910a03302cde43d944d1995f2f2',
  'e27c6d0e22da6f034414711d2d722e4a2deeb21090c41f783b2dd789fb617ac0',
  'e81a51dffdcc26109a56ac8af5dbb631368df94ebeb4d24018e1d0316a5e37b3',
  'eee7a366fbd9677af63ff298963ee0671aafcb2cafbb7317f2876b12651a6562',
  'f1f651802907de80753ebf443cfece530edacd133343e78478cfdedf83cf461d',
  'f2f8e959ed0e8a9935db417361f411ade0658e8df4b270864e373a6bb923b356',
  'fae54ec54c0139d1afe88cb113ee27544b13095c66b2207ae1616a2f1e781cd3',
  'fc9a81a35461580a23b9b191d1ae9aa6a2810c318e06675242063d53d6cd23ad',
]);

// Pure structural format detectors (contain zero secret identifiers)
const STRUCTURAL_RULES = [
  {
    id: 'BARE_169_SERVER_IP',
    desc: 'Bare 169.x.x.x server IPv4 address',
    regex: /\b169\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/,
  },
  {
    id: 'LOCAL_WINDOWS_FILESYSTEM_PATH',
    desc: 'Local Windows drive-letter filesystem path',
    regex: /\b[A-Za-z]:\\(?:[A-Za-z0-9_.\u4e00-\u9fff-]{2,}\\)+/,
  },
];

// Strict Zero-Emoji detector covering Extended_Pictographic (excluding plain non-VS16 ©/®/™/↗ glyphs), dingbats, stars, and variation selectors
const EMOJI_REGEX =
  /(?:(?![\u00A9\u00AE\u2122\u2197])\p{Extended_Pictographic}|\uFE0F|[\u2600-\u27BF]|[\u{1F000}-\u{1FAFF}])/u;

function sha256Hex(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function saltedTokenDigest(token) {
  return crypto
    .createHash('sha256')
    .update(GUARD_SALT + token.toLowerCase(), 'utf8')
    .digest('hex');
}

function extractCandidateTokens(line) {
  const candidates = new Set();

  // 1. ASCII identifier tokens [a-z0-9_-]{3,} and pure alphanumeric sub-parts
  const asciiMatches = line.match(/[A-Za-z0-9_-]{3,}/g) || [];
  for (const tok of asciiMatches) {
    // Skip 64-char hex SHA-256 digests
    if (/^[a-f0-9]{64}$/i.test(tok)) continue;
    candidates.add(tok.toLowerCase());
    for (const part of tok.split(/[_-]+/)) {
      if (part.length >= 3) candidates.add(part.toLowerCase());
    }
  }

  // 2. Adjacent 2-word ASCII bigrams (e.g. two-word regional or brand phrases)
  const words = line.match(/[A-Za-z]{2,}/g) || [];
  for (let i = 0; i + 1 < words.length; i++) {
    candidates.add(`${words[i].toLowerCase()} ${words[i + 1].toLowerCase()}`);
  }

  // 3. Currency code + dollar prefix tokens (e.g. XX$)
  const currencyPrefixes = line.match(/[A-Za-z]{2,4}\$/g) || [];
  for (const cp of currencyPrefixes) {
    candidates.add(cp.toLowerCase());
  }

  // 4. Sliding 2/3/4-character n-grams across contiguous Chinese character runs
  const cjkRuns = line.match(/[\u4e00-\u9fff]{2,}/g) || [];
  for (const run of cjkRuns) {
    for (const win of [2, 3, 4]) {
      for (let i = 0; i + win <= run.length; i++) {
        candidates.add(run.slice(i, i + win));
      }
    }
  }

  return candidates;
}

function stripFencedCodeBlocks(markdown) {
  return markdown.replace(/```[\s\S]*?```/g, '');
}

function unquoteYamlScalar(raw) {
  const s = raw.trim();
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  ) {
    return s.slice(1, -1).replace(/\\"/g, '"');
  }
  return s;
}

function parseFrontmatterAndBody(content, relPath, errors) {
  const normalized = content.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    errors.push(`[${relPath}] Missing opening YAML frontmatter delimiter (---).`);
    return null;
  }
  const closingIdx = normalized.indexOf('\n---\n', 4);
  if (closingIdx === -1) {
    errors.push(`[${relPath}] Missing closing YAML frontmatter delimiter (---).`);
    return null;
  }

  const yamlText = normalized.slice(4, closingIdx);
  const body = normalized.slice(closingIdx + 5);
  const data = {};
  const lines = yamlText.split('\n');
  let activeListKey = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim() || line.trim().startsWith('#')) continue;

    const listItemMatch = line.match(/^\s+-\s+(.*)$/);
    if (listItemMatch && activeListKey) {
      data[activeListKey].push(unquoteYamlScalar(listItemMatch[1]));
      continue;
    }

    const kvMatch = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!kvMatch) {
      errors.push(`[${relPath}] Unrecognized YAML frontmatter syntax at line ${i + 2}: "${line}"`);
      continue;
    }

    const [, key, rawVal] = kvMatch;
    const trimmedVal = rawVal.trim();
    activeListKey = null;

    if (trimmedVal === '') {
      data[key] = [];
      activeListKey = key;
    } else if (trimmedVal.startsWith('[') && trimmedVal.endsWith(']')) {
      const inner = trimmedVal.slice(1, -1).trim();
      data[key] = inner
        ? inner.split(',').map((item) => unquoteYamlScalar(item))
        : [];
    } else if (trimmedVal === 'true' || trimmedVal === 'false') {
      data[key] = trimmedVal === 'true';
    } else {
      data[key] = unquoteYamlScalar(trimmedVal);
    }
  }

  return { data, body };
}

function walkFiles(dirPath, filterFn = () => true) {
  const results = [];
  if (!fs.existsSync(dirPath)) return results;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, filterFn));
    } else if (entry.isFile() && filterFn(fullPath)) {
      results.push(fullPath);
    }
  }
  return results;
}

function scanComplianceAndEmoji(fullPath, errors) {
  const relPath = path.relative(ROOT, fullPath).replace(/\\/g, '/');
  const content = fs.readFileSync(fullPath, 'utf8');
  const lines = content.split(/\r?\n/);

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const lineNo = idx + 1;

    for (const rule of STRUCTURAL_RULES) {
      if (rule.regex.test(line)) {
        errors.push(`[${relPath}:${lineNo}] Structural violation (${rule.id}): ${rule.desc}`);
      }
    }

    const candidates = extractCandidateTokens(line);
    for (const candidate of candidates) {
      const digest = saltedTokenDigest(candidate);
      if (PROTECTED_TOKEN_DIGESTS.has(digest)) {
        errors.push(
          `[${relPath}:${lineNo}] Zero-Doxxing / compliance blocklist hit (digest=${digest.slice(0, 12)}...)`
        );
      }
    }

    const emojiMatch = line.match(EMOJI_REGEX);
    if (emojiMatch) {
      const codePoint = emojiMatch[0].codePointAt(0)?.toString(16).toUpperCase();
      errors.push(
        `[${relPath}:${lineNo}] Zero-Emoji violation: detected character U+${codePoint}`
      );
    }
  }
}

function main() {
  const errors = [];

  // 1. Verify required CMS, OAuth Worker, and default OG files
  const requiredStaticFiles = [
    'public/admin/index.html',
    'public/admin/config.yml',
    'public/images/blog/.gitkeep',
    'public/og/default-og.svg',
    'cloudflare-oauth-worker/worker.js',
    'cloudflare-oauth-worker/wrangler.toml',
    'cloudflare-oauth-worker/README.md',
  ];

  for (const rel of requiredStaticFiles) {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) {
      errors.push(`[MISSING_FILE] Required asset missing: ${rel}`);
    } else if (!rel.endsWith('.gitkeep') && fs.statSync(abs).size === 0) {
      errors.push(`[EMPTY_FILE] Required asset is empty: ${rel}`);
    }
  }

  const cmsConfigPath = path.join(ROOT, 'public/admin/config.yml');
  if (fs.existsSync(cmsConfigPath)) {
    const cmsYaml = fs.readFileSync(cmsConfigPath, 'utf8');
    if (!cmsYaml.includes('repo: pinkandy77/costlean-web')) {
      errors.push('[public/admin/config.yml] Must bind repo: pinkandy77/costlean-web.');
    }
    if (!cmsYaml.includes('publish_mode: editorial_workflow')) {
      errors.push('[public/admin/config.yml] Must enable publish_mode: editorial_workflow.');
    }
    if (!cmsYaml.includes('structure: multiple_folders')) {
      errors.push('[public/admin/config.yml] Must configure i18n multiple_folders structure.');
    }
  }

  // 2. Parse and validate all blog articles
  const blogRoot = path.join(ROOT, 'src/content/blog');
  const articleFiles = walkFiles(blogRoot, (f) => /\.(md|mdx)$/i.test(f));

  if (articleFiles.length === 0) {
    errors.push('[src/content/blog] No blog articles found.');
  }

  const postsByLangAndKey = new Map();
  const parsedArticles = [];

  for (const filePath of articleFiles) {
    const relPath = path.relative(ROOT, filePath).replace(/\\/g, '/');
    const rawContent = fs.readFileSync(filePath, 'utf8');
    const parsed = parseFrontmatterAndBody(rawContent, relPath, errors);
    if (!parsed) continue;

    const { data, body } = parsed;
    const relFromBlog = path.relative(blogRoot, filePath).replace(/\\/g, '/');
    const folderLang = relFromBlog.split('/')[0];
    const fileSlug = path.basename(filePath).replace(/\.(md|mdx)$/i, '');

    if (!data.title || typeof data.title !== 'string' || data.title.trim().length < 8) {
      errors.push(`[${relPath}] Frontmatter "title" is required (min 8 chars).`);
    }
    if (!data.description || typeof data.description !== 'string' || data.description.trim().length < 16) {
      errors.push(`[${relPath}] Frontmatter "description" is required (min 16 chars).`);
    }
    if (!ALLOWED_LANGS.has(data.lang) || data.lang !== folderLang) {
      errors.push(`[${relPath}] Frontmatter "lang" (${data.lang}) must match directory locale (${folderLang}).`);
    }
    if (!data.translationKey || !/^[a-z0-9-]+$/.test(String(data.translationKey))) {
      errors.push(`[${relPath}] Frontmatter "translationKey" is required and must be lowercase kebab-case.`);
    }
    if (!data.category || typeof data.category !== 'string') {
      errors.push(`[${relPath}] Frontmatter "category" is required.`);
    }
    if (!ALLOWED_AUTHORS.has(data.author)) {
      errors.push(
        `[${relPath}] Frontmatter "author" ("${data.author}") must be an anonymized founder enum (Andy / Dr. Ye).`
      );
    }
    if (!data.readTime || typeof data.readTime !== 'string') {
      errors.push(`[${relPath}] Frontmatter "readTime" is required.`);
    }
    if (typeof data.draft !== 'boolean') {
      errors.push(`[${relPath}] Frontmatter "draft" must be an explicit boolean (true/false).`);
    }
    if (!ALLOWED_CTA_TYPES.has(data.ctaType)) {
      errors.push(`[${relPath}] Frontmatter "ctaType" ("${data.ctaType}") must be scanner | workbench | none.`);
    }
    if (!Array.isArray(data.tags) || data.tags.length === 0) {
      errors.push(`[${relPath}] Frontmatter "tags" must be a non-empty array.`);
    }
    if (!Array.isArray(data.keyTakeaways) || data.keyTakeaways.length < 2) {
      errors.push(`[${relPath}] Frontmatter "keyTakeaways" must contain at least 2 items.`);
    }

    const pubDateObj = new Date(data.pubDate);
    if (!data.pubDate || Number.isNaN(pubDateObj.getTime())) {
      errors.push(`[${relPath}] Invalid "pubDate": "${data.pubDate}".`);
    }
    if (data.updatedDate) {
      const updObj = new Date(data.updatedDate);
      if (Number.isNaN(updObj.getTime())) {
        errors.push(`[${relPath}] Invalid "updatedDate": "${data.updatedDate}".`);
      }
    }
    if (data.publishAt) {
      const pubAtObj = new Date(data.publishAt);
      if (Number.isNaN(pubAtObj.getTime())) {
        errors.push(`[${relPath}] Invalid ISO "publishAt": "${data.publishAt}".`);
      }
    }

    if (data.ogImage && typeof data.ogImage === 'string' && data.ogImage.startsWith('/')) {
      const ogDiskPath = path.join(ROOT, 'public', data.ogImage.replace(/^\/+/, ''));
      if (!fs.existsSync(ogDiskPath)) {
        errors.push(`[${relPath}] Referenced ogImage does not exist on disk: public${data.ogImage}`);
      } else if (fs.statSync(ogDiskPath).size > 512 * 1024) {
        errors.push(`[${relPath}] Referenced ogImage exceeds 500KB budget: public${data.ogImage}`);
      }
    }

    const proseOnly = stripFencedCodeBlocks(body);
    if (/^\s*import\s+.*?\s+from\s+['"].*?['"]/m.test(proseOnly)) {
      errors.push(
        `[${relPath}] Inline ESM import detected in article body. Keep articles pure Markdown and configure frontmatter ctaType instead.`
      );
    }
    if (/<SavingsCtaBox\b/.test(proseOnly)) {
      errors.push(
        `[${relPath}] Inline <SavingsCtaBox /> JSX tag detected in article body. Use frontmatter ctaType instead.`
      );
    }
    if (/\[[^\]]*\]\(\s*\)/.test(proseOnly) || /<a\b[^>]*>\s*<\/a>/i.test(proseOnly)) {
      errors.push(`[${relPath}] Empty Markdown link or empty <a> tag detected.`);
    }

    const mapKey = `${data.lang}:${data.translationKey}`;
    if (postsByLangAndKey.has(mapKey)) {
      errors.push(
        `[${relPath}] Duplicate translationKey "${data.translationKey}" for locale "${data.lang}" (conflicts with ${postsByLangAndKey.get(mapKey).relPath}).`
      );
    } else {
      const record = { relPath, fileSlug, data, sha256: sha256Hex(rawContent) };
      postsByLangAndKey.set(mapKey, record);
      parsedArticles.push(record);
    }
  }

  // 3. Verify bidirectional translation integrity when translationSlug is declared
  for (const item of parsedArticles) {
    const oppositeLang = item.data.lang === 'en' ? 'zh' : 'en';
    if (item.data.translationSlug) {
      const counterpart = postsByLangAndKey.get(`${oppositeLang}:${item.data.translationKey}`);
      if (!counterpart) {
        errors.push(
          `[${item.relPath}] Declared translationSlug "${item.data.translationSlug}" (translationKey "${item.data.translationKey}") has no matching "${oppositeLang}" counterpart.`
        );
      } else if (counterpart.fileSlug !== item.data.translationSlug) {
        errors.push(
          `[${item.relPath}] Declared translationSlug "${item.data.translationSlug}" does not match counterpart filename "${counterpart.fileSlug}".`
        );
      }
    }
  }

  // 4. Run Zero-Doxxing, Brand Desensitization & Zero-Emoji scan across owned files AND this script itself
  const scanTargets = [
    __filename,
    ...articleFiles,
    ...walkFiles(path.join(ROOT, 'src/components/blog')),
    ...walkFiles(path.join(ROOT, 'src/components/home')),
    ...walkFiles(path.join(ROOT, 'src/components/scanner')),
    ...walkFiles(path.join(ROOT, 'src/components/legal')),
    ...walkFiles(path.join(ROOT, 'src/pages/blog')),
    ...walkFiles(path.join(ROOT, 'src/pages/zh')),
    ...walkFiles(path.join(ROOT, 'src/pages/ja')),
    ...walkFiles(path.join(ROOT, 'src/pages/scanner')),
    ...walkFiles(path.join(ROOT, 'src/pages/pricing')),
    ...walkFiles(path.join(ROOT, 'src/pages/terms')),
    ...walkFiles(path.join(ROOT, 'src/pages/privacy')),
    ...walkFiles(path.join(ROOT, 'src/pages/acceptable-use')),
    ...walkFiles(path.join(ROOT, 'public/admin')),
    ...walkFiles(path.join(ROOT, 'public/og'), (p) => !p.endsWith('.png')),
    ...walkFiles(path.join(ROOT, 'cloudflare-oauth-worker')),
    path.join(ROOT, 'src/layouts/BaseLayout.astro'),
    path.join(ROOT, 'src/site.config.ts'),
    path.join(ROOT, 'src/scripts/scannerEngine.ts'),
    path.join(ROOT, 'src/content.config.ts'),
    path.join(ROOT, 'src/lib/blog.ts'),
    path.join(ROOT, 'src/pages/index.astro'),
    path.join(ROOT, 'src/pages/sitemap.xml.ts'),
    path.join(ROOT, 'src/pages/rss.xml.ts'),
    path.join(ROOT, 'src/pages/llms.txt.ts'),
    path.join(ROOT, 'public/robots.txt'),
    path.join(ROOT, 'README.md'),
  ].filter((p) => fs.existsSync(p) && !p.endsWith('.gitkeep'));

  for (const target of scanTargets) {
    scanComplianceAndEmoji(target, errors);
  }

  if (errors.length > 0) {
    console.error(`\n[verify-content] FAILED with ${errors.length} violation(s):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  const enCount = parsedArticles.filter((a) => a.data.lang === 'en' && !a.data.draft).length;
  const zhCount = parsedArticles.filter((a) => a.data.lang === 'zh' && !a.data.draft).length;
  const jaCount = parsedArticles.filter((a) => a.data.lang === 'ja' && !a.data.draft).length;
  console.log(
    `[verify-content] PASS — Verified ${parsedArticles.length} articles (${enCount} EN + ${zhCount} ZH + ${jaCount} JA active), ${scanTargets.length} files scanned (incl. self-scan; 0 doxxing, 0 regional violations, 0 inline JSX, 0 emojis).`
  );
}

main();
