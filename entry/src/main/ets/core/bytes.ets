import { util } from '@kit.ArkTS';

const encoder = util.TextEncoder.create('utf-8');
const decoder = util.TextDecoder.create('utf-8', { fatal: true });
const codec = new util.Base64Helper();

export function bytesOf(text: string): Uint8Array {
  return text.length === 0 ? new Uint8Array(0) : encoder.encodeInto(text);
}

export function textOf(bytes: Uint8Array): string {
  return decoder.decodeToString(bytes);
}

export function base64Of(bytes: Uint8Array): string {
  return codec.encodeToStringSync(bytes);
}

export function base64Bytes(value: string): Uint8Array {
  return codec.decodeSync(value);
}

export function base64Key(value: string): Uint8Array {
  const result = base64Bytes(value);
  if (result.length !== 32) {
    throw new Error('A 32-byte key is required');
  }
  return result;
}

export function merge(parts: Uint8Array[]): Uint8Array {
  let total = 0;
  parts.forEach(part => total += part.length);
  const result = new Uint8Array(total);
  let at = 0;
  parts.forEach(part => {
    result.set(part, at);
    at += part.length;
  });
  return result;
}

export function identical(left: Uint8Array, right: Uint8Array): boolean {
  if (left.length !== right.length) {
    return false;
  }
  let difference = 0;
  for (let index = 0; index < left.length; index++) {
    difference |= left[index] ^ right[index];
  }
  return difference === 0;
}

export function wipe(value: Uint8Array): void {
  value.fill(0);
}
