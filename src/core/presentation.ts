export type Destination = 'home' | 'pair' | 'workspaces' | 'workspace' | 'about';
export type ConnectionView = 'disconnected' | 'connecting' | 'online' | 'reconnecting' | 'error';
export type CatalogueView = 'idle' | 'loading' | 'ready' | 'empty' | 'error';

export interface WorkspaceCard {
  id: string;
  title: string;
  repository: string;
  branch: string;
  status: 'active' | 'resting' | 'unread';
}

export interface AppSnapshot {
  destination: Destination;
  connection: ConnectionView;
  catalogue: CatalogueView;
  workspaces: WorkspaceCard[];
  selectedWorkspaceId: string;
  error: string;
  showAll: boolean;
}

export type AppEvent =
  { type: 'navigate'; destination: Destination } |
  { type: 'connection'; value: ConnectionView; error?: string } |
  { type: 'catalogue'; value: CatalogueView; workspaces?: WorkspaceCard[]; error?: string } |
  { type: 'select'; id: string } |
  { type: 'toggle-all' };

export const INITIAL_SNAPSHOT: AppSnapshot = {
  destination: 'home',
  connection: 'disconnected',
  catalogue: 'idle',
  workspaces: [],
  selectedWorkspaceId: '',
  error: '',
  showAll: false
};

export function reduce(snapshot: AppSnapshot, event: AppEvent): AppSnapshot {
  switch (event.type) {
    case 'navigate':
      return { ...snapshot, destination: event.destination };
    case 'connection':
      return { ...snapshot, connection: event.value, error: event.error ?? '' };
    case 'catalogue':
      return {
        ...snapshot,
        catalogue: event.value,
        workspaces: event.workspaces ?? snapshot.workspaces,
        error: event.error ?? '',
        selectedWorkspaceId: (event.workspaces ?? snapshot.workspaces).some(item => item.id === snapshot.selectedWorkspaceId) ?
          snapshot.selectedWorkspaceId : ((event.workspaces ?? snapshot.workspaces)[0]?.id ?? '')
      };
    case 'select':
      return snapshot.workspaces.some(item => item.id === event.id) ?
        { ...snapshot, selectedWorkspaceId: event.id, destination: 'workspace' } : snapshot;
    case 'toggle-all':
      return { ...snapshot, showAll: !snapshot.showAll };
  }
}

export function visibleWorkspaces(snapshot: AppSnapshot): WorkspaceCard[] {
  if (snapshot.showAll) {
    return snapshot.workspaces;
  }
  return snapshot.workspaces.filter(item => item.status !== 'resting').slice(0, 4);
}

export function connectionCopy(state: ConnectionView): { label: string; detail: string } {
  switch (state) {
    case 'connecting': return { label: 'Opening a secure lane', detail: 'Verifying this desktop before any workspace request.' };
    case 'online': return { label: 'Desktop linked', detail: 'Traffic is flowing inside the encrypted session.' };
    case 'reconnecting': return { label: 'Trying the desktop again', detail: 'Existing display data stays visible; new writes are paused.' };
    case 'error': return { label: 'No live lane', detail: 'Check the desktop address, network, and pairing code.' };
    case 'disconnected': return { label: 'Not linked yet', detail: 'Create a fresh pairing code on the desktop when you are ready.' };
  }
}

export function catalogueCopy(state: CatalogueView): { title: string; detail: string } {
  switch (state) {
    case 'loading': return { title: 'Reading your workbench', detail: 'The encrypted desktop link is checking repositories and worktrees.' };
    case 'ready': return { title: 'Ready to pick up', detail: 'Choose a worktree that needs your attention.' };
    case 'empty': return { title: 'No workspaces yet', detail: 'Open or create a workspace on the desktop; nothing is fabricated here.' };
    case 'error': return { title: 'Workbench unavailable', detail: 'The desktop linked, but its workspace catalogue could not be read.' };
    case 'idle': return { title: 'Nothing loaded', detail: 'Connect a desktop to read this catalogue.' };
  }
}

export function canSubmitPairing(input: string, busy: boolean): boolean {
  return !busy && input.trim().length > 0;
}
