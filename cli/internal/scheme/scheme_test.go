package scheme

import (
	"bytes"
	"encoding/base64"
	"testing"
)

func TestRegistry_ContainsAllVersions(t *testing.T) {
	for _, version := range []string{V0, V1, V2} {
		if _, ok := Registry[version]; !ok {
			t.Errorf("Registry missing version %q", version)
		}
	}
	if _, ok := Registry[Latest]; !ok {
		t.Errorf("Latest (%q) not present in Registry", Latest)
	}
	if !Registry[Latest].Encrypts() {
		t.Error("Latest must be an encrypting version (SPEC.md §4.0)")
	}
}

func TestLatest_IsV2(t *testing.T) {
	// SPEC.md §4.2: producers emit the CNSA 2.0-aligned version by default.
	if Latest != V2 {
		t.Errorf("Latest = %q, want %q", Latest, V2)
	}
}

func TestLatest_IsNotDeprecated(t *testing.T) {
	if d := Registry[Latest].Deprecation(); d != nil {
		t.Errorf("Latest (v%s) is deprecated (%+v); producers must not emit a deprecated version by default", Latest, d)
	}
}

func TestDeprecation_V1SuggestsV2(t *testing.T) {
	d := Registry[V1].Deprecation()
	if d == nil {
		t.Fatal("v1 is not deprecated, want deprecated in favour of v2")
	}
	if d.Replacement != V2 {
		t.Errorf("v1 replacement = %q, want %q", d.Replacement, V2)
	}
	if d.Reason == "" {
		t.Error("v1 deprecation has an empty reason")
	}
}

func TestDeprecation_ReplacementsAreUsable(t *testing.T) {
	// A suggestion must point somewhere a producer can actually go: a
	// registered, encrypting, non-deprecated version.
	for version, s := range Registry {
		d := s.Deprecation()
		if d == nil {
			continue
		}
		r, ok := Registry[d.Replacement]
		if !ok {
			t.Errorf("v%s suggests unregistered v%s", version, d.Replacement)
			continue
		}
		if !r.Encrypts() {
			t.Errorf("v%s suggests non-encrypting v%s", version, d.Replacement)
		}
		if r.Deprecation() != nil {
			t.Errorf("v%s suggests v%s, which is itself deprecated", version, d.Replacement)
		}
	}
}

func TestV0_Encrypts(t *testing.T) {
	if Registry[V0].Encrypts() {
		t.Error("v0.Encrypts() = true, want false")
	}
}

func TestV0_RoundtripIgnoresPassphrase(t *testing.T) {
	s := Registry[V0]
	p, err := s.Encode([]byte("hello"), "ignored")
	if err != nil {
		t.Fatalf("Encode: %v", err)
	}
	// Decode with a different (and empty) passphrase must succeed: v0 does
	// not use one.
	got, err := s.Decode(p, "")
	if err != nil {
		t.Fatalf("Decode: %v", err)
	}
	if string(got) != "hello" {
		t.Errorf("roundtrip = %q, want %q", got, "hello")
	}
}

func TestV0_ParamsShape(t *testing.T) {
	p, err := Registry[V0].Encode([]byte("hello"), "")
	if err != nil {
		t.Fatalf("Encode: %v", err)
	}
	if len(p) != 1 {
		t.Errorf("v0 params has %d keys, want 1", len(p))
	}
	if !bytes.Equal(p["c"], []byte("hello")) {
		t.Errorf(`p["c"] = %q, want raw plaintext`, p["c"])
	}
}

func TestV0_DecodeMissingContent(t *testing.T) {
	if _, err := Registry[V0].Decode(Params{}, ""); err == nil {
		t.Error(`Decode of params without "c" succeeded, want error`)
	}
}

func TestV0_DecodeIgnoresUnknownKeys(t *testing.T) {
	// SPEC.md §3: unknown keys must be ignored for forward compatibility.
	p := Params{"c": []byte("hello"), "zz": []byte("future")}
	got, err := Registry[V0].Decode(p, "")
	if err != nil {
		t.Fatalf("Decode: %v", err)
	}
	if string(got) != "hello" {
		t.Errorf("roundtrip = %q, want %q", got, "hello")
	}
}

// encryptingVersions are the PBKDF2 + AES-256-GCM versions (SPEC.md §4.1,
// §4.2); the shared behavioural tests below run against each of them.
var encryptingVersions = []string{V1, V2}

func forEachEncrypting(t *testing.T, fn func(t *testing.T, s Scheme)) {
	t.Helper()
	for _, v := range encryptingVersions {
		t.Run("v"+v, func(t *testing.T) { fn(t, Registry[v]) })
	}
}

func TestEncrypting_Encrypts(t *testing.T) {
	forEachEncrypting(t, func(t *testing.T, s Scheme) {
		if !s.Encrypts() {
			t.Error("Encrypts() = false, want true")
		}
	})
}

func TestEncrypting_Roundtrip(t *testing.T) {
	plaintext := []byte("héllo wörld — ünïcödé ✓ 日本語")
	forEachEncrypting(t, func(t *testing.T, s Scheme) {
		p, err := s.Encode(plaintext, "correct horse battery staple")
		if err != nil {
			t.Fatalf("Encode: %v", err)
		}
		got, err := s.Decode(p, "correct horse battery staple")
		if err != nil {
			t.Fatalf("Decode: %v", err)
		}
		if !bytes.Equal(got, plaintext) {
			t.Errorf("roundtrip = %q, want %q", got, plaintext)
		}
	})
}

