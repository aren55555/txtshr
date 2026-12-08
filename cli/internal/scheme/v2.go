package scheme

import "crypto/sha512"

// v2 implements SPEC.md §4.2: PBKDF2-HMAC-SHA-512 + AES-256-GCM, using only
// CNSA 2.0 primitives (AES-256, SHA-512) so the scheme is post-quantum.
var v2 = pbkdf2AESGCM{name: "v2", hash: sha512.New}
