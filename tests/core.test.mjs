import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { inspectPairingInput, pairingFailureLabel } from '../src/core/pairing.ts';
import { canRetry, retryDelay, shouldRemainLive, transitionLink } from '../src/core/lifecycle.ts';
import { ReplyRouter, RpcFailure, isModeUnavailable, requestEnvelope } from '../src/core/rpc.ts';
import {
  INITIAL_SNAPSHOT, canSubmitPairing, catalogueCopy, connectionCopy, reduce, visibleWorkspaces
} from '../src/core/presentation.ts';

function encodeOffer(value) {
  return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
}

function offer(extra = {}) {
  return {
    v: 2,
    endpoint: 'ws://192.168.1.20:7788/runtime',
    deviceToken: 'temporary-device-token',
    publicKeyB64: Buffer.alloc(32, 7).toString('base64'),
    scope: 'mobile',
    ...extra
  };
}

function relay(extra = {}) {
  return {
    v: 1,
    directorUrl: 'https://director.example',
    cellUrl: 'https://cell.example',
    assignmentEpoch: 3,
    relayHostId: 'abcdefghijklmnop',
    inviteToken: 'a'.repeat(43),
    inviteExpiresAt: 2000,
    e2eeFraming: 2,
    ...extra
  };
}

describe('pairing input', () => {
  it('accepts query, fragment and bare Base64URL forms', () => {
    const code = encodeOffer(offer());
    for (const input of [`orca://pair?code=${code}`, `orca://pair/#${code}`, code]) {
      const reading = inspectPairingInput(input, 1000);
      assert.equal(reading.state, 'ready');
      assert.equal(reading.offer.endpoint, offer().endpoint);
      assert.equal(reading.offer.desktopKey, offer().publicKeyB64);
    }
  });

  it('reports malformed link, non-JSON payload and unsupported version separately', () => {
    assert.equal(inspectPairingInput('orca://pair?code=', 1000).reason, 'bad_uri');
    assert.equal(inspectPairingInput(Buffer.from('not json').toString('base64url'), 1000).reason, 'bad_json');
    assert.equal(inspectPairingInput(encodeOffer({ ...offer(), v: 1 }), 1000).reason, 'unsupported_version');
  });

  it('rejects endpoint credentials, wrong key lengths and unknown scopes', () => {
    assert.equal(inspectPairingInput(encodeOffer(offer({ endpoint: 'wss://user:secret@host/path' })), 1000).reason, 'invalid_endpoint');
    assert.equal(inspectPairingInput(encodeOffer(offer({ publicKeyB64: Buffer.alloc(31).toString('base64') })), 1000).reason, 'invalid_key');
    assert.equal(inspectPairingInput(encodeOffer(offer({ scope: 'desktop' })), 1000).reason, 'invalid_scope');
  });

  it('recognizes an expired relay invite without treating it as a direct LAN failure', () => {
    const expired = inspectPairingInput(encodeOffer(offer({ relay: relay({ inviteExpiresAt: 999 }) })), 1000);
    assert.equal(expired.reason, 'expired_relay');
    assert.match(pairingFailureLabel(expired.reason), /fresh desktop pairing code/);
    const future = inspectPairingInput(encodeOffer(offer({ relay: relay() })), 1000);
    assert.equal(future.state, 'ready');
    assert.equal(future.offer.relay.host, 'abcdefghijklmnop');
  });

  it('rejects relay on runtime scope and oversized input', () => {
    assert.equal(inspectPairingInput(encodeOffer(offer({ scope: 'runtime', relay: relay() })), 1000).reason, 'invalid_relay');
    assert.equal(inspectPairingInput('A'.repeat(132100), 1000).reason, 'input_too_long');
  });
});

describe('connection lifecycle', () => {
  it('does not allow a socket to pretend to be a live session', () => {
    assert.equal(shouldRemainLive(true, false), false);
    assert.equal(shouldRemainLive(true, true), true);
    assert.throws(() => transitionLink({ phase: 'opening', attempt: 1 }, { phase: 'live', attempt: 1 }), /Illegal/);
    let state = { phase: 'opening', attempt: 1 };
    state = transitionLink(state, { phase: 'handshaking', attempt: 1 });
    state = transitionLink(state, { phase: 'authenticating', attempt: 1 });
    state = transitionLink(state, { phase: 'live', attempt: 1 });
    assert.equal(state.phase, 'live');
  });

  it('caps deterministic backoff and max attempts', () => {
    const policy = { baseMs: 500, ceilingMs: 60000, maxAttempts: 5 };
    assert.equal(retryDelay(0, policy), 0);
    assert.equal(retryDelay(1, policy), 500);
    assert.equal(retryDelay(4, policy), 4000);
    assert.equal(retryDelay(20, policy), 60000);
    assert.equal(canRetry(4, policy), true);
    assert.equal(canRetry(5, policy), false);
  });

  it('rejects failure reasons on a non-failed state', () => {
    assert.throws(() => transitionLink({ phase: 'opening', attempt: 1 }, { phase: 'handshaking', attempt: 1, reason: 'timeout' }));
  });
});

