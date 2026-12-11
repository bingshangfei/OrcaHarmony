import { webSocket } from '@kit.NetworkKit';
import { base64Of } from './bytes';
import { SecureChannel } from './frames';
import { completeHandshake, HelloRecord, readReady, SessionMaterial, startHandshake } from './handshake';
import { PairingOffer } from './pairing';
import { mapWorkbench, RepoList, WorkbenchItem, WorktreeList } from './types';

export class LinkNotice {
  kind: string;
  message: string;
  items: WorkbenchItem[] = [];

  constructor(kind: string, message: string = '', items: WorkbenchItem[] = []) {
    this.kind = kind;
    this.message = message;
    this.items = items;
  }
}

class PendingReply {
  resolve: (value: Object | undefined) => void;
  reject: (error: Error) => void;
  timer: number;

  constructor(resolve: (value: Object | undefined) => void, reject: (error: Error) => void, timer: number) {
    this.resolve = resolve;
    this.reject = reject;
    this.timer = timer;
  }
}

interface ReplyError { code?: string; message?: string }
interface Reply {
  id?: string;
  ok?: boolean;
  result?: Object;
  error?: ReplyError;
  streaming?: boolean;
  _keepalive?: boolean;
}
interface Request { id: string; deviceToken: string; method: string; params?: Object }
interface ProbeParams { probe: boolean }
interface RuntimeStatus { runtimeId: string; machineName?: string; capabilities?: string[] }
interface AuthReply { type?: string; v?: number; transcriptHashB64?: string; deviceToken?: string }

export class DirectConnector {
  private socket?: webSocket.WebSocket = undefined;
  private channel?: SecureChannel = undefined;
  private hello?: HelloRecord = undefined;
  private shared?: Uint8Array = undefined;
  private phase: string = 'idle';
  private offer?: PairingOffer = undefined;
  private listener: (event: LinkNotice) => void = () => {};
  private readonly pending: Map<string, PendingReply> = new Map<string, PendingReply>();
  private timers: number[] = [];
  private serial: number = 0;
  private readyResolve: (status: RuntimeStatus) => void = () => {};
  private readyReject: (error: Error) => void = () => {};
  private ready: Promise<RuntimeStatus> = Promise.reject(new Error('No direct link started.'));

  async connect(offer: PairingOffer, notify: (event: LinkNotice) => void): Promise<RuntimeStatus> {
    this.close();
    this.offer = offer;
    this.listener = notify;
    this.notify('opening', 'Opening the direct LAN lane.');
    this.ready = new Promise<RuntimeStatus>((resolve, reject) => {
      this.readyResolve = resolve;
      this.readyReject = reject;
    });
    const socket = webSocket.createWebSocket();
    this.socket = socket;
    const bound = this.bind(socket);
    try {
      const accepted = await socket.connect(offer.endpoint, { proxy: 'no-proxy' });
      if (!accepted) {
        throw new Error('The LAN WebSocket could not be created.');
      }
    } catch (error) {
      this.fail((error as Error).message);
    }
    const status = await this.ready;
    if (this.phase !== 'live') {
      throw new Error('The link did not complete authenticated readiness.');
    }
    return status;
  }

  async loadWorkbench(): Promise<WorkbenchItem[]> {
    const repos = await this.call('repo.list') as RepoList;
    const trees = await this.call('worktree.list') as WorktreeList;
    return mapWorkbench(repos.repos, trees.worktrees);
  }

