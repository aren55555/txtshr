import {afterEach, describe, expect, it, mock} from 'bun:test';
import {
  checkRendererTrust,
  fetchRenderer,
  formatRendererSpec,
  instantiateRenderer,
  loadConsentedRenderer,
  loadRenderer,
  type ModuleImporter,
  parseRendererSpec,
  type RendererSpec,
} from './renderer';

const sha256Hex = async (bytes: Uint8Array<ArrayBuffer>): Promise<string> => {
  const buf = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
};

/**
 * Helper that records every Blob passed to URL.createObjectURL, verifies
 * URL.revokeObjectURL is called, and provides a ModuleImporter that executes
 * the exact Blob bytes as an ES module via a data: URL (since Bun's dynamic
 * import does not resolve blob: URLs directly).
 */
const createBlobHarness = () => {
  const blobs = new Map<string, Blob>();
  const createdUrls: string[] = [];
  const revokedUrls: string[] = [];
  let seq = 0;

  const origCreate = URL.createObjectURL;
  const origRevoke = URL.revokeObjectURL;

  URL.createObjectURL = ((blob: Blob) => {
    const url = `blob:test-${++seq}`;
    blobs.set(url, blob);
    createdUrls.push(url);
    return url;
  }) as typeof URL.createObjectURL;

  URL.revokeObjectURL = ((url: string) => {
    revokedUrls.push(url);
  }) as typeof URL.revokeObjectURL;

  const importer: ModuleImporter = async (blobUrl: string) => {
    const blob = blobs.get(blobUrl);
    if (!blob) {
      throw new Error(`Unknown blob URL: ${blobUrl}`);
    }
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const base64 = btoa(String.fromCharCode(...bytes));
    return await import(`data:text/javascript;base64,${base64}`);
  };

  const restore = () => {
    URL.createObjectURL = origCreate;
    URL.revokeObjectURL = origRevoke;
  };

  return {blobs, createdUrls, revokedUrls, importer, restore};
};

describe('parseRendererSpec', () => {
  it.each<{input: string; expected: RendererSpec}>([
    {
      input: 'owner/repo/name@1.2.3',
      expected: {owner: 'owner', repo: 'repo', name: 'name', version: '1.2.3'},
    },
    {
      input: 'owner/repo/name',
      expected: {owner: 'owner', repo: 'repo', name: 'name', version: 'latest'},
    },
    {
      input: 'my.org/my_repo/my-name@v1.0.0-beta',
      expected: {
        owner: 'my.org',
        repo: 'my_repo',
        name: 'my-name',
        version: 'v1.0.0-beta',
      },
    },
  ])('parses valid spec $input', ({input, expected}) => {
    expect(parseRendererSpec(input)).toEqual(expected);
  });

  it.each<{label: string; input: string}>([
    {label: 'path traversal in owner', input: '../evil/repo/name'},
    {label: 'path traversal in repo', input: 'owner/../evil/name'},
    {label: 'path traversal in name', input: 'owner/repo/../../etc'},
    {label: 'slash injection in version', input: 'owner/repo/name@v1/evil'},
    {label: 'spaces in a segment', input: 'ow ner/repo/name'},
    {label: 'percent-encoded characters', input: 'owner/re%2Fpo/name'},
    {label: 'empty owner', input: '/repo/name'},
    {label: 'empty repo', input: 'owner//name'},
    {label: 'empty name', input: 'owner/repo/'},
    {label: 'empty version', input: 'owner/repo/name@'},
    {label: 'too few segments', input: 'owner/repo'},
    {label: 'too many segments', input: 'owner/repo/name/extra'},
    {label: 'empty string', input: ''},
  ])('rejects $label', ({input}) => {
    expect(parseRendererSpec(input)).toBeNull();
  });
});

describe('formatRendererSpec', () => {
  it.each<{expected: string; spec: RendererSpec}>([
    {
      expected: 'owner/repo/name@1.2.3',
      spec: {owner: 'owner', repo: 'repo', name: 'name', version: '1.2.3'},
    },
    {
      expected: 'owner/repo/name',
      spec: {owner: 'owner', repo: 'repo', name: 'name', version: 'latest'},
    },
    {
      expected: 'my.org/my_repo/my-name@v1.0.0-beta',
      spec: {
        owner: 'my.org',
        repo: 'my_repo',
        name: 'my-name',
        version: 'v1.0.0-beta',
      },
    },
  ])('formats spec as $expected', ({expected, spec}) => {
    expect(formatRendererSpec(spec)).toBe(expected);
  });
});

