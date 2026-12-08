import 'dart:convert';
import 'dart:typed_data';
import 'crypto.dart';
import 'renderer.dart';

String buildUrl(
  EncryptedPayload payload, {
  RendererSpec? renderer,
  String baseUrl = 'https://txtshr.run',
}) {
  return switch (payload.version) {
    // v1 (SPEC.md §4.1) and v2 (§4.2) share the same payload keys.
    1 || 2 => _buildPbkdf2Gcm(payload, renderer: renderer, baseUrl: baseUrl),
    _ => throw UnsupportedError('unknown payload version: ${payload.version}'),
  };
}

String _buildPbkdf2Gcm(
  EncryptedPayload payload, {
  required RendererSpec? renderer,
  required String baseUrl,
}) {
  String b64(Uint8List bytes) => base64Url.encode(bytes).replaceAll('=', '');

  var fragment = 'v=${payload.version}'
      '&s=${b64(payload.salt)}'
      '&n=${b64(payload.nonce)}'
      '&c=${b64(payload.ciphertext)}';

  if (renderer != null) {
    fragment += '&r=${Uri.encodeQueryComponent(renderer.toString())}';
  }

  final base = baseUrl.endsWith('/') ? baseUrl.substring(0, baseUrl.length - 1) : baseUrl;
  return '$base/#$fragment';
}
