import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import nacl from 'tweetnacl';
import { hex, hkdfSha256, sha256 } from '../src/core/digest.ts';
import { ChannelFramer, BINARY, TEXT } from '../src/core/frames.ts';
import { deriveSession, encodeTranscript, validateReady } from '../src/core/transcript.ts';

const encoder = new TextEncoder();
const body = key => Buffer.from(key, 'hex').toString('base64');

function records() {
  const hello = {
    type: 'e2ee_hello', v: 2,
    clientPublicKeyB64: body('11'.repeat(32)), clientNonceB64: body('22'.repeat(32)),
    capabilities: { framing: [2], payloadKinds: ['text', 'binary'] },
    context: { protocol: 'orca-mobile-e2ee', initiator: 'mobile', responder: 'desktop', transport: 'direct' }
  };
  const ready = {
    type: 'e2ee_ready', v: 2,
    desktopPublicKeyB64: body('33'.repeat(32)), clientNonceB64: hello.clientNonceB64,
    desktopNonceB64: body('44'.repeat(32)),
    selection: { framing: 2, payloadKinds: ['text', 'binary'] },
    context: { protocol: 'orca-mobile-e2ee', initiator: 'mobile', responder: 'desktop', transport: 'direct' }
  };
  return { hello, ready };
}

describe('local digest primitives', () => {
  it('matches standard SHA-256 vectors', () => {
    assert.equal(hex(sha256(encoder.encode(''))), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    assert.equal(hex(sha256(encoder.encode('abc'))), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });

  it('matches RFC 5869 HKDF-SHA256 test case 1', () => {
    const result = hkdfSha256(
      Uint8Array.from({ length: 22 }, () => 0x0b),
      Uint8Array.from(Buffer.from('000102030405060708090a0b0c', 'hex')),
      Uint8Array.from(Buffer.from('f0f1f2f3f4f5f6f7f8f9', 'hex')),
      42
    );
    assert.equal(hex(result), '3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf34007208d5b887185865');
  });
});

describe('v2 contract', () => {
  it('rejects downgrade, key change and context substitution', () => {
    const { hello, ready } = records();
    assert.equal(validateReady(hello, ready, ready.desktopPublicKeyB64).v, 2);
    assert.throws(() => validateReady(hello, { ...ready, v: 1 }, ready.desktopPublicKeyB64));
    assert.throws(() => validateReady(hello, ready, body('55'.repeat(32))));
    assert.throws(() => validateReady(hello, { ...ready, context: { ...ready.context, relayHostId: 'abcdefghijklmnop' } },
      ready.desktopPublicKeyB64));
  });

  it('binds transport, key material and transcript deterministically', () => {
    const { hello, ready } = records();
    assert.deepEqual(encodeTranscript(hello, ready), encodeTranscript(structuredClone(hello), structuredClone(ready)));
    const session = deriveSession(new Uint8Array(32).fill(6), hello, ready);
    assert.equal(session.sendKey.length, 32);
    assert.equal(session.sessionId.length, 32);
    assert.notDeepEqual(session.sendKey, session.receiveKey);
    const relay = structuredClone(hello);
    relay.context.transport = 'relay';
    relay.context.relayHostId = 'abcdefghijklmnop';
    assert.notDeepEqual(encodeTranscript(hello, ready), encodeTranscript(relay, ready));
  });

  it('encrypts both directions and rejects a replayed or retagged frame', () => {
    const keys = Array.from({ length: 3 }, (_, index) => new Uint8Array(32).fill(index + 1));
    const mobile = new ChannelFramer(keys[0], keys[1], keys[2]);
    const desktop = new ChannelFramer(keys[1], keys[0], keys[2], 1);
    const frame = mobile.seal(encoder.encode('status.get'), TEXT);
    assert.equal(new TextDecoder().decode(desktop.open(frame, TEXT)), 'status.get');
    assert.throws(() => desktop.open(frame, TEXT));
    assert.throws(() => mobile.open(frame, TEXT));
    const binary = desktop.seal(Uint8Array.of(1, 2, 3), BINARY);
    assert.deepEqual(mobile.open(binary, BINARY), Uint8Array.of(1, 2, 3));
  });

  it('uses a real Curve25519 precomputed key', () => {
    const desktopPair = nacl.box.keyPair();
    const mobilePair = nacl.box.keyPair();
    const shared = nacl.box.before(desktopPair.publicKey, mobilePair.secretKey);
    const { hello, ready } = records();
    hello.clientPublicKeyB64 = Buffer.from(mobilePair.publicKey).toString('base64');
    ready.desktopPublicKeyB64 = Buffer.from(desktopPair.publicKey).toString('base64');
    const session = deriveSession(shared, hello, ready);
    assert.equal(session.sendKey.length, 32);
  });
});
