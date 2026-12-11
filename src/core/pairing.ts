export const MAX_PAIRING_CHARS = 131072;
export const MAX_INPUT_CHARS = MAX_PAIRING_CHARS + 1024;

export interface RelayInvitation {
  directorUrl: string;
  cellUrl: string;
  epoch: number;
  host: string;
  invite: string;
  expiresAt: number;
}

export interface PairingOffer {
  endpoint: string;
  token: string;
  desktopKey: string;
  pairedDeviceId?: string;
  scope?: 'mobile' | 'runtime';
  relay?: RelayInvitation;
}

export type PairingFailure =
  'input_too_long' | 'bad_uri' | 'bad_code' | 'bad_json' | 'unsupported_version' |
  'missing_field' | 'invalid_endpoint' | 'invalid_key' | 'invalid_scope' | 'invalid_relay' | 'expired_relay';

export type PairingReading =
  { state: 'ready'; offer: PairingOffer } |
  { state: 'rejected'; reason: PairingFailure };

const BASE64URL = /^[A-Za-z0-9_-]+={0,2}$/;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

function text(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function codeFromInput(raw: string): string | null {
  const value = raw.trim();
  if (value.length === 0 || value.length > MAX_INPUT_CHARS) {
    return null;
  }
  if (!value.toLowerCase().startsWith('orca://pair')) {
    return BASE64URL.test(value) && value.length <= MAX_PAIRING_CHARS ? value : null;
  }
  const prefix = /^orca:\/\/pair\/?(?:\?([^#]*))?(?:#(.*))?$/i.exec(value);
  if (!prefix) {
    return null;
  }
  let code = prefix[2] ?? '';
  for (const item of (prefix[1] ?? '').split('&')) {
    const eq = item.indexOf('=');
    if (eq < 1) {
      continue;
    }
    let name = '';
    let body = '';
    try {
      name = decodeURIComponent(item.slice(0, eq));
      body = decodeURIComponent(item.slice(eq + 1).replace(/\+/g, ' '));
    } catch {
      return null;
    }
    if (name === 'code') {
      code = body;
      break;
    }
  }
  return BASE64URL.test(code) && code.length <= MAX_PAIRING_CHARS ? code : null;
}

function bytesFromCode(code: string): Uint8Array | null {
  let standard = code.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
  if (standard.length % 4 === 1) {
    return null;
  }
  standard = standard.padEnd(Math.ceil(standard.length / 4) * 4, '=');
  try {
    const binary = atob(standard);
    const result = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index++) {
      result[index] = binary.charCodeAt(index);
    }
    return result;
  } catch {
    return null;
  }
}

function decodedText(bytes: Uint8Array): string | null {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

function socketEndpoint(value: unknown): value is string {
  if (!text(value) || value.length > 16384) {
    return false;
  }
  try {
    const parsed = new URL(value);
    return (parsed.protocol === 'ws:' || parsed.protocol === 'wss:') && parsed.hostname.length > 0 &&
      parsed.username === '' && parsed.password === '' && parsed.hash === '';
  } catch {
    return false;
  }
}

function isHttpsOrigin(value: unknown): value is string {
  if (!text(value) || value.length > 2048) {
    return false;
  }
  try {
    return new URL(value).origin === value && value.startsWith('https://');
  } catch {
    return false;
  }
}

function relayFrom(value: unknown, now: number): RelayInvitation | 'invalid' | 'expired' | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (!value || typeof value !== 'object') {
    return 'invalid';
  }
  const relay = value as Record<string, unknown>;
  if (relay.v !== 1 || relay.e2eeFraming !== 2 || !isHttpsOrigin(relay.directorUrl) ||
    !isHttpsOrigin(relay.cellUrl) || !Number.isSafeInteger(relay.assignmentEpoch) ||
    typeof relay.assignmentEpoch !== 'number' || relay.assignmentEpoch < 0 ||
    typeof relay.relayHostId !== 'string' || !/^[A-Za-z0-9_-]{16}$/.test(relay.relayHostId) ||
    typeof relay.inviteToken !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(relay.inviteToken) ||
    !Number.isSafeInteger(relay.inviteExpiresAt) || typeof relay.inviteExpiresAt !== 'number' ||
    relay.inviteExpiresAt <= 0) {
    return 'invalid';
  }
  if (relay.inviteExpiresAt <= now) {
    return 'expired';
  }
  return {
    directorUrl: relay.directorUrl as string,
    cellUrl: relay.cellUrl as string,
    epoch: relay.assignmentEpoch as number,
    host: relay.relayHostId,
    invite: relay.inviteToken,
    expiresAt: relay.inviteExpiresAt
  };
}

function parseDecoded(value: unknown, now: number): PairingReading {
  if (!value || typeof value !== 'object') {
    return { state: 'rejected', reason: 'bad_json' };
  }
  const raw = value as Record<string, unknown>;
  if (raw.v !== 2) {
    return { state: 'rejected', reason: 'unsupported_version' };
  }
  if (!text(raw.endpoint) || !text(raw.deviceToken) || !text(raw.publicKeyB64)) {
    return { state: 'rejected', reason: 'missing_field' };
  }
  if (raw.endpoint.length > 16384 || raw.deviceToken.length > 65536 || raw.publicKeyB64.length > 4096) {
    return { state: 'rejected', reason: 'missing_field' };
  }
  if (!socketEndpoint(raw.endpoint)) {
    return { state: 'rejected', reason: 'invalid_endpoint' };
  }
  if (!BASE64.test(raw.publicKeyB64)) {
    return { state: 'rejected', reason: 'invalid_key' };
  }
  let keyBytes: Uint8Array;
  try {
    const binary = atob(raw.publicKeyB64);
    keyBytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index++) {
      keyBytes[index] = binary.charCodeAt(index);
    }
  } catch {
    return { state: 'rejected', reason: 'invalid_key' };
  }
  if (keyBytes.length !== 32) {
    return { state: 'rejected', reason: 'invalid_key' };
  }
  const scope = raw.scope;
  if (scope !== undefined && scope !== 'mobile' && scope !== 'runtime') {
    return { state: 'rejected', reason: 'invalid_scope' };
  }
  const relay = relayFrom(raw.relay, now);
  if (relay === 'invalid') {
    return { state: 'rejected', reason: 'invalid_relay' };
  }
  if (relay === 'expired') {
    return { state: 'rejected', reason: 'expired_relay' };
  }
  if (scope === 'runtime' && relay !== undefined) {
    return { state: 'rejected', reason: 'invalid_relay' };
  }
  return {
    state: 'ready',
    offer: {
      endpoint: raw.endpoint,
      token: raw.deviceToken,
      desktopKey: raw.publicKeyB64,
      pairedDeviceId: text(raw.pairedDeviceId) ? raw.pairedDeviceId : undefined,
      scope,
      relay
    }
  };
}

export function inspectPairingInput(input: string, now: number = Date.now()): PairingReading {
  if (input.length > MAX_INPUT_CHARS) {
    return { state: 'rejected', reason: 'input_too_long' };
  }
  const code = codeFromInput(input);
  if (code === null) {
    return { state: 'rejected', reason: input.trim().toLowerCase().startsWith('orca://pair') ? 'bad_uri' : 'bad_code' };
  }
  const bytes = bytesFromCode(code);
  if (bytes === null) {
    return { state: 'rejected', reason: 'bad_code' };
  }
  const json = decodedText(bytes);
  if (json === null) {
    return { state: 'rejected', reason: 'bad_json' };
  }
  try {
    return parseDecoded(JSON.parse(json) as unknown, now);
  } catch {
    return { state: 'rejected', reason: 'bad_json' };
  }
}

export function endpointOrigin(endpoint: string): string {
  try {
    return new URL(endpoint).origin;
  } catch {
    return '';
  }
}

export function pairingFailureLabel(reason: PairingFailure): string {
  switch (reason) {
    case 'input_too_long': return 'This pairing text is too large. Copy the short code from the desktop.';
    case 'bad_uri': return 'That is not a readable Orca pairing link.';
    case 'bad_code': return 'The pairing code is incomplete or uses unsupported characters.';
    case 'bad_json': return 'The pairing code does not contain a readable JSON offer.';
    case 'unsupported_version': return 'This desktop uses an unsupported pairing version.';
    case 'missing_field': return 'The pairing offer is missing a network address or device credential.';
    case 'invalid_endpoint': return 'The desktop address is not a valid local WebSocket endpoint.';
    case 'invalid_key': return 'The desktop identity key is not a 32-byte public key.';
    case 'invalid_scope': return 'The pairing offer has an unknown device scope.';
    case 'invalid_relay': return 'The relay invitation is malformed. Direct LAN pairing is still available.';
    case 'expired_relay': return 'The relay invitation has expired. Generate a fresh desktop pairing code.';
  }
}
