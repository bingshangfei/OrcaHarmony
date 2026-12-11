import { hkdfSha256, sha256 } from './digest.ts';

export interface Binding {
  protocol: 'orca-mobile-e2ee';
  initiator: 'mobile';
  responder: 'desktop';
  transport: 'direct' | 'relay';
  relayHostId?: string;
}

export interface HelloRecord {
  type: 'e2ee_hello';
  v: 2;
  clientPublicKeyB64: string;
  clientNonceB64: string;
  capabilities: { framing: number[]; payloadKinds: string[] };
  context: Binding;
}

export interface ReadyRecord {
  type: 'e2ee_ready';
  v: 2;
  desktopPublicKeyB64: string;
  clientNonceB64: string;
  desktopNonceB64: string;
  selection: { framing: number; payloadKinds: string[] };
  context: Binding;
}

export interface DerivedSession {
  sendKey: Uint8Array;
  receiveKey: Uint8Array;
  sessionId: Uint8Array;
  transcriptHash: Uint8Array;
}

const utf8 = new TextEncoder();

function concat(parts: Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((total, item) => total + item.length, 0));
  let offset = 0;
  for (const item of parts) {
    result.set(item, offset);
    offset += item.length;
  }
  return result;
}

function u32(value: number): Uint8Array {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value, false);
  return bytes;
}

function lengthPrefixed(bytes: Uint8Array): Uint8Array {
  return concat([u32(bytes.length), bytes]);
}

function field(name: string, value: Uint8Array): Uint8Array {
  return concat([lengthPrefixed(utf8.encode(name)), lengthPrefixed(value)]);
}

function strings(values: string[]): Uint8Array {
  return concat([u32(values.length), ...values.map(value => lengthPrefixed(utf8.encode(value)))]);
}

function numbers(values: number[]): Uint8Array {
  return concat([u32(values.length), ...values.map(value => u32(value))]);
}

export function decodeFixed32(value: string, label: string): Uint8Array {
  if (typeof value !== 'string' || value.length !== 44 || !/^[A-Za-z0-9+/]{43}=$/.test(value)) {
    throw new Error('Invalid ' + label);
  }
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < bytes.length; index++) {
    bytes[index] = binary.charCodeAt(index);
  }
  if (bytes.length !== 32) {
    throw new Error('Invalid ' + label);
  }
  return bytes;
}

function context(parts: Uint8Array[], role: string, value: Binding): void {
  parts.push(field(role + '.context.protocol', utf8.encode(value.protocol)));
  parts.push(field(role + '.context.initiator', utf8.encode(value.initiator)));
  parts.push(field(role + '.context.responder', utf8.encode(value.responder)));
  parts.push(field(role + '.context.transport', utf8.encode(value.transport)));
  parts.push(field(role + '.context.relay-host-id', utf8.encode(value.relayHostId ?? '')));
}

export function encodeTranscript(hello: HelloRecord, ready: ReadyRecord): Uint8Array {
  const mobile = 'mobile-to-desktop';
  const desktop = 'desktop-to-mobile';
  const parts: Uint8Array[] = [
    field('domain', utf8.encode('orca-mobile-e2ee/v2/transcript')),
    field(mobile + '.type', utf8.encode(hello.type)),
    field(mobile + '.version', u32(hello.v)),
    field(mobile + '.client-public-key', decodeFixed32(hello.clientPublicKeyB64, 'client public key')),
    field(mobile + '.client-nonce', decodeFixed32(hello.clientNonceB64, 'client nonce')),
    field(mobile + '.capabilities.framing', numbers(hello.capabilities.framing)),
    field(mobile + '.capabilities.payload-kinds', strings(hello.capabilities.payloadKinds))
  ];
  context(parts, mobile, hello.context);
  parts.push(field(desktop + '.type', utf8.encode(ready.type)));
  parts.push(field(desktop + '.version', u32(ready.v)));
  parts.push(field(desktop + '.desktop-public-key', decodeFixed32(ready.desktopPublicKeyB64, 'desktop public key')));
  parts.push(field(desktop + '.client-nonce-echo', decodeFixed32(ready.clientNonceB64, 'client nonce echo')));
  parts.push(field(desktop + '.desktop-nonce', decodeFixed32(ready.desktopNonceB64, 'desktop nonce')));
  parts.push(field(desktop + '.selection.framing', u32(ready.selection.framing)));
  parts.push(field(desktop + '.selection.payload-kinds', strings(ready.selection.payloadKinds)));
  context(parts, desktop, ready.context);
  return concat(parts);
}

function sameBinding(expected: Binding, actual: Binding): boolean {
  if (!actual || actual.protocol !== expected.protocol || actual.initiator !== expected.initiator ||
    actual.responder !== expected.responder || actual.transport !== expected.transport ||
    actual.relayHostId !== expected.relayHostId) {
    return false;
  }
  return Object.keys(actual).length === (expected.relayHostId === undefined ? 4 : 5);
}

export function validateReady(hello: HelloRecord, value: unknown, pinnedDesktopKey: string): ReadyRecord {
  if (!value || typeof value !== 'object') {
    throw new Error('Invalid secure handshake reply');
  }
  const ready = value as Record<string, unknown>;
  const selection = ready.selection as Record<string, unknown> | undefined;
  if (ready.type !== 'e2ee_ready' || ready.v !== 2 || ready.desktopPublicKeyB64 !== pinnedDesktopKey ||
    ready.clientNonceB64 !== hello.clientNonceB64 || typeof ready.desktopNonceB64 !== 'string' ||
    !selection || selection.framing !== 2 || !Array.isArray(selection.payloadKinds) ||
    selection.payloadKinds.length !== 2 || selection.payloadKinds[0] !== 'text' ||
    selection.payloadKinds[1] !== 'binary' || selection.cipher !== undefined ||
    !sameBinding(hello.context, ready.context as Binding) || Object.keys(ready).length !== 7) {
    throw new Error('The desktop did not complete the expected secure handshake');
  }
  decodeFixed32(ready.desktopPublicKeyB64 as string, 'desktop public key');
  decodeFixed32(ready.desktopNonceB64, 'desktop nonce');
  return ready as unknown as ReadyRecord;
}

export function deriveSession(precomputedKey: Uint8Array, hello: HelloRecord, ready: ReadyRecord): DerivedSession {
  if (precomputedKey.length !== 32) {
    throw new Error('A 32-byte precomputed key is required');
  }
  const transcript = encodeTranscript(hello, ready);
  const transcriptHash = sha256(transcript);
  const salt = sha256(concat([
    utf8.encode('orca-mobile-e2ee/v2/salt\0'),
    decodeFixed32(hello.clientNonceB64, 'client nonce'),
    decodeFixed32(ready.desktopNonceB64, 'desktop nonce')
  ]));
  const info = concat([utf8.encode('orca-mobile-e2ee/v2/session\0'), transcriptHash]);
  const material = hkdfSha256(precomputedKey, salt, info, 96);
  const session = {
    sendKey: material.slice(0, 32),
    receiveKey: material.slice(32, 64),
    sessionId: material.slice(64, 96),
    transcriptHash
  };
  material.fill(0);
  return session;
}
