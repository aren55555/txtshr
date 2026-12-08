import { describe, expect, it } from "bun:test";
import { base64urlDecode } from "./base64url";
import { deprecationNotice, Params } from "./scheme";
import { schemes } from "./registry";

const utf8 = (s: string): Uint8Array => new TextEncoder().encode(s);

describe("schemes registry", () => {
  it("contains v0, v1 and v2", () => {
    expect(schemes.get("0")).toBeDefined();
    expect(schemes.get("1")).toBeDefined();
    expect(schemes.get("2")).toBeDefined();
  });

  it("has no entry for unknown versions", () => {
    expect(schemes.get("3")).toBeUndefined();
    expect(schemes.get("")).toBeUndefined();
  });

  it("reports encryption per version", () => {
    expect(schemes.get("0")!.encrypts).toBe(false);
    expect(schemes.get("1")!.encrypts).toBe(true);
    expect(schemes.get("2")!.encrypts).toBe(true);
  });

  it("declares required params per version", () => {
    expect(schemes.get("0")!.requiredParams).toEqual(["c"]);
    expect(schemes.get("1")!.requiredParams).toEqual(["s", "n", "c"]);
    expect(schemes.get("2")!.requiredParams).toEqual(["s", "n", "c"]);
  });
});

describe("v0 decode", () => {
  const v0 = schemes.get("0")!;

  it.each<{ desc: string; text: string }>([
    { desc: "decodes a simple message", text: "hello world" },
    { desc: "decodes unicode content", text: "unicode: 日本語 ✓" },
    { desc: "decodes URL-unsafe characters", text: "a&b=c#d?e/f+g h%i" },
  ])("$desc", async ({ text }) => {
    await expect(v0.decode({ c: utf8(text) }, "")).resolves.toBe(text);
  });

  it("ignores the passphrase", async () => {
    await expect(v0.decode({ c: utf8("hi") }, "anything")).resolves.toBe("hi");
  });

  it("ignores unknown params", async () => {
    await expect(v0.decode({ c: utf8("hi"), zz: utf8("future") }, "")).resolves.toBe("hi");
  });

  it("throws when the content param is missing", async () => {
    await expect(v0.decode({}, "")).rejects.toThrow();
  });
});

describe("v1 decode", () => {
  const v1 = schemes.get("1")!;

  const params = (s: string, n: string, c: string): Params => ({
    s: base64urlDecode(s),
    n: base64urlDecode(n),
    c: base64urlDecode(c),
  });

  it.each<{ desc: string; s: string; n: string; c: string; passphrase: string; expected: string }>([
    {
      desc: "decrypts a simple message",
      s: "dGSsyzxxc192UuylsW-bbQ",
      n: "il8RS2zgRjH7Ly1d",
      c: "SddsJTO-CvcBFxoe4OdxuITb9ByCvQCLgPaK",
      passphrase: "hunter2",
      expected: "hello world",
    },
    {
      desc: "decrypts with a multi-word passphrase",
      s: "P_EU_7N1am6zLtVyO73lbQ",
      n: "HeU8op7tlZ0TXl5U",
      c: "Ji7VXpqPyzVO8AMoCgjhV6JG4q2NpK6URfrRMQ",
      passphrase: "correct horse battery staple",
      expected: "txtshr rocks",
    },
    {
      desc: "decrypts with a unicode passphrase",
      s: "Hj11yOS-daxzmXyvKjGnUg",
      n: "33w9_4cI_U3N5I_a",
      c: "dylZBvJNtGmNSrHJ6CV0t0VaHOiBNV91px8k-fD71zL0GA",
      passphrase: "pässwörد",
      expected: "unicode: 日本語",
    },
  ])("$desc", async ({ s, n, c, passphrase, expected }) => {
    await expect(v1.decode(params(s, n, c), passphrase)).resolves.toBe(expected);
  });

  it("throws on wrong passphrase", async () => {
    await expect(
      v1.decode(
        params("dGSsyzxxc192UuylsW-bbQ", "il8RS2zgRjH7Ly1d", "SddsJTO-CvcBFxoe4OdxuITb9ByCvQCLgPaK"),
        "wrong"
      )
    ).rejects.toThrow();
  });

  it("throws on tampered ciphertext", async () => {
    const p = params("dGSsyzxxc192UuylsW-bbQ", "il8RS2zgRjH7Ly1d", "SddsJTO-CvcBFxoe4OdxuITb9ByCvQCLgPaK");
    p.c[0] ^= 0x01;
    await expect(v1.decode(p, "hunter2")).rejects.toThrow();
  });

  it.each<string>(["s", "n", "c"])("throws when %s is missing", async (missing) => {
    const p = params("dGSsyzxxc192UuylsW-bbQ", "il8RS2zgRjH7Ly1d", "SddsJTO-CvcBFxoe4OdxuITb9ByCvQCLgPaK");
    delete p[missing];
    await expect(v1.decode(p, "hunter2")).rejects.toThrow();
  });
});

