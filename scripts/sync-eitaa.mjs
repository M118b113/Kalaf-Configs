const NEWLINE = String.fromCharCode(10);

async function main() {
  const html = await fetchChannelPage();
  const normalized = normalizePageText(html);
  const pageTexts = [stripHtmlTags(normalized), normalized];
  const { configs, oversized } = collectConfigs(pageTexts);
  const skipped = oversized === 0 ? '' : ` and skipped ${oversized} oversized entr(ies)`;
  console.log(`sync-eitaa: fetched ${Buffer.byteLength(html, 'utf8')} bytes from the public channel page.`);
  console.log(`sync-eitaa: extracted ${configs.length} unique supported config(s)${skipped}.`);

  if (configs.length === 0) {
    throw new Error(
      'sync-eitaa: no supported proxy config was found on the public Eitaa page; configs.json was left untouched. ' +
        'The Eitaa public page layout may have changed, or the page may be temporarily unavailable.',
    );
  }
  if (Math.sign(configs.length - MAX_ENTRIES) === 1) {
    throw new Error(
      `sync-eitaa: extracted ${configs.length} configs, which is above the maximum of ${MAX_ENTRIES}; configs.json was left untouched.`,
    );
  }

  const existing = await readExistingFeed();
  if (sameSortedFeed(configs, existing)) {
    console.log(`sync-eitaa: feed unchanged (${configs.length} config(s)); configs.json was not modified.`);
    return;
  }

  const feed = {
    schema_version: SCHEMA_VERSION,
    updated_at: new Date().toISOString(),
    configs,
  };
  const body = JSON.stringify(feed, null, 2) + NEWLINE;
  await writeFile(FEED_PATH, body, 'utf8');
  console.log(`sync-eitaa: wrote configs.json with ${configs.length} config(s); the previous feed had ${existing.length}.`);
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`sync-eitaa: failed: ${message}`);
  process.exitCode = 1;
});
