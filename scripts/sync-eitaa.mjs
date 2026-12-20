async function main() {
  const signal = AbortSignal.timeout(20000);
  const resp = await fetch(CHANNEL_URL, {
    signal,
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', 'Accept': 'text/html' },
    redirect: 'follow'
  });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const html = await resp.text();

  const normalized = decodeEscapes(decodeHtml(html));
  const stripped = normalized.replace(/<!--[\s\S]*?-->|<[^>]*>/g, ' ');

  const configs = new Set();
  const pattern = new RegExp(`(?:${SCHEMES.join('|')}):\\/\\/[^\\s"'<>]+`, 'gi');

  [stripped, normalized].forEach(src => {
    let match;
    while ((match = pattern.exec(src)) !== null) {
      let uri = match[0].replace(/[.,!?;:]+$/, '');
      if (uri.length <= MAX_URI_LENGTH) configs.add(uri);
    }
  });

  const extracted = Array.from(configs).sort();
  if (extracted.length === 0) throw new Error('Zero configs extracted');
  if (extracted.length > MAX_ENTRIES) throw new Error(`Too many configs: ${extracted.length}`);

  let existing = { configs: [] };
  try {
    existing = JSON.parse(await readFile(FEED_PATH, 'utf8'));
  } catch {}

  const currentList = (existing.configs || []).map(c => typeof c === 'string' ? c : c.uri).sort();
  if (JSON.stringify(currentList) === JSON.stringify(extracted)) {
    console.log(`Unchanged: ${extracted.length} configs`);
    return;
  }

  await writeFile(FEED_PATH, JSON.stringify({
    schema_version: SCHEMA_VERSION,
    updated_at: new Date().toISOString(),
    configs: extracted
  }, null, 2));
  console.log(`Updated: ${extracted.length} configs`);
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
