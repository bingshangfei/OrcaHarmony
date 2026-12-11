const ROUND_CONSTANTS = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

function rotateRight(value: number, bits: number): number {
  return (value >>> bits) | (value << (32 - bits));
}

function add(...varargs: number[]): number {
  let result = 0;
  for (const value of varargs) {
    result = (result + value) | 0;
  }
  return result;
}

export function sha256(message: Uint8Array): Uint8Array {
  const viewLength = Math.ceil((message.length + 9) / 64) * 64;
  const padded = new Uint8Array(viewLength);
  padded.set(message);
  padded[message.length] = 0x80;
  const bitLength = message.length * 8;
  const view = new DataView(padded.buffer);
  view.setUint32(viewLength - 8, Math.floor(bitLength / 0x100000000), false);
  view.setUint32(viewLength - 4, bitLength >>> 0, false);
  const state = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ]);
  const schedule = new Uint32Array(64);
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let index = 0; index < 16; index++) {
      schedule[index] = view.getUint32(offset + index * 4, false);
    }
    for (let index = 16; index < 64; index++) {
      const x = schedule[index - 15];
      const y = schedule[index - 2];
      schedule[index] = add(schedule[index - 16], rotateRight(x, 7) ^ rotateRight(x, 18) ^ (x >>> 3),
        schedule[index - 7], rotateRight(y, 17) ^ rotateRight(y, 19) ^ (y >>> 10));
    }
    let a = state[0], b = state[1], c = state[2], d = state[3];
    let e = state[4], f = state[5], g = state[6], h = state[7];
    for (let index = 0; index < 64; index++) {
      const t1 = add(h, rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25),
        (e & f) ^ (~e & g), ROUND_CONSTANTS[index], schedule[index]);
      const t2 = add(rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22), (a & b) ^ (a & c) ^ (b & c));
      h = g; g = f; f = e; e = add(d, t1); d = c; c = b; b = a; a = add(t1, t2);
    }
    state[0] = add(state[0], a); state[1] = add(state[1], b);
    state[2] = add(state[2], c); state[3] = add(state[3], d);
    state[4] = add(state[4], e); state[5] = add(state[5], f);
    state[6] = add(state[6], g); state[7] = add(state[7], h);
  }
  const digest = new Uint8Array(32);
  const output = new DataView(digest.buffer);
  for (let index = 0; index < 8; index++) {
    output.setUint32(index * 4, state[index], false);
  }
  return digest;
}

function join(parts: Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

function hmac(parts: Uint8Array[], key: Uint8Array): Uint8Array {
  const normal = key.length > 64 ? sha256(key) : key;
  const padded = new Uint8Array(64);
  padded.set(normal);
  const inner = new Uint8Array(64);
  const outer = new Uint8Array(64);
  for (let index = 0; index < 64; index++) {
    inner[index] = padded[index] ^ 0x36;
    outer[index] = padded[index] ^ 0x5c;
  }
  const innerDigest = sha256(join([inner, ...parts]));
  const result = sha256(join([outer, innerDigest]));
  inner.fill(0);
  outer.fill(0);
  innerDigest.fill(0);
  return result;
}

export function hkdfSha256(input: Uint8Array, salt: Uint8Array, info: Uint8Array, length: number): Uint8Array {
  if (!Number.isSafeInteger(length) || length <= 0 || length > 32 * 255) {
    throw new Error('HKDF output length is outside the SHA-256 limit');
  }
  const pseudoKey = hmac([input], salt);
  const blocks = Math.ceil(length / 32);
  const result = new Uint8Array(blocks * 32);
  let previous = new Uint8Array(0);
  for (let counter = 1; counter <= blocks; counter++) {
    previous = hmac([previous, info, Uint8Array.of(counter)], pseudoKey);
    result.set(previous, (counter - 1) * 32);
  }
  const output = result.slice(0, length);
  result.fill(0);
  previous.fill(0);
  pseudoKey.fill(0);
  return output;
}

export function hex(bytes: Uint8Array): string {
  return Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
}