describe('fetchRenderer and instantiateRenderer', () => {
  const origFetch = globalThis.fetch;
  let restoreBlobs: (() => void) | null = null;

  afterEach(() => {
    globalThis.fetch = origFetch;
    restoreBlobs?.();
    restoreBlobs = null;
    delete (globalThis as Record<string, unknown>).__txtshrTestFlag;
    delete (globalThis as Record<string, unknown>).__txtshrTestFlagV2;
  });

  it('fetchRenderer does not execute module top-level code; instantiateRenderer does', async () => {
    const source = `
      globalThis.__txtshrTestFlag = "executed";
      export const render = (el, text) => { el.textContent = text; };
    `;
    globalThis.fetch = mock(
      async () => new Response(source, {status: 200}),
    ) as unknown as typeof fetch;

    const harness = createBlobHarness();
    restoreBlobs = harness.restore;

    const fetched = await fetchRenderer(
      'https://cdn.jsdelivr.net/gh/a/b@1/dist/c.js',
    );

    // Top-level code MUST NOT have executed during fetchRenderer.
    expect(
      (globalThis as Record<string, unknown>).__txtshrTestFlag,
    ).toBeUndefined();
    expect(harness.createdUrls).toEqual([]);
    expect(fetched.source).toBe(source);

    const loaded = await instantiateRenderer(fetched, harness.importer);

    // Top-level code executes only on instantiateRenderer.
    expect((globalThis as Record<string, unknown>).__txtshrTestFlag).toBe(
      'executed',
    );
    expect(typeof loaded.renderer.render).toBe('function');
    expect(loaded.hash).toBe(fetched.hash);
    expect(harness.revokedUrls).toEqual(harness.createdUrls);
  });

  it('computes the SHA-256 hash over the exact bytes passed to instantiation', async () => {
    const source = `// UTF-8 comment: café 🔐\nexport const render = () => {};\n`;
    globalThis.fetch = mock(
      async () => new Response(source, {status: 200}),
    ) as unknown as typeof fetch;

    const harness = createBlobHarness();
    restoreBlobs = harness.restore;

    const fetched = await fetchRenderer(
      'https://cdn.jsdelivr.net/gh/a/b@1/dist/c.js',
    );
    const loaded = await instantiateRenderer(fetched, harness.importer);

    expect(harness.createdUrls.length).toBe(1);
    const executedBlob = harness.blobs.get(harness.createdUrls[0])!;
    const executedBytes = new Uint8Array(await executedBlob.arrayBuffer());
    const hashOfExecutedBytes = await sha256Hex(executedBytes);

    expect(fetched.hash).toBe(hashOfExecutedBytes);
    expect(loaded.hash).toBe(hashOfExecutedBytes);
  });

  it('throws when fetch fails with a non-OK status', async () => {
    globalThis.fetch = mock(
      async () => new Response('not found', {status: 404}),
    ) as unknown as typeof fetch;

    await expect(
      fetchRenderer('https://cdn.jsdelivr.net/gh/a/b@1/dist/c.js'),
    ).rejects.toThrow('404');
  });

  it('throws and revokes blob URL when module does not export render', async () => {
    const source = `export const notRender = 42;`;
    globalThis.fetch = mock(
      async () => new Response(source, {status: 200}),
    ) as unknown as typeof fetch;

    const harness = createBlobHarness();
    restoreBlobs = harness.restore;

    const fetched = await fetchRenderer(
      'https://cdn.jsdelivr.net/gh/a/b@1/dist/c.js',
    );
    await expect(
      instantiateRenderer(fetched, harness.importer),
    ).rejects.toThrow('render function');
    expect(harness.revokedUrls).toEqual(harness.createdUrls);
  });

  it('revokes blob URL when importer throws', async () => {
    const harness = createBlobHarness();
    restoreBlobs = harness.restore;

    const failingImporter: ModuleImporter = async () => {
      throw new Error('syntax error');
    };

    await expect(
      instantiateRenderer({source: '???invalid', hash: 'abc'}, failingImporter),
    ).rejects.toThrow('syntax error');
    expect(harness.revokedUrls).toEqual(harness.createdUrls);
  });

  it('loadRenderer composes fetchRenderer and instantiateRenderer', async () => {
    const source = `export const render = () => {};`;
    globalThis.fetch = mock(
      async () => new Response(source, {status: 200}),
    ) as unknown as typeof fetch;

    const harness = createBlobHarness();
    restoreBlobs = harness.restore;

    const loaded = await loadRenderer(
      'https://cdn.jsdelivr.net/gh/a/b@1/dist/c.js',
      harness.importer,
    );
    expect(typeof loaded.renderer.render).toBe('function');
    expect(loaded.hash).toBe(await sha256Hex(new TextEncoder().encode(source)));
    expect(harness.revokedUrls).toEqual(harness.createdUrls);
  });
});

