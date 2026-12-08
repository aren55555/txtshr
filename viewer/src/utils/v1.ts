import { pbkdf2AesGcm } from "./pbkdf2gcm";

/**
 * SPEC.md §4.1: PBKDF2-HMAC-SHA-256 + AES-256-GCM. Deprecated in favour of v2;
 * still decrypted so existing links keep working.
 */
export const v1 = pbkdf2AesGcm("v1", "SHA-256", {
  reason: "PBKDF2-SHA-256 is not in NSA's CNSA 2.0 suite",
  replacement: "2",
});
