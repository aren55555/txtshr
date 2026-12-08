# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**txtshr** is a secure, zero-knowledge text-sharing app. The CLI encrypts plaintext and produces a shareable URL; the web viewer decrypts it entirely in-browser. The server never sees plaintext or the passphrase — everything sensitive lives in the URL fragment (`#`).

## Commands

### CLI (Go)
```bash
go build ./cli          # build the CLI binary
go run ./cli            # run directly
go test ./...           # run tests
```

### Viewer (TypeScript/Solid.js)
The `viewer/` directory uses **Bun** as the package manager and runtime (not npm).
```bash
cd viewer
bun install
bun run dev             # dev server (Vite)
bun run build           # production bundle
bun run preview         # preview production build
```

### Renderer Types (`renderer-types/`)
```bash
cd renderer-types
bun install
bun run build   # tsc → dist/
```

### Brand assets (`brand/`)
All brand outputs are generated from source and are fully reproducible — `git diff` is clean after a rebuild on any machine.

```bash
just brand::rebuild   # regenerate everything (see below)
just brand::preview   # open brand/index.html in the browser
```

`rebuild` produces, in order:
| Output | Script |
|---|---|
| `brand/index.html` | `gen-brand.ts` — brand reference page from `brand.json` |
| `brand/icon.svg` | `gen-icon-svg.ts` — resolves color tokens in `icon.template.svg` |
| `viewer/public/favicon.png` | `gen-icon-pngs.ts` |
| `mobile/ios/.../AppIcon.appiconset/*.png` (15 sizes) | `gen-icon-pngs.ts` |
| `mobile/android/.../mipmap-*/ic_launcher.png` (5 densities) | `gen-icon-pngs.ts` |
| `mobile/screenshots/feature-graphic.png` | `feature-graphic.ts` |
| `fastlane/metadata/android/en-US/images/{icon,featureGraphic}.png` (F-Droid listing) | `gen-icon-pngs.ts`, `feature-graphic.ts` |
| `mobile/ios/.../LaunchImage{,@2x,@3x}.png` | `gen-splash.ts` |

**Font sourcing** — scripts in `brand/scripts/` embed fonts as base64 in SVG before rasterising with `@resvg/resvg-js`:
- **Bytesized** (brand wordmark): `mobile/assets/fonts/Bytesized-Regular.ttf` — committed to the repo.
- **Funnel Display Bold** (tagline/display text): `brand/fonts/FunnelDisplay-Bold.ttf` — extracted from `@fontsource/funnel-display` (woff → TTF) at install time; the package is pinned in `brand/scripts/bun.lock`.

### Container
```bash
just container::build   # build the viewer image (linux/amd64) as aren55555/txtshr:latest
just container::push    # build and push to Docker Hub
```

## Architecture

### Cryptography (shared scheme between CLI and viewer)

`SPEC.md` is the source of truth. All producers and the viewer implement the same versioned scheme and must stay in sync:
- **v2 (default, SPEC.md §4.2)**: PBKDF2-HMAC-SHA-512 (600,000 iterations) → AES-256-GCM. Uses only CNSA 2.0 / post-quantum primitives.
- **v1 (deprecated → v2, §4.1)**: identical but PBKDF2-HMAC-SHA-256. Still decrypted; the viewer shows an advisory notice. Deprecation lives on each scheme (`Deprecation()` in Go, `deprecation` in TS) and the rules are in SPEC.md §4 "Version status".
- **v0 (§4.0)**: unencrypted, opt-in only.
- **Encoding**: Base64-URL, unpadded
- **URL fragment format**: `URLSearchParams` with keys `v` (version), `s` (salt), `n` (nonce), `c` (ciphertext), `r` (optional renderer spec)

Implementations (a crypto change must touch all of them, plus the v2 test vector shared by the Go and viewer tests):
- CLI: `cli/internal/scheme/` (`pbkdf2gcm.go` shared by `v1.go`/`v2.go`; `registry.go` sets `Latest`)
- Viewer: `viewer/src/utils/` (`pbkdf2gcm.ts`, `v1.ts`, `v2.ts`, `registry.ts`; Web Crypto API)
- Mobile (encrypt only): `mobile/ios/Runner/CryptoPlugin.swift`, `mobile/android/.../CryptoPlugin.kt`, `mobile/lib/crypto.dart`

### CLI (`cli/`)

- `main.go` — reads stdin, prompts for passphrase via `/dev/tty` (so piped input works), encodes with `scheme.Latest`, prints URL
- `internal/scheme/` — one `Scheme` per SPEC.md version, registered in `Registry`
- `internal/fragment/` — URL-fragment wire format (SPEC.md §3); its tests include an independent reference decrypt per version

### Viewer (`viewer/`)

- `src/index.tsx` — entry point; mounts the Solid.js app
- `src/App.tsx` — Solid.js component; parses URL fragment, manages form state, calls decrypt, handles renderer warn/load/success states
- `src/utils/registry.ts` + `v0.ts`/`v1.ts`/`v2.ts` — per-version decryption mirroring the CLI scheme using the Web Crypto API
- `src/utils/renderer.ts` — remote renderer support: parses/validates renderer specs (`owner/repo/name[@version]`), resolves them to jsDelivr CDN URLs, fetches and SHA-512-fingerprints source without executing (`fetchRenderer`), instantiates verified source via a blob URL (`instantiateRenderer`, composed as `loadRenderer`), and encapsulates the pre-consent trust check (`checkRendererTrust`, `loadConsentedRenderer`)
- `src/utils/renderer-store.ts` — localStorage adapter for persisting trust records (SHA-512 hash, firstSeen, lastSeen) and discovery records per renderer spec; exposes `getTrustedRenderers`, `saveTrustRecord`, `deleteTrustRecord`, etc.
- `src/utils/*.test.ts` — unit tests for the above utilities
- `Containerfile` — multi-stage build: Bun for building, `static-web-server` for serving

### Renderer Types (`renderer-types/`)

Published to npm as [`txtshr-renderer`](https://www.npmjs.com/package/txtshr-renderer). Contains the `RemoteRenderer` interface and a `defineRenderer` identity helper for type-checking renderer implementations at compile time. Third-party renderer authors depend on this package.

- `index.ts` — source; exports `RemoteRenderer` interface and `defineRenderer` helper
- `dist/` — compiled output (committed/published); generated by `tsc`

The interface a renderer must satisfy:
```ts
export interface RemoteRenderer {
  render(el: HTMLElement, text: string): void | (() => void);
}
```

Renderers are loaded by the viewer as ES modules from jsDelivr (`cdn.jsdelivr.net/gh/owner/repo@version/dist/name.js`), referenced in the URL fragment as `r=owner/repo/name[@version]` and passed via `--renderer` / `-r` in the CLI.

## Key Design Decisions

- The URL fragment is never sent to the server (browser behavior), so the server is truly zero-knowledge.
- Passphrase input in the CLI is read from `/dev/tty` directly to support `cat file | txtshr`.
- Versioning (`v=1` in the fragment) allows future crypto scheme changes without breaking old links.
- Remote renderers (`r` param) are loaded from jsDelivr CDN as ES modules. The viewer shows a trust warning before proceeding, since the renderer receives access to the decrypted content. Renderer specs use the format `owner/repo/name[@version]` and are validated to contain only safe URL characters.
