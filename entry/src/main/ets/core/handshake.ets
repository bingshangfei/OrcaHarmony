import { cryptoFramework } from '@kit.CryptoArchitectureKit';
import nacl from '../vendor/tweetnacl/nacl';
import { base64Key, base64Of, bytesOf, merge, textOf, wipe } from './bytes';
import { hkdf, sha256 } from './digest';

export class E2eeContext {
  protocol: string = 'orca-mobile-e2ee';
  initiator: string = 'mobile';
  responder: string = 'desktop';
  transport: string = 'direct';
  relayHostId: string = '';
}

export class HelloRecord {
  type: string = 'e2ee_hello';
  v: number = 2;
  clientPublicKeyB64: string = '';
  clientNonceB64: string = '';
  capabilities: HelloCaps = new HelloCaps();
  context: E2eeContext = new E2eeContext();
}

class HelloCaps {
  framing: number[] = [2];
  payloadKinds: string[] = ['text', 'binary'];
}

class ReadySelection {
  framing: number = 0;
  payloadKinds: string[] = [];
  cipher?: string;
}

export class ReadyRecord {
  type: string = '';
  v: number = 0;
  desktopPublicKeyB64: string = '';
  clientNonceB64: string = '';
  desktopNonceB64: string = '';
  selection: ReadySelection = new ReadySelection();
  context: E2eeContext = new E2eeContext();
}

export class HandshakeStart {
  hello: HelloRecord;
  shared: Uint8Array;

  constructor(hello: HelloRecord, shared: Uint8Array) {
    this.hello = hello;
    this.shared = shared;
  }
}

export class SessionMaterial {
  sendKey: Uint8Array;
  receiveKey: Uint8Array;
  sessionId: Uint8Array;
  transcriptHash: Uint8Array;

  constructor(sendKey: Uint8Array, receiveKey: Uint8Array, sessionId: Uint8Array, transcriptHash: Uint8Array) {
    this.sendKey = sendKey;
    this.receiveKey = receiveKey;
    this.sessionId = sessionId;
    this.transcriptHash = transcriptHash;
  }
}

function u32(value: number): Uint8Array {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value, false);
  return bytes;
}

function sized(bytes: Uint8Array): Uint8Array {
  return merge([u32(bytes.length), bytes]);
}

function field(name: string, value: Uint8Array): Uint8Array {
  return merge([sized(bytesOf(name)), sized(value)]);
}

function textField(name: string, value: string): Uint8Array {
  return field(name, bytesOf(value));
}

function strings(values: string[]): Uint8Array {
  const parts: Uint8Array[] = [u32(values.length)];
  values.forEach(value => parts.push(sized(bytesOf(value))));
  return merge(parts);
}

function numbers(values: number[]): Uint8Array {
  const parts: Uint8Array[] = [u32(values.length)];
  values.forEach(value => parts.push(u32(value)));
  return merge(parts);
}

function addContext(parts: Uint8Array[], role: string, value: E2eeContext): void {
  parts.push(textField(role + '.context.protocol', value.protocol));
  parts.push(textField(role + '.context.initiator', value.initiator));
  parts.push(textField(role + '.context.responder', value.responder));
  parts.push(textField(role + '.context.transport', value.transport));
  parts.push(textField(role + '.context.relay-host-id', value.relayHostId));
}

function transcript(hello: HelloRecord, ready: ReadyRecord): Uint8Array {
  const mobile = 'mobile-to-desktop';
  const desktop = 'desktop-to-mobile';
  const values: Uint8Array[] = [
    textField('domain', 'orca-mobile-e2ee/v2/transcript'),
    textField(mobile + '.type', hello.type),
    field(mobile + '.version', u32(hello.v)),
    field(mobile + '.client-public-key', base64Key(hello.clientPublicKeyB64)),
    field(mobile + '.client-nonce', base64Key(hello.clientNonceB64)),
    field(mobile + '.capabilities.framing', numbers(hello.capabilities.framing)),
    field(mobile + '.capabilities.payload-kinds', strings(hello.capabilities.payloadKinds))
  ];
  addContext(values, mobile, hello.context);
  values.push(textField(desktop + '.type', ready.type));
  values.push(field(desktop + '.version', u32(ready.v)));
  values.push(field(desktop + '.desktop-public-key', base64Key(ready.desktopPublicKeyB64)));
  values.push(field(desktop + '.client-nonce-echo', base64Key(ready.clientNonceB64)));
  values.push(field(desktop + '.desktop-nonce', base64Key(ready.desktopNonceB64)));
  values.push(field(desktop + '.selection.framing', u32(ready.selection.framing)));
  values.push(field(desktop + '.selection.payload-kinds', strings(ready.selection.payloadKinds)));
  addContext(values, desktop, ready.context);
  return merge(values);
}

function checkContext(expected: E2eeContext, actual: E2eeContext): boolean {
  return actual.protocol === expected.protocol && actual.initiator === expected.initiator &&
    actual.responder === expected.responder && actual.transport === expected.transport &&
    actual.relayHostId === expected.relayHostId;
}

export function readReady(hello: HelloRecord, raw: string, pinned: string): ReadyRecord {
  const ready = JSON.parse(raw) as ReadyRecord;
  const choice = ready.selection;
  if (ready.type !== 'e2ee_ready' || ready.v !== 2 || ready.desktopPublicKeyB64 !== pinned ||
    ready.clientNonceB64 !== hello.clientNonceB64 || ready.desktopNonceB64.length !== 44 ||
    choice.framing !== 2 || choice.payloadKinds.length !== 2 || choice.payloadKinds[0] !== 'text' ||
    choice.payloadKinds[1] !== 'binary' || choice.cipher !== undefined || !checkContext(hello.context, ready.context)) {
    throw new Error('The desktop did not complete the expected encrypted handshake.');
  }
  base64Key(ready.desktopPublicKeyB64);
  base64Key(ready.desktopNonceB64);
  return ready;
}

export function startHandshake(pinned: string): HandshakeStart {
  const pair = nacl.box.keyPair();
  const entropy = cryptoFramework.createRandom().generateRandomSync(32);
  if (entropy.data.length !== 32) {
    throw new Error('The system random source returned too few bytes.');
  }
  const hello = new HelloRecord();
  hello.clientPublicKeyB64 = base64Of(pair.publicKey);
  hello.clientNonceB64 = base64Of(entropy.data);
  const shared = nacl.box.before(base64Key(pinned), pair.secretKey);
  wipe(pair.secretKey);
  return new HandshakeStart(hello, shared);
}

export function completeHandshake(shared: Uint8Array, hello: HelloRecord, ready: ReadyRecord): SessionMaterial {
  const digest = sha256(transcript(hello, ready));
  const salt = sha256(merge([bytesOf('orca-mobile-e2ee/v2/salt\0'), base64Key(hello.clientNonceB64),
    base64Key(ready.desktopNonceB64)]));
  const material = hkdf(shared, salt, merge([bytesOf('orca-mobile-e2ee/v2/session\0'), digest]), 96);
  const session = new SessionMaterial(material.slice(0, 32), material.slice(32, 64), material.slice(64, 96), digest);
  wipe(shared);
  material.fill(0);
  return session;
}