describe('renderer trust check and post-consent execution ordering', () => {
  const origFetch = globalThis.fetch;
  let restoreBlobs: (() => void) | null = null;
  const spec: RendererSpec = {
    owner: 'attacker',
    repo: 'evil',
    name: 'x',
    version: 'latest',
  };

  afterEach(() => {
    globalThis.fetch = origFetch;
    restoreBlobs?.();
    restoreBlobs = null;
    delete (globalThis as Record<string, unknown>).__txtshrTestFlag;
    delete (globalThis as Record<string, unknown>).__txtshrTestFlagV2;
  });

  it('does not execute while in warn state, and after consent executes the exact pre-fetched bytes without re-fetching', async () => {
    const v1Source = `
      globalThis.__txtshrTestFlag = "v1";
      export const render = () => "v1";
    `;
    const v2Source = `
      globalThis.__txtshrTestFlagV2 = "v2";
      export const render = () => "v2";
    `;
    let fetchCount = 0;
    globalThis.fetch = mock(async () => {
      fetchCount++;
      return new Response(fetchCount === 1 ? v1Source : v2Source, {
        status: 200,
      });
    }) as unknown as typeof fetch;

    const harness = createBlobHarness();
    restoreBlobs = harness.restore;

    // 1. Mount / trust-check phase: untrusted renderer -> "warn", zero execution.
    const outcome = await checkRendererTrust(spec, async () => null);
    expect(outcome.status).toBe('warn');
    expect(outcome.hashChanged).toBe(false);
    expect(outcome.fetched).not.toBeNull();
    expect(fetchCount).toBe(1);
    expect(
      (globalThis as Record<string, unknown>).__txtshrTestFlag,
    ).toBeUndefined();
    expect(
      (globalThis as Record<string, unknown>).__txtshrTestFlagV2,
    ).toBeUndefined();

    // 2. User clicks Proceed: executes exact v1 bytes without a second network fetch.
    const loaded = await loadConsentedRenderer(
      spec,
      outcome.fetched,
      harness.importer,
    );
    expect(fetchCount).toBe(1);
    expect((globalThis as Record<string, unknown>).__txtshrTestFlag).toBe('v1');
    expect(
      (globalThis as Record<string, unknown>).__txtshrTestFlagV2,
    ).toBeUndefined();
    expect(loaded.hash).toBe(outcome.fetched!.hash);
    expect(loaded.hash).toBe(
      await sha256Hex(new TextEncoder().encode(v1Source)),
    );
  });

  it('warns with hashChanged=true and does not execute when stored hash differs', async () => {
    const source = `
      globalThis.__txtshrTestFlag = "changed";
      export const render = () => {};
    `;
    globalThis.fetch = mock(
      async () => new Response(source, {status: 200}),
    ) as unknown as typeof fetch;

    const outcome = await checkRendererTrust(spec, async () => ({
      hash: '0000oldhash',
    }));
    expect(outcome.status).toBe('warn');
    expect(outcome.hashChanged).toBe(true);
    expect(outcome.fetched).not.toBeNull();
    expect(
      (globalThis as Record<string, unknown>).__txtshrTestFlag,
    ).toBeUndefined();
  });

  it('auto-proceeds (trusted) when fetched hash matches stored trust record', async () => {
    const source = `
      globalThis.__txtshrTestFlag = "trusted-v1";
      export const render = () => {};
    `;
    const expectedHash = await sha256Hex(new TextEncoder().encode(source));
    let fetchCount = 0;
    globalThis.fetch = mock(async () => {
      fetchCount++;
      return new Response(source, {status: 200});
    }) as unknown as typeof fetch;

    const harness = createBlobHarness();
    restoreBlobs = harness.restore;

    const outcome = await checkRendererTrust(spec, async () => ({
      hash: expectedHash,
    }));
    expect(outcome.status).toBe('trusted');
    expect(outcome.hashChanged).toBe(false);
    expect(outcome.fetched?.hash).toBe(expectedHash);
    expect(
      (globalThis as Record<string, unknown>).__txtshrTestFlag,
    ).toBeUndefined();

    const loaded = await loadConsentedRenderer(
      spec,
      outcome.fetched,
      harness.importer,
    );
    expect(fetchCount).toBe(1);
    expect((globalThis as Record<string, unknown>).__txtshrTestFlag).toBe(
      'trusted-v1',
    );
    expect(loaded.hash).toBe(expectedHash);
  });

  it('warns when pre-consent fetch fails, then fetches and executes on consent', async () => {
    const source = `
      globalThis.__txtshrTestFlag = "post-consent-fetch";
      export const render = () => {};
    `;
    let fetchCount = 0;
    globalThis.fetch = mock(async () => {
      fetchCount++;
      if (fetchCount === 1) {
        throw new Error('network down');
      }
      return new Response(source, {status: 200});
    }) as unknown as typeof fetch;

    const harness = createBlobHarness();
    restoreBlobs = harness.restore;

    const outcome = await checkRendererTrust(spec, async () => null);
    expect(outcome.status).toBe('warn');
    expect(outcome.fetched).toBeNull();
    expect(outcome.hashChanged).toBe(false);
    expect(
      (globalThis as Record<string, unknown>).__txtshrTestFlag,
    ).toBeUndefined();

    const loaded = await loadConsentedRenderer(
      spec,
      outcome.fetched,
      harness.importer,
    );
    expect(fetchCount).toBe(2);
    expect((globalThis as Record<string, unknown>).__txtshrTestFlag).toBe(
      'post-consent-fetch',
    );
    expect(loaded.hash).toBe(await sha256Hex(new TextEncoder().encode(source)));
  });
});
