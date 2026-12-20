import { readFile } from 'node:fs/promises';

const path = new URL('../configs.json', import.meta.url);
const feed = JSON.parse(await readFile(path, 'utf8'));
const supported = /^(?:vless|vmess|trojan|ss|ssr|socks5?|http|wireguard|hy2|hysteria2):\/\/[^\s"'&lt;&gt;]{1,16384}$/i;

if (feed.schema_version !== 1) throw new Error('schema_version must be 1');
if (typeof feed.updated_at !== 'string' || Number.isNaN(Date.parse(feed.updated_at))) {
  throw new Error('updated_at must be a valid ISO-8601 timestamp');
}
if (!Array.isArray(feed.configs)) throw new Error('configs must be an array');
if (feed.configs.length > 500) throw new Error('configs cannot contain more than 500 entries');

const seen = new Set();
for (const [index, item] of feed.configs.entries()) {
  const uri = typeof item === 'string' ? item : item?.uri;
  if (typeof uri !== 'string' || !supported.test(uri)) {
    throw new Error(`configs[${index}] is not a supported proxy URI`);
  }
  if (seen.has(uri)) throw new Error(`configs[${index}] is duplicated`);
  seen.add(uri);
}

console.log(`Validated ${feed.configs.length} config(s).`);
