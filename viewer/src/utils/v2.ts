import { pbkdf2AesGcm } from "./pbkdf2gcm";

/**
 * SPEC.md §4.2: PBKDF2-HMAC-SHA-512 + AES-256-GCM, using only CNSA 2.0
 * primitives (AES-256, SHA-512) so the scheme is post-quantum.
 */
export const v2 = pbkdf2AesGcm("v2", "SHA-512");