describe("v2 decode", () => {
  const v2 = schemes.get("2")!;

  const params = (s: string, n: string, c: string): Params => ({
    s: base64urlDecode(s),
    n: base64urlDecode(n),
    c: base64urlDecode(c),
  });

  // Known-answer vector produced by the Go CLI; also asserted by
  // cli/internal/scheme/scheme_test.go (TestV2_KnownAnswer).
  const vector = () => params("wfybtrBTsA8Gy5kjIZdqdg", "hHHsZcJUjo8gubOA", "lGwl0Sx8tCl_12CXSULF-HUu1t4gRU_dso9X");

  it("decrypts the CLI known-answer vector", async () => {
    await expect(v2.decode(vector(), "hunter2")).resolves.toBe("hello world");
  });

  it("throws on wrong passphrase", async () => {
    await expect(v2.decode(vector(), "wrong")).rejects.toThrow();
  });

  it("throws on tampered ciphertext", async () => {
    const p = vector();
    p.c[0] ^= 0x01;
    await expect(v2.decode(p, "hunter2")).rejects.toThrow();
  });

  it.each<string>(["s", "n", "c"])("throws when %s is missing", async (missing) => {
    const p = vector();
    delete p[missing];
    await expect(v2.decode(p, "hunter2")).rejects.toThrow();
  });

  it("does not decrypt a v1 payload (versions are not interchangeable)", async () => {
    const v1Payload = params("dGSsyzxxc192UuylsW-bbQ", "il8RS2zgRjH7Ly1d", "SddsJTO-CvcBFxoe4OdxuITb9ByCvQCLgPaK");
    await expect(v2.decode(v1Payload, "hunter2")).rejects.toThrow();
  });
});

describe("deprecation", () => {
  it("marks v1 deprecated in favour of v2", () => {
    expect(schemes.get("1")!.deprecation?.replacement).toBe("2");
  });

  it.each<string>(["0", "2"])("does not deprecate v%s", (version) => {
    expect(schemes.get(version)!.deprecation).toBeUndefined();
  });

  it("only suggests replacements that exist, encrypt, and are not deprecated", () => {
    for (const [version, scheme] of schemes) {
      const d = scheme.deprecation;
      if (!d) continue;
      const replacement = schemes.get(d.replacement);
      expect(replacement, `v${version} → v${d.replacement}`).toBeDefined();
      expect(replacement!.encrypts).toBe(true);
      expect(replacement!.deprecation).toBeUndefined();
    }
  });

  it("builds a notice naming both versions and the reason", () => {
    const notice = deprecationNotice("1", schemes.get("1")!);
    expect(notice).toContain("v1");
    expect(notice).toContain("v2");
    expect(notice).toContain("CNSA 2.0");
  });

  it("returns no notice for a current version", () => {
    expect(deprecationNotice("2", schemes.get("2")!)).toBeNull();
  });
});
