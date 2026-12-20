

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

## Kalaf user administration

User access is managed through GitHub Actions in this repository:

- **Admin workflow:** [Manage Kalaf users](../../actions/workflows/manage-users.yml)
- **Public status registry:** [users.json](./users.json)
- **Authorization:** only repository owner `M118b113` is allowed to complete a management run. Other actors are rejected by the workflow.

### Activate or deactivate a user

1. Open the repository's **Actions** tab.
2. Select **Manage Kalaf users**.
3. Click **Run workflow** and select branch `main`.
4. Enter the user ID shown in the app and sent to support. Format: `KLF-XXXX-XXXX-XXXX-XXXX`.
5. Select one action:
   - `activate`: add or activate the user
   - `deactivate`: disable access
   - `ban`: block the user
   - `remove`: remove the user's record
6. Click **Run workflow**. A successful run commits the change to `users.json`.

**Privacy:** this repository is public. User IDs, access states, and the optional note in `users.json` are visible to everyone. Never enter phone numbers, passwords, email addresses, or other personal information.

**Important limitation:** this workflow provides the GitHub management interface and stores access states. The Android app must also fetch and enforce `users.json` for disabled users to be blocked automatically. Existing installed app versions are not blocked merely because a record changes on GitHub. Strong enforcement against modified APKs requires an authenticated backend API.