describe('RPC correlation', () => {
  it('resolves only a matching successful reply', () => {
    const router = new ReplyRouter();
    const request = router.request('status.get', 100, 1000);
    let result;
    router.bind(request.id, value => { result = value; }, error => { throw error; });
    router.accept({ id: request.id, ok: true, result: { runtimeId: 'desk' } }, 200);
    assert.deepEqual(result, { runtimeId: 'desk' });
    assert.equal(router.pendingCount(), 0);
  });

  it('rejects unknown reply ids and non-stream responses to streams', () => {
    const router = new ReplyRouter();
    assert.throws(() => router.accept({ id: '999', ok: true }, 1), RpcFailure);
    const request = router.request('session.tabs.subscribe', 1, 100, false);
    router.bind(request.id, () => {}, () => {});
    assert.throws(() => router.accept({ id: request.id, ok: true, streaming: true }, 2), /single request/);
  });

  it('expires waiting requests and preserves keepalive', () => {
    const router = new ReplyRouter();
    const request = router.request('repo.list', 10, 5);
    let failure;
    router.bind(request.id, () => {}, error => { failure = error; });
    router.accept({ _keepalive: true }, 50);
    assert.equal(router.pendingCount(), 1);
    assert.deepEqual(router.expire(15), [request.id]);
    assert.equal(failure.code, 'timeout');
  });

  it('builds a request with no synthetic capability and recognizes unsupported methods', () => {
    const envelope = JSON.parse(requestEnvelope('7', 'token', 'status.get', { probe: true }));
    assert.deepEqual(envelope, { id: '7', deviceToken: 'token', method: 'status.get', params: { probe: true } });
    assert.equal(isModeUnavailable({ ok: false, error: { code: 'method_not_found', message: 'no' } }), true);
    assert.equal(isModeUnavailable({ ok: false, error: { code: 'unauthorized', message: 'no' } }), false);
  });
});

describe('presentation model', () => {
  it('keeps empty/error states honest and restricts unknown selection', () => {
    let state = reduce(INITIAL_SNAPSHOT, { type: 'connection', value: 'online' });
    state = reduce(state, { type: 'catalogue', value: 'empty', workspaces: [] });
    assert.equal(state.catalogue, 'empty');
    assert.match(catalogueCopy(state.catalogue).detail, /nothing is fabricated/i);
    const selection = reduce(state, { type: 'select', id: 'missing' });
    assert.equal(selection.destination, 'home');
    assert.equal(connectionCopy('online').label, 'Desktop linked');
  });

  it('selects a workspace and limits the short shelf', () => {
    const workspaces = [
      { id: 'one', title: 'API handoff', repository: 'website', branch: 'next', status: 'active' },
      { id: 'two', title: 'Release checks', repository: 'mobile', branch: 'beta', status: 'unread' },
      { id: 'three', title: 'Resting lane', repository: 'docs', branch: 'main', status: 'resting' }
    ];
    let state = reduce(INITIAL_SNAPSHOT, { type: 'catalogue', value: 'ready', workspaces });
    assert.equal(state.selectedWorkspaceId, 'one');
    assert.deepEqual(visibleWorkspaces(state).map(item => item.id), ['one', 'two']);
    state = reduce(state, { type: 'toggle-all' });
    assert.equal(visibleWorkspaces(state).length, 3);
    state = reduce(state, { type: 'select', id: 'two' });
    assert.equal(state.destination, 'workspace');
    assert.equal(state.selectedWorkspaceId, 'two');
  });

  it('disables repeated pairing submits only while busy', () => {
    assert.equal(canSubmitPairing('code', false), true);
    assert.equal(canSubmitPairing('code', true), false);
    assert.equal(canSubmitPairing('   ', false), false);
  });
});