func TestEncrypting_ParamsShape(t *testing.T) {
	plaintext := []byte("hello world")
	forEachEncrypting(t, func(t *testing.T, s Scheme) {
		p, err := s.Encode(plaintext, "pw")
		if err != nil {
			t.Fatalf("Encode: %v", err)
		}
		if len(p) != 3 {
			t.Errorf("params has %d keys, want 3 (s, n, c)", len(p))
		}
		if len(p["s"]) != 16 {
			t.Errorf("salt length = %d, want 16", len(p["s"]))
		}
		if len(p["n"]) != 12 {
			t.Errorf("nonce length = %d, want 12", len(p["n"]))
		}
		if want := len(plaintext) + 16; len(p["c"]) != want {
			t.Errorf("ciphertext length = %d, want %d (plaintext + 16-byte GCM tag)", len(p["c"]), want)
		}
	})
}

func TestEncrypting_WrongPassphraseFails(t *testing.T) {
	forEachEncrypting(t, func(t *testing.T, s Scheme) {
		p, err := s.Encode([]byte("secret"), "right")
		if err != nil {
			t.Fatalf("Encode: %v", err)
		}
		if _, err := s.Decode(p, "wrong"); err == nil {
			t.Error("Decode with wrong passphrase succeeded, want authentication failure")
		}
	})
}

func TestEncrypting_TamperDetection(t *testing.T) {
	forEachEncrypting(t, func(t *testing.T, s Scheme) {
		p, err := s.Encode([]byte("secret"), "pw")
		if err != nil {
			t.Fatalf("Encode: %v", err)
		}
		p["c"][0] ^= 0x01
		if _, err := s.Decode(p, "pw"); err == nil {
			t.Error("Decode of tampered ciphertext succeeded, want authentication failure")
		}
	})
}

func TestEncrypting_FreshRandomness(t *testing.T) {
	// SPEC.md §2.1: fresh salt and nonce every call, so encrypting the same
	// plaintext twice must yield entirely distinct params.
	forEachEncrypting(t, func(t *testing.T, s Scheme) {
		first, err := s.Encode([]byte("same input"), "pw")
		if err != nil {
			t.Fatalf("Encode: %v", err)
		}
		second, err := s.Encode([]byte("same input"), "pw")
		if err != nil {
			t.Fatalf("Encode: %v", err)
		}
		for _, key := range []string{"s", "n", "c"} {
			if bytes.Equal(first[key], second[key]) {
				t.Errorf("key %q identical across two Encode calls, want fresh randomness", key)
			}
		}
	})
}

func TestEncrypting_DecodeRejectsMissingParams(t *testing.T) {
	forEachEncrypting(t, func(t *testing.T, s Scheme) {
		valid, err := s.Encode([]byte("secret"), "pw")
		if err != nil {
			t.Fatalf("Encode: %v", err)
		}
		for _, missing := range []string{"s", "n", "c"} {
			t.Run("missing_"+missing, func(t *testing.T) {
				p := Params{}
				for k, v := range valid {
					if k != missing {
						p[k] = v
					}
				}
				if _, err := s.Decode(p, "pw"); err == nil {
					t.Errorf("Decode without %q succeeded, want error", missing)
				}
			})
		}
	})
}

func TestEncrypting_VersionsAreNotInterchangeable(t *testing.T) {
	// v1 and v2 share a payload shape but derive different keys, so a payload
	// relabelled as the other version must fail authentication.
	for _, pair := range [][2]string{{V1, V2}, {V2, V1}} {
		from, to := pair[0], pair[1]
		t.Run("v"+from+"_as_v"+to, func(t *testing.T) {
			p, err := Registry[from].Encode([]byte("secret"), "pw")
			if err != nil {
				t.Fatalf("Encode: %v", err)
			}
			if _, err := Registry[to].Decode(p, "pw"); err == nil {
				t.Errorf("v%s payload decoded as v%s, want authentication failure", from, to)
			}
		})
	}
}

func TestV2_KnownAnswer(t *testing.T) {
	// Fixed vector, also asserted by viewer/src/utils/scheme.test.ts, so the Go
	// producer and the Web Crypto viewer are pinned to the same bytes.
	b64 := func(s string) []byte {
		t.Helper()
		b, err := base64.RawURLEncoding.DecodeString(s)
		if err != nil {
			t.Fatalf("decoding vector: %v", err)
		}
		return b
	}
	p := Params{
		"s": b64("wfybtrBTsA8Gy5kjIZdqdg"),
		"n": b64("hHHsZcJUjo8gubOA"),
		"c": b64("lGwl0Sx8tCl_12CXSULF-HUu1t4gRU_dso9X"),
	}
	got, err := Registry[V2].Decode(p, "hunter2")
	if err != nil {
		t.Fatalf("Decode: %v", err)
	}
	if string(got) != "hello world" {
		t.Errorf("Decode = %q, want %q", got, "hello world")
	}
}
