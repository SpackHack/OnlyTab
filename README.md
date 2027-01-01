# OnlyTab

Firefox extension that allows only one tab per domain, with optional
per-domain time windows. Blocked tabs are redirected to an info page
instead of being closed silently.

## Features

- One tab per tracked domain
- Optional allowed time window per domain (overnight windows supported)
- Block page with reason, domain and attempt counter
- Popup with automatic light/dark theme

## Build

```bash
npm run build                    # bundles src/ into dist/
npm run build -- --version 1.1   # also sets the manifest version
```

## Test

```bash
npx web-ext run
```

## Release

```bash
git tag v1.1.0 && git push origin v1.1.0
```

The GitHub Action builds the extension, submits it to addons.mozilla.org
and creates a GitHub release. Requires the secrets `AMO_JWT_ISSUER` and
`AMO_JWT_SECRET` (API credentials from the AMO developer hub).