  call(method: string, params?: Object, timeout: number = 20000): Promise<Object | undefined> {
    if (this.phase !== 'live' || !this.channel || !this.offer) {
      return Promise.reject(new Error('The encrypted desktop link is not ready.'));
    }
    const id = (++this.serial).toString();
    return new Promise<Object | undefined>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('The desktop did not reply in time. Delivery may be unknown.'));
      }, timeout);
      this.pending.set(id, new PendingReply(resolve, reject, timer));
      const request: Request = { id, deviceToken: this.offer!.deviceToken, method, params };
      this.socket!.send(this.channel!.sealText(JSON.stringify(request))).then((sent: boolean) => {
        if (!sent) {
          clearTimeout(timer);
          this.pending.delete(id);
          reject(new Error('The secure request could not be sent.'));
        }
      }).catch(() => {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(new Error('The secure request could not be sent.'));
      });
    });
  }

  close(): void {
    if (this.phase === 'closed') {
      return;
    }
    this.phase = 'closed';
    this.clearTimers();
    this.channel?.close();
    this.channel = undefined;
    this.shared?.fill(0);
    this.shared = undefined;
    const socket = this.socket;
    this.socket = undefined;
    socket?.close().catch(() => false);
    this.pending.forEach(value => {
      clearTimeout(value.timer);
      value.reject(new Error('Connection closed.'));
    });
    this.pending.clear();
    this.notify('closed', '');
  }

  private bind(socket: webSocket.WebSocket): void {
    socket.on('open', error => {
      if (error?.code) {
        this.fail('The LAN WebSocket could not open.');
        return;
      }
      try {
        if (!this.offer) {
          throw new Error('The pairing offer disappeared.');
        }
        const start = startHandshake(this.offer.desktopKey);
        this.hello = start.hello;
        this.shared = start.shared;
        this.phase = 'ready';
        this.notify('handshaking', 'Verifying the desktop identity.');
        this.later(20000, () => this.fail('The encrypted handshake timed out.'));
        socket.send(JSON.stringify(start.hello)).catch(() => this.fail('The secure hello could not be sent.'));
      } catch (failure) {
        this.fail((failure as Error).message);
      }
    });
    socket.on('message', (error, data) => {
      if (error?.code) {
        this.fail('The desktop closed while data was arriving.');
        return;
      }
      try {
        this.receive(data);
      } catch (failure) {
        this.fail((failure as Error).message);
      }
    });
    socket.on('error', () => this.fail('The desktop rejected the LAN WebSocket.'));
    socket.on('close', result => {
      if (this.phase !== 'failed' && this.phase !== 'closed') {
        this.fail(result.code === 4001 ? 'The desktop rejected this pairing credential.' :
          'The desktop closed the link. Generate a fresh pairing code.');
      }
    });
  }

  private receive(data: string | ArrayBuffer): void {
    if (this.phase === 'ready' && typeof data === 'string') {
      const reply = readReady(this.hello!, data, this.offer!.desktopKey);
      const session = completeHandshake(this.shared!, this.hello!, reply);
      this.channel = new SecureChannel(session.sendKey, session.receiveKey, session.sessionId);
      this.phase = 'authenticating';
      this.notify('authenticating', 'Authenticating inside the encrypted session.');
      const auth: AuthReply = {
        type: 'e2ee_auth', v: 2, transcriptHashB64: base64Of(session.transcriptHash),
        deviceToken: this.offer!.deviceToken
      };
      session.transcriptHash.fill(0);
      this.socket!.send(this.channel.sealText(JSON.stringify(auth))).catch(() => this.fail('Authentication send failed.'));
      return;
    }
    if (this.phase === 'authenticating' && typeof data === 'string') {
      const result = JSON.parse(this.channel!.openText(data)) as AuthReply;
      if (result.type === 'e2ee_error') {
        this.fail('The desktop did not accept this pairing credential.');
        return;
      }
      if (result.type !== 'e2ee_authenticated') {
        this.fail('The desktop did not confirm the encrypted identity.');
        return;
      }
      this.phase = 'live';
      this.clearTimers();
      const probe: ProbeParams = { probe: true };
      this.call('status.get', probe, 8000).then(result => {
        const status = result as RuntimeStatus;
        if (!status || !status.runtimeId) {
          throw new Error('The desktop returned an incomplete status.');
        }
        this.notify('live', status.machineName ?? 'Desktop linked');
        this.loadWorkbench().then(items => {
          this.notify('catalogue', '', items);
          this.readyResolve(status);
        }).catch((failure: Error) => {
          this.notify('failure', failure.message);
          this.readyResolve(status);
        });
      }).catch(this.readyReject);
      return;
    }
    if (this.phase === 'live' && typeof data === 'string') {
      const reply = JSON.parse(this.channel!.openText(data)) as Reply;
      if (reply._keepalive) {
        return;
      }
      if (!reply.id) {
        throw new Error('The RPC reply has no identifier.');
      }
      const waiting = this.pending.get(reply.id);
      if (!waiting) {
        throw new Error('The RPC reply is not correlated with a request.');
      }
      clearTimeout(waiting.timer);
      this.pending.delete(reply.id);
      if (reply.ok !== true) {
        waiting.reject(new Error(reply.error?.message ?? 'The desktop request failed.'));
      } else {
        waiting.resolve(reply.result);
      }
      return;
    }
    throw new Error('Unexpected unencrypted desktop frame.');
  }

  private fail(message: string): void {
    if (this.phase === 'failed' || this.phase === 'closed') {
      return;
    }
    this.phase = 'failed';
    this.clearTimers();
    this.channel?.close();
    this.channel = undefined;
    this.shared?.fill(0);
    this.shared = undefined;
    this.socket?.close().catch(() => false);
    this.socket = undefined;
    this.pending.forEach(value => {
      clearTimeout(value.timer);
      value.reject(new Error(message));
    });
    this.pending.clear();
    this.notify('failure', message);
    this.readyReject(new Error(message));
  }

  private notify(kind: string, message: string, items: WorkbenchItem[] = []): void {
    try {
      this.listener(new LinkNotice(kind, message, items));
    } catch {
      // A view callback cannot invalidate the protocol connection.
    }
  }

  private later(timeout: number, action: () => void): void {
    this.timers.push(setTimeout(action, timeout));
  }

  private clearTimers(): void {
    this.timers.forEach(value => clearTimeout(value));
    this.timers = [];
  }
}
