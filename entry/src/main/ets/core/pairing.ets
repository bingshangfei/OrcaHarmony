import { url } from '@kit.ArkTS';
import { base64Bytes, textOf } from './bytes';

const MAX_INPUT = 132100;
const MAX_CODE = 131072;

export class RelayInvite {
  directorUrl: string = '';
  cellUrl: string = '';
  epoch: number = 0;
  host: string = '';
  token: string = '';
  expiresAt: number = 0;
}

export class PairingOffer {
  endpoint: string = '';
  deviceToken: string = '';
  desktopKey: string = '';
  pairedDeviceId: string = '';
  scope: string = '';
  relay?: RelayInvite = undefined;
}

export class PairingRead {
  ok: boolean;
  offer?: PairingOffer;
  error: string;
  relayUnsupported: boolean;

  constructor(ok: boolean, offer?: PairingOffer, error: string = '', relayUnsupported: boolean = false) {
    this.ok = ok;
    this.offer = offer;
    this.error = error;
    this.relayUnsupported = relayUnsupported;
  }
}

interface RelayPayload {
  v?: number;
  e2eeFraming?: number;
  directorUrl?: string;
  cellUrl?: string;
  assignmentEpoch?: number;
  relayHostId?: string;
  inviteToken?: string;
  inviteExpiresAt?: number;
}

interface PairingPayload {
  v?: number;
  endpoint?: string;
  deviceToken?: string;
  publicKeyB64?: string;
  pairedDeviceId?: string;
  scope?: string;
  relay?: RelayPayload;
}

function codeOf(raw: string): string {
  const input = raw.trim();
  if (input.length === 0 || input.length > MAX_INPUT || input.length > MAX_CODE && !input.toLowerCase().startsWith('orca://pair')) {
    return '';
  }
  if (!input.toLowerCase().startsWith('orca://pair')) {
    return /^[A-Za-z0-9_-]+={0,2}$/.test(input) ? input : '';
  }
  const match = /^orca:\/\/pair\/?(?:\?([^#]*))?(?:#(.*))?$/i.exec(input);
  if (!match) {
    return '';
  }
  let code = match[2] ?? '';
  const query = match[1] ?? '';
  for (const part of query.split('&')) {
    const separator = part.indexOf('=');
    if (separator < 1) {
      continue;
    }
    try {
      if (decodeURIComponent(part.slice(0, separator)) === 'code') {
        code = decodeURIComponent(part.slice(separator + 1).replace(/\+/g, ' '));
        break;
      }
    } catch {
      return '';
    }
  }
  return /^[A-Za-z0-9_-]+={0,2}$/.test(code) && code.length <= MAX_CODE ? code : '';
}

function endpointValid(value: string): boolean {
  if (value.length === 0 || value.length > 16384) {
    return false;
  }
  try {
    const parsed = url.URL.parseURL(value);
    return (parsed.protocol === 'ws:' || parsed.protocol === 'wss:') && parsed.host.length > 0 &&
      !parsed.username && !parsed.password && !parsed.hash;
  } catch {
    return false;
  }
}

function httpsOrigin(value?: string): boolean {
  if (!value || value.length === 0 || value.length > 2048) {
    return false;
  }
  try {
    const parsed = url.URL.parseURL(value);
    return parsed.protocol === 'https:' && parsed.origin === value;
  } catch {
    return false;
  }
}

function relayOf(value?: RelayPayload): RelayInvite | undefined {
  if (!value) {
    return undefined;
  }
  if (value.v !== 1 || value.e2eeFraming !== 2 || !httpsOrigin(value.directorUrl) || !httpsOrigin(value.cellUrl) ||
    typeof value.assignmentEpoch !== 'number' || value.assignmentEpoch < 0 || !Number.isSafeInteger(value.assignmentEpoch) ||
    !value.relayHostId || !/^[A-Za-z0-9_-]{16}$/.test(value.relayHostId) ||
    !value.inviteToken || !/^[A-Za-z0-9_-]{43}$/.test(value.inviteToken) ||
    typeof value.inviteExpiresAt !== 'number' || value.inviteExpiresAt <= 0) {
    return undefined;
  }
  const invite = new RelayInvite();
  invite.directorUrl = value.directorUrl!;
  invite.cellUrl = value.cellUrl!;
  invite.epoch = value.assignmentEpoch;
  invite.host = value.relayHostId;
  invite.token = value.inviteToken;
  invite.expiresAt = value.inviteExpiresAt;
  return invite;
}

export function readPairing(raw: string, now: number = Date.now()): PairingRead {
  if (raw.length > MAX_INPUT) {
    return new PairingRead(false, undefined, 'This pairing text is too large.');
  }
  const code = codeOf(raw);
  if (!code) {
    return new PairingRead(false, undefined, 'Paste a complete Orca pairing link or code.');
  }
  const standard = code.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(code.length / 4) * 4, '=');
  let payload: PairingPayload;
  try {
    payload = JSON.parse(textOf(base64Bytes(standard))) as PairingPayload;
  } catch {
    return new PairingRead(false, undefined, 'This pairing payload is not valid Orca JSON.');
  }
  if (!payload || payload.v !== 2) {
    return new PairingRead(false, undefined, 'This desktop uses an unsupported pairing version.');
  }
  if (!payload.endpoint || !payload.deviceToken || !payload.publicKeyB64 || payload.deviceToken.length > 65536 ||
    payload.publicKeyB64.length > 4096) {
    return new PairingRead(false, undefined, 'The pairing offer is missing a required desktop field.');
  }
  if (!endpointValid(payload.endpoint)) {
    return new PairingRead(false, undefined, 'Use the direct LAN WebSocket address published by Orca.');
  }
  try {
    if (base64Bytes(payload.publicKeyB64).length !== 32) {
      return new PairingRead(false, undefined, 'The desktop identity key must be 32 bytes.');
    }
  } catch {
    return new PairingRead(false, undefined, 'The desktop identity key is invalid.');
  }
  if (payload.scope && payload.scope !== 'mobile' && payload.scope !== 'runtime') {
    return new PairingRead(false, undefined, 'The pairing scope is not supported.');
  }
  const invite = relayOf(payload.relay);
  if (payload.relay && !invite) {
    return new PairingRead(false, undefined, 'The relay invitation is malformed.');
  }
  if (invite && payload.scope === 'runtime') {
    return new PairingRead(false, undefined, 'A runtime scope cannot carry a relay invitation.');
  }
  if (invite && invite.expiresAt <= now) {
    return new PairingRead(false, undefined, 'The relay invitation expired. Generate a fresh code on the desktop.');
  }
  const offer = new PairingOffer();
  offer.endpoint = payload.endpoint;
  offer.deviceToken = payload.deviceToken;
  offer.desktopKey = payload.publicKeyB64;
  offer.pairedDeviceId = payload.pairedDeviceId ?? '';
  offer.scope = payload.scope ?? '';
  offer.relay = invite;
  return new PairingRead(true, offer, '', invite !== undefined);
}

export function displayEndpoint(endpoint: string): string {
  try {
    return url.URL.parseURL(endpoint).host;
  } catch {
    return 'Local desktop';
  }
}
