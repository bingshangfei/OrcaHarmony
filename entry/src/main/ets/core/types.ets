export class RepoRecord {
  id: string = '';
  displayName: string = '';
  path: string = '';
  kind: string = '';
}

export class RepoList {
  repos: RepoRecord[] = [];
}

export class WorktreeRecord {
  id: string = '';
  repoId: string = '';
  displayName: string = '';
  branch: string = '';
  isArchived: boolean = false;
  isUnread: boolean = false;
}

export class WorktreeList {
  worktrees: WorktreeRecord[] = [];
  totalCount: number = 0;
  truncated: boolean = false;
}

export class WorkbenchItem {
  id: string = '';
  title: string = '';
  repo: string = '';
  branch: string = '';
  tone: string = 'active';
}

export function mapWorkbench(repos: RepoRecord[], trees: WorktreeRecord[]): WorkbenchItem[] {
  const names: Map<string, string> = new Map<string, string>();
  repos.forEach(repo => names.set(repo.id, repo.displayName));
  return trees.filter(tree => !tree.isArchived).map(tree => {
    const item = new WorkbenchItem();
    item.id = tree.id;
    item.title = tree.displayName;
    item.repo = names.get(tree.repoId) ?? 'Desktop workspace';
    item.branch = tree.branch || 'detached';
    item.tone = tree.isUnread ? 'unread' : 'active';
    return item;
  });
}
