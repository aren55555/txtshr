import {z} from 'zod';

// Non-empty strings containing only alphanumeric characters, dots,
// underscores, and hyphens — safe to embed in URL path segments without
// encoding and free of path-traversal sequences (e.g. `..`).
const SAFE_SEGMENT = z.string().regex(/^[a-zA-Z0-9._-]+$/);

const RENDERER_SPEC_SCHEMA = z.object({
  owner: SAFE_SEGMENT,
  repo: SAFE_SEGMENT,
  name: SAFE_SEGMENT,
  version: SAFE_SEGMENT,
});

export type RendererSpec = z.infer<typeof RENDERER_SPEC_SCHEMA>;

/**
 * Parse a renderer spec string of the form `owner/repo/name[@version]`.
 * Returns null if the spec is invalid or contains unsafe characters.
 */
export const parseRendererSpec = (raw: string): RendererSpec | null => {
  const atIdx = raw.indexOf('@');
  const specPart = atIdx === -1 ? raw : raw.slice(0, atIdx);
  const version = atIdx === -1 ? 'latest' : raw.slice(atIdx + 1);

  const parts = specPart.split('/');
  if (parts.length !== 3) {
    return null;
  }

  const [owner, repo, name] = parts;
  const result = RENDERER_SPEC_SCHEMA.safeParse({owner, repo, name, version});
  return result.success ? result.data : null;
};

/**
 * Format a RendererSpec back into its canonical string form: `owner/repo/name[@version]`.
 * The version is omitted when it is "latest".
 */
export const formatRendererSpec = (spec: RendererSpec): string => {
  const version = spec.version !== 'latest' ? `@${spec.version}` : '';
  return `${spec.owner}/${spec.repo}/${spec.name}${version}`;
};

/**
 * Resolve a RendererSpec to a jsDelivr CDN URL.
 * Expects the renderer repo to publish ESM bundles at `dist/<name>.js`.
 * "latest" is mutable, so a cache-busting query param is appended to bypass
 * both the browser's HTTP cache and jsDelivr's edge cache; pinned versions
 * are immutable and are left cacheable.
 */
export const resolveRendererUrl = (spec: RendererSpec): string => {
  const url = new URL(
    `https://cdn.jsdelivr.net/gh/${spec.owner}/${spec.repo}@${spec.version}/dist/${spec.name}.js`,
  );
  if (spec.version === 'latest') {
    url.searchParams.set('cb', crypto.randomUUID());
  }
  return url.toString();
};

export interface RemoteRenderer {
  render(el: HTMLElement, text: string): void | (() => void);
}

export interface FetchedRenderer {
  /** Raw JS payload fetched from the CDN (not yet executed). */
  source: string;
  /** Hex-encoded SHA-256 of `source`. */
  hash: string;
}

export interface LoadedRenderer {
  renderer: RemoteRenderer;
  /** Hex-encoded SHA-256 of the raw JS payload fetched from the CDN. */
  hash: string;
}

export type ModuleImporter = (url: string) => Promise<Record<string, unknown>>;

const defaultImporter: ModuleImporter = (url) => import(/* @vite-ignore */ url);

/**
 * Fetch a renderer module from the given URL and compute a SHA-256 fingerprint
 * of the raw JS payload without executing it.
 * Throws if the fetch fails or hashing is unavailable.
 */
export const fetchRenderer = async (url: string): Promise<FetchedRenderer> => {
  const response = await fetch(url, {signal: AbortSignal.timeout(8000)});
  if (!response.ok) {
    throw new Error(`Failed to fetch renderer (${response.status}): ${url}`);
  }
  const source = await response.text();

  const hashBuffer = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(source),
  );
  const hash = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return {source, hash};
};

/**
 * Execute a previously fetched renderer module via a blob URL and validate its
 * exports. Always revokes the blob URL.
 * Throws if importing fails or the module does not export a `render` function.
 */
export const instantiateRenderer = async (
  fetched: FetchedRenderer,
  importer: ModuleImporter = defaultImporter,
): Promise<LoadedRenderer> => {
  const blobUrl = URL.createObjectURL(
    new Blob([fetched.source], {type: 'application/javascript'}),
  );
  try {
    const mod = await importer(blobUrl);
    if (!mod || typeof mod.render !== 'function') {
      throw new Error('Renderer does not export a render function');
    }
    return {renderer: mod as unknown as RemoteRenderer, hash: fetched.hash};
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
};

/**
 * Fetch, fingerprint, and instantiate a renderer module in one step.
 * Only call after the user has consented to running this renderer.
 */
export const loadRenderer = async (
  url: string,
  importer: ModuleImporter = defaultImporter,
): Promise<LoadedRenderer> => {
  const fetched = await fetchRenderer(url);
  return instantiateRenderer(fetched, importer);
};

export interface TrustCheckOutcome {
  status: 'trusted' | 'warn';
  /** Fetched-but-not-executed source, or null if the pre-fetch failed. */
  fetched: FetchedRenderer | null;
  /** True when a stored trust record exists and its hash differs from the fetched source. */
  hashChanged: boolean;
}

/**
 * Pre-fetch and fingerprint a renderer without executing it, then compare its
 * hash against the stored trust record to decide whether consent is required.
 */
export const checkRendererTrust = async (
  spec: RendererSpec,
  getTrust: (canonicalSpec: string) => Promise<{hash: string} | null>,
  fetcher: (url: string) => Promise<FetchedRenderer> = fetchRenderer,
): Promise<TrustCheckOutcome> => {
  const canonicalSpec = formatRendererSpec(spec);
  const [fetchResult, trust] = await Promise.allSettled([
    fetcher(resolveRendererUrl(spec)),
    getTrust(canonicalSpec),
  ]);

  if (fetchResult.status === 'fulfilled') {
    const fetched = fetchResult.value;
    const stored = trust.status === 'fulfilled' ? trust.value : null;
    if (stored && stored.hash === fetched.hash) {
      return {status: 'trusted', fetched, hashChanged: false};
    }
    return {
      status: 'warn',
      fetched,
      hashChanged: stored !== null && stored.hash !== fetched.hash,
    };
  }

  return {status: 'warn', fetched: null, hashChanged: false};
};

/**
 * Instantiate the pre-fetched renderer bytes after consent, or fall back to
 * fetching and instantiating in one step if the pre-consent fetch had failed.
 */
export const loadConsentedRenderer = async (
  spec: RendererSpec,
  fetched: FetchedRenderer | null,
  importer: ModuleImporter = defaultImporter,
): Promise<LoadedRenderer> =>
  fetched !== null
    ? instantiateRenderer(fetched, importer)
    : loadRenderer(resolveRendererUrl(spec), importer);
