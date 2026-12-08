package scheme

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"fmt"
	"hash"

	"golang.org/x/crypto/pbkdf2"
)

const (
	pbkdf2Iter  = 600_000
	pbkdf2Salt  = 16
	gcmNonceLen = 12
	aesKeyLen   = 32
)

// pbkdf2AESGCM is the construction shared by v1 (SPEC.md §4.1) and v2
// (SPEC.md §4.2): PBKDF2-HMAC key derivation + AES-256-GCM authenticated
// encryption, differing only in the PBKDF2 hash. A fresh random salt and
// nonce are generated on every Encode. Payload keys: "s" (salt), "n" (nonce),
// "c" (ciphertext with the 16-byte GCM tag appended).
type pbkdf2AESGCM struct {
	name        string           // version label used in error messages, e.g. "v1"
	hash        func() hash.Hash // PBKDF2 PRF hash
	deprecation *Deprecation     // nil for a current version
}

func (pbkdf2AESGCM) Encrypts() bool { return true }

func (s pbkdf2AESGCM) Deprecation() *Deprecation { return s.deprecation }

func (s pbkdf2AESGCM) aead(passphrase string, salt []byte) (cipher.AEAD, error) {
	key := pbkdf2.Key([]byte(passphrase), salt, pbkdf2Iter, aesKeyLen, s.hash)
	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, fmt.Errorf("creating cipher: %w", err)
	}
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, fmt.Errorf("creating GCM: %w", err)
	}
	return gcm, nil
}

func (s pbkdf2AESGCM) Encode(plaintext []byte, passphrase string) (Params, error) {
	salt := make([]byte, pbkdf2Salt)
	if _, err := rand.Read(salt); err != nil {
		return nil, fmt.Errorf("generating salt: %w", err)
	}
	nonce := make([]byte, gcmNonceLen)
	if _, err := rand.Read(nonce); err != nil {
		return nil, fmt.Errorf("generating nonce: %w", err)
	}

	gcm, err := s.aead(passphrase, salt)
	if err != nil {
		return nil, err
	}

	// Seal appends the 16-byte GCM authentication tag to the ciphertext.
	return Params{
		"s": salt,
		"n": nonce,
		"c": gcm.Seal(nil, nonce, plaintext, nil),
	}, nil
}

func (s pbkdf2AESGCM) Decode(p Params, passphrase string) ([]byte, error) {
	salt, nonce, ciphertext := p["s"], p["n"], p["c"]
	if len(salt) != pbkdf2Salt {
		return nil, fmt.Errorf(`%s: salt "s" length = %d, want %d`, s.name, len(salt), pbkdf2Salt)
	}
	if len(nonce) != gcmNonceLen {
		return nil, fmt.Errorf(`%s: nonce "n" length = %d, want %d`, s.name, len(nonce), gcmNonceLen)
	}
	if ciphertext == nil {
		return nil, fmt.Errorf(`%s: payload missing ciphertext key "c"`, s.name)
	}

	gcm, err := s.aead(passphrase, salt)
	if err != nil {
		return nil, err
	}
	plaintext, err := gcm.Open(nil, nonce, ciphertext, nil)
	if err != nil {
		return nil, fmt.Errorf("%s: decrypting (wrong passphrase or tampered payload): %w", s.name, err)
	}
	return plaintext, nil
}
