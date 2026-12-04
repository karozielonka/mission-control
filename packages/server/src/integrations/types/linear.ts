export interface LinearUser {
  id: string;
  name: string;
}

export interface LinearState {
  name: string;
  type?: string;
}

export interface LinearChild {
  id: string;
  identifier: string;
  title: string;
  state: LinearState;
}

export interface LinearIssue {
  id: string;
  identifier: string;
  title: string;
  url: string;
  estimate: number | null;
  priorityLabel: string;
  state: LinearState;
  assignee: LinearUser | null;
  labels: { nodes: { name: string; parent?: { name: string } | null }[] };
  children: { nodes: LinearChild[] };
}

export interface LinearAttachment {
  id: string;
  url: string;
  title: string;
}

export interface LinearHistoryEntry {
  createdAt: string;
  fromState: { name: string; type: string } | null;
  toState: { name: string; type: string } | null;
  actor?: { id: string } | null;
  fromAssignee?: { id: string } | null;
  toAssignee?: { id: string } | null;
}
