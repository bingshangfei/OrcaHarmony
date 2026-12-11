import nacl from 'tweetnacl';

export const TEXT = 0;
export const BINARY = 1;
export const HEADER_BYTES = 42;
export const NONCE_BYTES = 24;
export const AUTH_BYTES = 16;

interface DirectionCounter {
  high: number;
  low: number;
}

function counter(): DirectionCounter {
  return { high: 0, low: 0 };
}

function writeCounter(target: Uint8Array, offset: number, value: DirectionCounter): void {
  const view = new DataView(target.buffer, target.byteOffset, target.byteLength);
  view.setUint32(offset, value.high, false);
  view.setUint32(offset + 4, value.low, false);
}

function advance(value: DirectionCounter): void {
  if (value.low === 0xffffffff) {
    if (value.high === 0xffffffff) {
      throw new Error('Secure frame counter exhausted');
    }
    value.high++;
    value.low = 0;
  } else {
    value.low++;
  }
}

function join(parts: Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((sum, item) => sum + item.length, 0));
  let offset = 0;
  for (const item of parts) {
    result.set(item, offset);
    offset += item.length;
  }
  return result;
}

function same(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let difference = 0;
  for (let index = 0; index < a.length; index++) {
    difference |= a[index] ^ b[index];
  }
  return difference === 0;
}

export class ChannelFramer {
  private readonly outgoingDirection: number;
  private sent = counter();
  private received = counter();
  private closed = false;
  private sendKey: Uint8Array;
  private receiveKey: Uint8Array;
  readonly sessionId: Uint8Array;

  constructor(sendKey: Uint8Array, receiveKey: Uint8Array, sessionId: Uint8Array, outgoingDirection: number = 0) {
    if (sendKey.length !== 32 || receiveKey.length !== 32 || sessionId.length !== 32) {
      throw new Error('A secure frame channel needs three 32-byte values');
    }
    this.sendKey = sendKey.slice();
    this.receiveKey = receiveKey.slice();
    this.sessionId = sessionId.slice();
    this.outgoingDirection = outgoingDirection;
  }

  seal(payload: Uint8Array, kind: number): Uint8Array {
    this.assertOpen();
    if (kind !== TEXT && kind !== BINARY) {
      throw new Error('Unknown payload kind');
    }
    const nonce = this.nonce(this.outgoingDirection, kind, this.sent);
    const header = this.header(this.outgoingDirection, kind, this.sent);
    const box = nacl.secretbox(join([header, payload]), nonce, this.sendKey);
    advance(this.sent);
    return join([nonce, box]);
  }

  open(frame: Uint8Array, kind: number): Uint8Array {
    this.assertOpen();
    const incomingDirection = 1 - this.outgoingDirection;
    const nonce = this.nonce(incomingDirection, kind, this.received);
    if (frame.length < NONCE_BYTES + AUTH_BYTES + HEADER_BYTES || !same(nonce, frame.subarray(0, 24))) {
      throw new Error('Secure frame direction, kind or counter does not match');
    }
    const clear = nacl.secretbox.open(frame.subarray(24), nonce, this.receiveKey);
    if (!clear || !same(clear.subarray(0, HEADER_BYTES), this.header(incomingDirection, kind, this.received))) {
      throw new Error('Secure frame could not be authenticated');
    }
    advance(this.received);
    return clear.slice(HEADER_BYTES);
  }

  destroy(): void {
    this.closed = true;
    this.sendKey.fill(0);
    this.receiveKey.fill(0);
  }

  private nonce(direction: number, kind: number, value: DirectionCounter): Uint8Array {
    const result = new Uint8Array(24);
    result.set(this.sessionId.subarray(0, 12));
    result[12] = 2;
    result[13] = direction;
    result[14] = kind;
    result[15] = 0;
    writeCounter(result, 16, value);
    return result;
  }

  private header(direction: number, kind: number, value: DirectionCounter): Uint8Array {
    const result = new Uint8Array(HEADER_BYTES);
    result.set(this.sessionId);
    result[32] = direction;
    result[33] = kind;
    writeCounter(result, 34, value);
    return result;
  }

  private assertOpen(): void {
    if (this.closed) {
      throw new Error('Secure channel is closed');
    }
  }
}
