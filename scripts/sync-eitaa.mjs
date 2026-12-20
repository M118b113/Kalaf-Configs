import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FEED_PATH = resolve(ROOT, 'configs.json');
const CHANNEL_URL = 'https://eitaa.com/gsbgvdvjubfcjubdvnjcfnj';
const SCHEMA_VERSION = 1;
const MAX_ENTRIES = 500;
const MAX_URI_LENGTH = 16384;

// Longer schemes must come first to avoid matching a shorter prefix.
const SCHEMES = [
  'hysteria2', 'wireguard', 'socks5', 'trojan', 'vmess', 'vless',
  'ssr', 'socks', 'http', 'hy2', 'ss',
];
const URI_PATTERN = new RegExp(`(?:${SCHEMES.join('|')}):\\/\\/[^\\s"'\\u003c\\u003e]+`, 'gi');

async function fetchChannelPage() {
  const response = await fetch(CHANNEL_URL, {
    method: 'GET',
    redirect: 'follow',
    headers: {
      'user-agent': 'Mozilla/5.0 (compatible; KalafConfigsSync/1.0; +https://github.com/M118b113/Kalaf-Configs)',
      accept: 'text/html,application/xhtml+xml',
    },
    signal: AbortSignal.timeout(20000),
  });

  if (!response.ok) {
    throw new Error(`Eitaa public page returned HTTP ${response.status}; configs.json was left untouched.`);
  }

  return await response.text();
}

function decodeHtmlEntities(value) {
  const named = {
    amp: '&', quot: '"', apos: "'", lt: '\u003c', gt: '\u003e',
    nbsp: ' ', ensp: ' ', emsp: ' ', thinsp: ' ',
  };

  return value.replace(
    /&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt|nbsp|ensp|emsp|thinsp);/gi,
    (match, entity) => {
      const key = entity.toLowerCase();
      if (key.startsWith('#x') || key.startsWith('#')) {
        const isHex = key.startsWith('#x');
        const codePoint = Number.parseInt(isHex ? key.slice(2) : key.slice(1), isHex ? 16 : 10);
        return Number.isFinite(codePoint) && 0x10ffff >= codePoint
          ? String.fromCodePoint(codePoint)
          : match;
      }
      return named[key] ?? match;
    },
  );
}

function decodeEscapes(value) {
  return value
    .replace(/\\u\{([0-9a-f]{1,6})\}/gi, (match, hex) => {
      const codePoint = Number.parseInt(hex, 16);
      return Number.isFinite(codePoint) && 0x10ffff >= codePoint
        ? String.fromCodePoint(codePoint)
        : match;
    })
    .replace(/\\u([0-9a-f]{4})/gi, (match, hex) =>
      String.fromCharCode(Number.parseInt(hex, 16)),
    )
    .replace(/\\x([0-9a-f]{2})/gi, (match, hex) =>
      String.fromCharCode(Number.parseInt(hex, 16)),
    )
    .replace(/\\\//g, '/');
}

function stripHtmlTags(value) {
  return value
    .replace(/\u003c!--[\s\S]*?--\u003e/g, ' ')
    .replace(/\u003c[^\u003e]*\u003e/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function collectConfigs(sources) {
  const unique = new Set();
  let oversized = 0;

  for (const source of sources) {
    for (const match of source.matchAll(URI_PATTERN)) {
      const uri = match[0].replace(/[),.;:!?,؛؟\]]+$/u, '');
      if (!uri) continue;
      if (uri.length > MAX_URI_LENGTH) {
        oversized += 1;
        continue;
      }
      unique.add(uri);
    }
  }

  return { configs: [...unique].sort(), oversized };
}

async function readExistingFeed() {
  let raw;
  try {
    raw = await readFile(FEED_PATH, 'utf8');
  } catch (error) {
    if (error && error.code === 'ENOENT') return [];
    throw error;
  }

  const parsed = JSON.parse(raw);
  if (!parsed || !Array.isArray(parsed.configs)) {
    throw new Error('Existing configs.json is not a valid feed; it was not overwritten.');
  }

  return parsed.configs
    .map((item) => (typeof item === 'string' ? item : item?.uri))
    .filter((item) => typeof item === 'string');
}

function sameSortedFeed(left, right) {
  if (left.length !== right.length) return false;
  const a = [...left].sort();
  const b = [...right].sort();
  return a.every((value, index) => value === b[index]);
}

async function main() {
  const html = await fetchChannelPage();
  const normalized = decodeHtmlEntities(decodeEscapes(html));
  const { configs, oversized } = collectConfigs([normalized, stripHtmlTags(normalized)]);

  console.log(`sync-eitaa: fetched ${Buffer.byteLength(html, 'utf8')} bytes from the public Eitaa page.`);
  console.log(`sync-eitaa: extracted ${configs.length} unique supported config(s); skipped ${oversized} oversized entr(ies).`);

  if (configs.length === 0) {
    throw new Error('No supported proxy URI was found. configs.json was left untouched; the page may be unavailable or its markup may have changed.');
  }
  if (configs.length > MAX_ENTRIES) {
    throw new Error(`Extracted ${configs.length} entries, above the maximum of ${MAX_ENTRIES}. configs.json was left untouched.`);
  }

  const existing = await readExistingFeed();
  if (sameSortedFeed(configs, existing)) {
    console.log(`sync-eitaa: feed unchanged (${configs.length} config(s)); no write needed.`);
    return;
  }

  const feed = {
    schema_version: SCHEMA_VERSION,
    updated_at: new Date().toISOString(),
    configs,
  };
  await writeFile(FEED_PATH, `${JSON.stringify(feed, null, 2)}\n`, 'utf8');
  console.log(`sync-eitaa: updated configs.json with ${configs.length} config(s).`);
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`sync-eitaa: failed: ${message}`);
  process.exitCode = 1;
});
