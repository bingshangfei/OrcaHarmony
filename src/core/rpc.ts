export interface RpcError {
  code: string;
  message: string;
}

export interface RpcReply {
  id?: string;
  ok?: boolean;
  result?: unknown;
  error?: RpcError;
  streaming?: boolean;
  _keepalive?: boolean;
}

export interface PendingRequest {
  method: string;
  expiresAt: number;
  stream: boolean;
  resolve: (value: unknown) => void;
  reject: (error: RpcFailure) => void;
}

export class RpcFailure extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export class ReplyRouter {
  private nextId = 1;
  private readonly open = new Map<string, PendingRequest>();

  request(method: string, now: number, timeoutMs: number, stream: boolean = false):
    { id: string; expiresAt: number; stream: boolean } {
    const id = String(this.nextId++);
    if (!method) {
      throw new RpcFailure('invalid_request', 'An RPC method is required');
    }
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
      throw new RpcFailure('invalid_request', 'An RPC timeout must be positive');
    }
    this.open.set(id, { method, expiresAt: now + timeoutMs, stream, resolve: () => {}, reject: () => {} });
    return { id, expiresAt: now + timeoutMs, stream };
  }

  bind(id: string, resolve: (value: unknown) => void, reject: (error: RpcFailure) => void): void {
    const pending = this.open.get(id);
    if (!pending) {
      throw new RpcFailure('unknown_request', 'This RPC request is no longer pending');
    }
    pending.resolve = resolve;
    pending.reject = reject;
  }

  accept(reply: RpcReply, now: number): void {
    if (reply._keepalive === true) {
      return;
    }
    if (typeof reply.id !== 'string' || reply.id.length === 0) {
      throw new RpcFailure('protocol', 'RPC reply has no request identifier');
    }
    const pending = this.open.get(reply.id);
    if (!pending) {
      throw new RpcFailure('protocol', 'RPC reply does not belong to a waiting request');
    }
    if (now > pending.expiresAt) {
      this.open.delete(reply.id);
      pending.reject(new RpcFailure('timeout', 'RPC request timed out'));
      return;
    }
    if (reply.streaming === true) {
      if (!pending.stream) {
        throw new RpcFailure('protocol', 'A single request received a stream update');
      }
      pending.resolve(reply.result);
      return;
    }
    this.open.delete(reply.id);
    if (reply.ok !== true) {
      pending.reject(new RpcFailure(reply.error?.code ?? 'remote', reply.error?.message ?? 'Desktop RPC failed'));
      return;
    }
    pending.resolve(reply.result);
  }

  expire(now: number): string[] {
    const expired: string[] = [];
    for (const [id, pending] of this.open) {
      if (now >= pending.expiresAt) {
        this.open.delete(id);
        pending.reject(new RpcFailure('timeout', 'RPC request timed out'));
        expired.push(id);
      }
    }
    return expired;
  }

  abandonAll(message: string): void {
    for (const pending of this.open.values()) {
      pending.reject(new RpcFailure('disconnected', message));
    }
    this.open.clear();
  }

  pendingCount(): number {
    return this.open.size;
  }
}

export function requestEnvelope(id: string, token: string, method: string, params?: unknown): string {
  if (!id || !token || !method) {
    throw new RpcFailure('invalid_request', 'Request identifier, token and method are required');
  }
  return JSON.stringify({ id, deviceToken: token, method, params });
}

export function isModeUnavailable(reply: RpcReply): boolean {
  return reply.ok !== true && ['method_not_found', 'unknown_method', 'unsupported'].includes(reply.error?.code ?? '');
}
