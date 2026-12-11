import nacl from '../vendor/tweetnacl/nacl';
import { base64Bytes, base64Of, bytesOf, identical, merge, textOf, wipe } from './bytes';

const TEXT = 0;
const HEADER = 42;

class Counter {
  high: number = 0;
  low: number = 0;
}

function write(target: Uint8Array, offset: number, value: Counter): void {
  const view = new DataView(target.buffer, target.byteOffset, target.byteLength);
  view.setUint32(offset, value.high, false);
  view.setUint32(offset + 4, value.low, false);
}

function step(value: Counter): void {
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

export class SecureChannel {
  private sent: Counter = new Counter();
  private received: Counter = new Counter();
  private sendKey: Uint8Array;
  private receiveKey: Uint8Array;
  private readonly sessionId: Uint8Array;
  private closed: boolean = false;

  constructor(sendKey: Uint8Array, receiveKey: Uint8Array, sessionId: Uint8Array) {
    if (sendKey.length !== 32 || receiveKey.length !== 32 || sessionId.length !== 32) {
      throw new Error('Secure channel needs three 32-byte values.');
    }
    this.sendKey = sendKey.slice();
    this.receiveKey = receiveKey.slice();
    this.sessionId = sessionId.slice();
  }

  sealText(value: string): string {
    return base64Of(this.seal(bytesOf(value), TEXT));
  }

  openText(value: string): string {
    return textFrom(this.open(base64Bytes(value), TEXT));
  }

  seal(payload: Uint8Array, kind: number): Uint8Array {
    this.assertOpen();
    const nonce = this.makeNonce(0, kind, this.sent);
    const header = this.makeHeader(0, kind, this.sent);
    const box = nacl.secretbox(merge([header, payload]), nonce, this.sendKey);
    step(this.sent);
    return merge([nonce, box]);
  }

  open(frame: Uint8Array, kind: number): Uint8Array {
    this.assertOpen();
    const nonce = this.makeNonce(1, kind, this.received);
    if (frame.length < 82 || !identical(nonce, frame.slice(0, 24))) {
      throw new Error('Secure frame did not match its direction, kind or counter.');
    }
    const clear = nacl.secretbox.open(frame.slice(24), nonce, this.receiveKey);
    if (!clear || !identical(clear.slice(0, 42), this.makeHeader(1, kind, this.received))) {
      throw new Error('Secure frame authentication failed.');
    }
    step(this.received);
    return clear.slice(42);
  }

  close(): void {
    this.closed = true;
    wipe(this.sendKey);
    wipe(this.receiveKey);
  }

  private makeNonce(direction: number, kind: number, counter: Counter): Uint8Array {
    const nonce = new Uint8Array(24);
    nonce.set(this.sessionId.slice(0, 12));
    nonce[12] = 2;
    nonce[13] = direction;
    nonce[14] = kind;
    nonce[15] = 0;
    write(nonce, 16, counter);
    return nonce;
  }

  private makeHeader(direction: number, kind: number, counter: Counter): Uint8Array {
    const header = new Uint8Array(HEADER);
    header.set(this.sessionId);
    header[32] = direction;
    header[33] = kind;
    write(header, 34, counter);
    return header;
  }

  private assertOpen(): void {
    if (this.closed) {
      throw new Error('Secure channel is closed.');
    }
  }
}

function textFrom(bytes: Uint8Array): string {
  return textOf(bytes);
}
