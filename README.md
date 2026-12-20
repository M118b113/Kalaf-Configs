# Kalaf Configs

Public configuration feed for the Kalaf Booster Android app.

## Feed
- Canonical file: [`configs.json`](./configs.json)
- Raw feed URL: `https://raw.githubusercontent.com/M118b113/Kalaf-Configs/main/configs.json` (replace OWNER_PLACEHOLDER with the actual signed-in owner)
- Schema version: `1`
- Client refresh interval: up to 24 hours
- Maximum accepted entries per feed: `500`

The Android app reads this file directly. It does not use Eitaa, Telegram, a GitHub access token, or any embedded repository credential.

## Format
`configs.json` must be a UTF-8 JSON object with `schema_version: 1` and a `configs` array. Each entry can be either a config URI string or an object containing a `uri` string.

```json
{
  "schema_version": 1,
  "updated_at": "2026-12-20T00:00:00Z",
  "configs": []
}
```

The committed starter feed intentionally contains an empty array. Add only working configuration URIs that are intended for public distribution.

## Updating the feed
1. Edit `configs.json`.
2. Add or remove entries in `configs`.
3. Update `updated_at` to an ISO-8601 UTC timestamp.
4. Open a pull request or commit to `main`.
5. The GitHub Actions workflow validates the JSON format and supported URI schemes.

The app only replaces its local config group after it has downloaded and parsed a valid non-empty batch. An empty, malformed, oversized, or unavailable feed does not wipe the previous local configs. The app preserves profile IDs and ping history when the feed content is unchanged.

## Visibility and security
This repository is public because the Android client downloads `configs.json` without an authentication token. Every URI committed here is readable by anyone. Never commit admin passwords, API keys, access tokens, private keys, or configuration links that are not approved for public distribution.

## Supported URI schemes
`vless`, `vmess`, `trojan`, `ss`, `ssr`, `socks`, `socks5`, `http`, `wireguard`, `hy2`, and `hysteria2`.
