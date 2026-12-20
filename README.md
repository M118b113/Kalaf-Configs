

## Eitaa Synchronization
This repository includes an unofficial scraper that syncs configurations from a public Eitaa channel.

- **Source:** [Eitaa Channel](https://eitaa.com/gsbgvdvjubfcjubdvnjcfnj)
- **Feed:** The extracted configs are available in [configs.json](./configs.json).
- **Schedule:** The sync process runs automatically every day at 02:00 UTC via GitHub Actions.
- **Manual Trigger:** The sync can be started manually in the [Actions](../../actions) tab.

**Important Notes:**
- The scraper imports only messages currently visible on the Eitaa public page, not a full historical archive.
- It depends on Eitaa's public-page HTML and may require maintenance if the site's markup changes.
- Every config in this public repository is visible to everyone.
- Manual edits to `configs.json` may be replaced by the next successful sync.
