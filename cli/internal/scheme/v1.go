package scheme

import "crypto/sha256"

// v1 implements SPEC.md §4.1: PBKDF2-HMAC-SHA-256 + AES-256-GCM. Deprecated
// in favour of v2; kept so existing links keep decrypting.
var v1 = pbkdf2AESGCM{
	name: "v1",
	hash: sha256.New,
	deprecation: &Deprecation{
		Reason:      "PBKDF2-SHA-256 is not in NSA's CNSA 2.0 suite",
		Replacement: V2,
	},
}
