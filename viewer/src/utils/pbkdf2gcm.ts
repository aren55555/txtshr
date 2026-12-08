import { Deprecation, Scheme } from "./scheme";

const PBKDF2_ITERATIONS = 600_000 as const;

/**
 * The construction shared by v1 (SPEC.md §4.1) and v2 (SPEC.md §4.2):
 * PBKDF2-HMAC key derivation + AES-256-GCM, differing only in the PBKDF2
 * hash. Uses the Web Crypto API.
 */
export const pbkdf2AesGcm = (
  name: string,
  hash: "SHA-256" | "SHA-512",
  deprecation?: Deprecation
): Scheme => ({
  deprecation,
  encrypts: true,
  requiredParams: ["s", "n", "c"],
  decode: async (params, passphrase) => {
    const { s: salt, n: nonce, c: ciphertext } = params;
    if (!salt || !nonce || !ciphertext) {
      throw new Error(`${name}: payload missing required key`);
    }

    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(passphrase),
      "PBKDF2",
      false,
      ["deriveKey"]
    );

    const key = await crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt,
        iterations: PBKDF2_ITERATIONS,
        hash,
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );

    // Throws on GCM authentication failure (wrong passphrase or tampering).
    const plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: nonce },
      key,
      ciphertext
    );

    return new TextDecoder().decode(plaintext);
  },
});
