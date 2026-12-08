# txtshr

Share sensitive text securely. The CLI encrypts your text and gives you a URL — the recipient opens it in their browser and decrypts it with a passphrase you share separately.

**The server never sees your text or passphrase.** Everything sensitive lives in the URL fragment (`#`), which browsers never transmit. Encryption and decryption happen entirely on your machine and in their browser.

**URLs never expire.** The encrypted payload is self-contained in the URL — there is no server-side storage to delete. Once generated, a link works forever.

## Install

```bash
brew tap aren55555/tap
brew install txtshr
```

## Usage

```bash
# Pipe text in — prompts for a passphrase
echo "secret message" | txtshr

# From a file
cat secret.txt | txtshr

# Inline
txtshr --text "secret message"
```

You'll get back a URL like `https://txtshr.run/#...`. Send it to whoever needs it, then share the passphrase separately (Signal, in person, etc.).

The recipient opens the URL, enters the passphrase, and sees the plaintext — no account, no app, just a browser.

### Sharing without encryption

For non-sensitive content, you can skip encryption and share a simpler link:

```bash
echo "Check out this link" | txtshr --insecure
```

This generates a URL with the plaintext embedded — no passphrase required. The recipient just opens it and sees the content immediately. Use this for sharing temporary links that don't need secrecy, since anyone with the URL can read it.

**Note:** `--insecure` is mutually exclusive with passphrases — combining them will error.

## How it works

1. Your text is encrypted locally with AES-256-GCM, using a key derived from your passphrase via PBKDF2-SHA512 (600,000 iterations). Both are post-quantum, [CNSA 2.0](SPEC.md#61-post-quantum-security) algorithms; txtshr uses no public-key crypto for a quantum computer to break
2. The encrypted payload is encoded into the URL fragment
3. The recipient's browser decrypts it locally using the Web Crypto API — nothing is sent to the server
4. Send the passphrase over a different channel than the link, ideally one with post-quantum key exchange (e.g. Signal or iMessage)

```mermaid
sequenceDiagram
    actor Sender
    participant CLI as txtshr CLI<br/>(local process)
    actor Recipient
    participant Browser as Recipient's Browser<br/>(viewer SPA)
    participant Server as txtshr Server<br/>(txtshr.run)

    Sender->>CLI: plaintext (stdin or --text)
    Sender->>CLI: passphrase (via /dev/tty)

    Note over CLI: 1. gen random salt (16 B) + nonce (12 B)<br/>2. PBKDF2-SHA512 (600k iters) → 256-bit key<br/>3. AES-256-GCM encrypt → ciphertext + auth tag<br/>4. Base64url-encode salt, nonce, ciphertext

    CLI-->>Sender: https://txtshr.run/#v=2&s=…&n=…&c=…
    Note over CLI,Sender: Everything sensitive is in the # fragment.<br/>Passphrase is never included.

    Sender->>Recipient: share URL (any channel)

    Recipient->>Browser: opens URL
    Browser->>Server: GET /  (HTTP — fragment NOT sent)
    Note over Browser,Server: RFC 3986: browsers never transmit<br/>the # fragment to the server.
    Server-->>Browser: viewer SPA (HTML/JS/CSS)

    Note over Browser: Parses window.location.hash locally.<br/>Extracts v, s, n, c (all Base64url)
    Recipient->>Browser: enters passphrase
    Note over Browser: Web Crypto API (in-browser):<br/>1. PBKDF2-SHA512 (600k iters) → 256-bit key<br/>2. AES-256-GCM decrypt + verify auth tag<br/>3. Render plaintext
    Browser-->>Recipient: plaintext
```

## Custom renderers

By default the viewer displays decrypted text as plain text. You can attach a custom renderer to a link to display it differently — as Markdown, a code file, a chart, or anything else.

### Using a renderer

Pass the renderer spec via the `--renderer` (or `-r`) flag:

```bash
txtshr --renderer owner/repo/name --text "# Hello"
```

Or append it manually to any existing txtshr URL:

```
https://txtshr.run/#v=1&s=…&n=…&c=…&r=owner/repo/name
```

The viewer will warn you before loading any third-party renderer, since it will receive access to the decrypted content.

### Building a renderer

A renderer is an ES module hosted on GitHub. It must export a `render` function:

```ts
export function render(el: HTMLElement, text: string): void | (() => void) {
  // Write your output into `el`.
  // Optionally return a cleanup function called when the renderer is unmounted.
}
```

The [`txtshr-renderer`](https://www.npmjs.com/package/txtshr-renderer) npm package provides TypeScript types for the renderer interface.

Publish your repo with the built file at `dist/<name>.js` and reference it in a txtshr URL as `owner/repo/name` (optionally pinned to a tag with `@version`). The viewer fetches the module from [jsDelivr](https://www.jsdelivr.com/) at `cdn.jsdelivr.net/gh/owner/repo@version/dist/name.js`.

## Development

### Brand assets

All brand outputs (icons, splash screens, feature graphic, brand reference page) are generated from source and are fully reproducible — `git diff` is clean after a rebuild on any machine.

```bash
just brand::rebuild   # regenerate all brand assets
```

Outputs are rasterised from SVG using [`@resvg/resvg-js`](https://github.com/yisibl/resvg-js). Fonts are embedded as base64 and pinned via `brand/scripts/bun.lock`, so no manual font installation is required.

## Self-hosting the viewer

The viewer at [txtshr.run](https://txtshr.run) is available for anyone to use. If you'd prefer to host it yourself:

```bash
docker run -p 8080:80 aren55555/txtshr:latest
```

Then point the CLI at your instance:

```bash
TXTSHR_VIEWER_URL=https://your-viewer.example.com txtshr --text "hello"
```

## License

txtshr is free software, licensed under the [GNU Affero General Public License v3.0 or later](LICENSE), with one additional attribution term under section 7(b): any covered work must keep the author credit **"Based on txtshr by Aren Patel"** in its legal notices (About screen, footer, etc.). See [NOTICE](NOTICE) for the exact terms.

In short, if you modify txtshr and distribute it, or run a modified viewer for other people, you must publish your source under the same license and credit the original.

The [`txtshr-renderer`](renderer-types/) types package is MIT-licensed, so third-party renderers can use any license.
