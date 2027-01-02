import { xchacha20 } from '@noble/ciphers/chacha.js';
import { blake2b } from '@noble/hashes/blake2.js';
import {
  LocalDecrypt,
  LocalEncrypt,
  LocalExportKey,
  LocalGenerateKey,
  LocalImportKey,
  LocalProtocol,
  PAE,
  type Key,
} from 'paseto';

export type PaserkV4Local = `k4.local.${string}`;

export interface LocalV4Key extends Key {
  readonly algorithm: {
    readonly name: 'PASETO v4.local';
  };
  readonly type: 'secret';
  readonly version: 4;
  readonly kind: 'local';
}

const keyMaterialMap = new WeakMap<LocalV4Key, Uint8Array>();
const encoder = new TextEncoder();
const HEADER_V4_LOCAL = encoder.encode('v4.local.');
const ENC_DOMAIN = encoder.encode('paseto-encryption-key');
const AUTH_DOMAIN = encoder.encode('paseto-auth-key-for-aead');
const PASERK_PREFIX = 'k4.local.';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function concatBytes(...chunks: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const chunk of chunks) total += chunk.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function createV4Key(rawBytes: Uint8Array, extractable = false): LocalV4Key {
  if (rawBytes.length !== 32) {
    throw new Error('PASETO v4.local key must be exactly 32 bytes');
  }
  const key: LocalV4Key = Object.freeze({
    algorithm: Object.freeze({ name: 'PASETO v4.local' as const }),
    extractable,
    type: 'secret' as const,
    version: 4 as const,
    kind: 'local' as const,
  });
  keyMaterialMap.set(key, new Uint8Array(rawBytes));
  return key;
}

function getKeyMaterial(key: LocalV4Key): Uint8Array {
  const material = keyMaterialMap.get(key);
  if (!material) {
    throw new Error('Unknown PASETO v4.local key handle');
  }
  return material;
}

function deriveSubkeys(masterKey: Uint8Array, nonce: Uint8Array): {
  encryptionKey: Uint8Array;
  cipherNonce: Uint8Array;
  authKey: Uint8Array;
} {
  const encInput = concatBytes(ENC_DOMAIN, nonce);
  const encMaterial = blake2b(encInput, { key: masterKey, dkLen: 56 });
  const authInput = concatBytes(AUTH_DOMAIN, nonce);
  const authKey = blake2b(authInput, { key: masterKey, dkLen: 32 });
  return {
    encryptionKey: encMaterial.subarray(0, 32),
    cipherNonce: encMaterial.subarray(32, 56),
    authKey,
  };
}

export function isPaserkV4Local(value: string): value is PaserkV4Local {
  return value.startsWith(PASERK_PREFIX);
}

export function encodePaserkV4FromBytes(rawBytes: Uint8Array): PaserkV4Local {
  if (rawBytes.length !== 32) {
    throw new Error('PASERK k4.local requires 32 bytes');
  }
  return `${PASERK_PREFIX}${toBase64Url(rawBytes)}`;
}

export const pasetoV4 = new LocalProtocol(
  LocalGenerateKey<4, LocalV4Key>({
    version: 4,
    run: async (extractable = false) => {
      const random = crypto.getRandomValues(new Uint8Array(32));
      return createV4Key(random, extractable);
    },
  }),
  LocalImportKey<4, LocalV4Key>({
    version: 4,
    run: async (paserk, extractable = false) => {
      if (!paserk.startsWith(PASERK_PREFIX)) {
        throw new Error('Expected a k4.local PASERK string');
      }
      const raw = fromBase64Url(paserk.slice(PASERK_PREFIX.length));
      return createV4Key(raw, extractable);
    },
  }),
  LocalExportKey<4, LocalV4Key>({
    version: 4,
    run: async (key) => {
      if (!key.extractable) {
        throw new Error('Key is not extractable');
      }
      return `${PASERK_PREFIX}${toBase64Url(getKeyMaterial(key))}` as PaserkV4Local;
    },
  }),
  LocalEncrypt<4, LocalV4Key>({
    version: 4,
    run: async (key, plaintext, footer, implicitAssertion) => {
      const masterKey = getKeyMaterial(key);
      const nonce = crypto.getRandomValues(new Uint8Array(32));
      const { encryptionKey, cipherNonce, authKey } = deriveSubkeys(masterKey, nonce);
      const ciphertext = xchacha20(encryptionKey, cipherNonce, plaintext);
      const preAuth = PAE([HEADER_V4_LOCAL, nonce, ciphertext, footer, implicitAssertion]);
      const tag = blake2b(preAuth, { key: authKey, dkLen: 32 });
      return concatBytes(nonce, ciphertext, tag);
    },
  }),
  LocalDecrypt<4, LocalV4Key>({
    version: 4,
    run: async (key, payload, footer, implicitAssertion) => {
      if (payload.length < 64) {
        throw new Error('Invalid PASETO v4.local payload length');
      }
      const masterKey = getKeyMaterial(key);
      const nonce = payload.subarray(0, 32);
      const ciphertext = payload.subarray(32, payload.length - 32);
      const tag = payload.subarray(payload.length - 32);
      const { encryptionKey, cipherNonce, authKey } = deriveSubkeys(masterKey, nonce);
      const preAuth = PAE([HEADER_V4_LOCAL, nonce, ciphertext, footer, implicitAssertion]);
      const expectedTag = blake2b(preAuth, { key: authKey, dkLen: 32 });
      if (!constantTimeEqual(tag, expectedTag)) {
        throw new Error('PASETO v4.local authentication failed');
      }
      return xchacha20(encryptionKey, cipherNonce, ciphertext);
    },
  }),
);
