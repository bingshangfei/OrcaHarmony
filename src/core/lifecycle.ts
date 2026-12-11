export type LinkPhase = 'idle' | 'opening' | 'handshaking' | 'authenticating' | 'live' | 'closing' | 'failed';
export type LinkError =
  'socket_open' | 'hello_rejected' | 'key_mismatch' | 'transport_protocol' | 'auth_rejected' |
  'session_rejected' | 'timeout' | 'network_lost' | 'cancelled';

export interface LinkState {
  phase: LinkPhase;
  attempt: number;
  reason?: LinkError;
}

const LEGAL: Record<LinkPhase, LinkPhase[]> = {
  idle: ['idle', 'opening', 'failed'],
  opening: ['handshaking', 'failed', 'closing', 'idle'],
  handshaking: ['authenticating', 'failed', 'closing', 'idle'],
  authenticating: ['live', 'failed', 'closing', 'idle'],
  live: ['live', 'closing', 'failed', 'idle'],
  closing: ['idle', 'failed'],
  failed: ['failed', 'opening', 'idle']
};

export function transitionLink(current: LinkState, next: LinkState): LinkState {
  if (!LEGAL[current.phase].includes(next.phase)) {
    throw new Error('Illegal connection transition: ' + current.phase + ' -> ' + next.phase);
  }
  if (next.attempt < current.attempt) {
    throw new Error('A connection attempt cannot move backwards');
  }
  if (next.phase !== 'failed' && next.reason !== undefined) {
    throw new Error('Only a failed link may have a failure reason');
  }
  return next;
}

export interface RetryPolicy {
  baseMs: number;
  ceilingMs: number;
  maxAttempts: number;
}

export function retryDelay(attempt: number, policy: RetryPolicy): number {
  if (attempt <= 0) {
    return 0;
  }
  return Math.min(policy.ceilingMs, policy.baseMs * Math.pow(2, Math.min(attempt - 1, 10)));
}

export function canRetry(attempt: number, policy: RetryPolicy): boolean {
  return attempt < policy.maxAttempts;
}

export function shouldRemainLive(isSocketOpen: boolean, isAuthenticated: boolean): boolean {
  return isSocketOpen && isAuthenticated;
}
