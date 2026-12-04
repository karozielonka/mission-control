import { EventEmitter } from 'node:events';
import type { FastifyBaseLogger } from 'fastify';
import {
  WATCHED_REPOS,
  type PrAlert,
  type PrAlertKind,
  type PullRequest,
} from '@dashboard/shared';
import * as github from '../integrations/github.js';
import { loadMyPullRequests } from '../routes/integrations/github.js';

const POLL_MS = 2 * 60_000;
const MAX_RECENT = 5;

type Snapshot = Pick<PullRequest, 'checks_state' | 'review_state' | 'mergeable_state'>;

const TEXT: Record<PrAlertKind, (number: number, who: string) => string> = {
  ci_passed: (n) => `CI passed on #${n}`,
  ci_failed: (n) => `CI failed on #${n}`,
  approved: (n) => `#${n} approved`,
  changes_requested: (n) => `Changes requested on #${n}`,
  conflict: (n) => `#${n} has a merge conflict`,
  review_requested: (n, who) => `${who} asked you to review #${n}`,
};

export const prEvents = new EventEmitter();

let recent: PrAlert[] = [];
let lastPrs: Map<string, Snapshot> | undefined;
let lastReviewRequests: Set<string> | undefined;
let inFlight: Promise<void> | undefined;

export const getRecentAlerts = (): PrAlert[] => recent;

// '' and 'unknown' mean GitHub hadn't settled or the fetch failed, so keep the last known value.
const settled = <T extends string | undefined>(next: T, prev: T | undefined): T | undefined =>
  next && next !== 'unknown' ? next : prev;

function snapshotOf(pr: PullRequest, before: Snapshot | undefined): Snapshot {
  return {
    checks_state: settled(pr.checks_state, before?.checks_state),
    review_state: settled(pr.review_state, before?.review_state) ?? '',
    mergeable_state: settled(pr.mergeable_state, before?.mergeable_state) ?? '',
  };
}

function changesFor(now: Snapshot, before: Snapshot): PrAlertKind[] {
  const kinds: PrAlertKind[] = [];
  if (now.checks_state === 'failure' && before.checks_state !== 'failure') kinds.push('ci_failed');
  if (now.checks_state === 'success' && before.checks_state === 'pending') kinds.push('ci_passed');
  if (now.review_state === 'approved' && before.review_state !== 'approved') kinds.push('approved');
  if (now.review_state === 'changes_requested' && before.review_state !== 'changes_requested') {
    kinds.push('changes_requested');
  }
  if (now.mergeable_state === 'dirty' && before.mergeable_state !== 'dirty') kinds.push('conflict');
  return kinds;
}

function alertOf(
  kind: PrAlertKind,
  pr: { url: string; repo: string; number: number; title: string; author: string },
  at: string,
): PrAlert {
  return {
    id: `${at}-${pr.url}-${kind}`,
    kind,
    text: TEXT[kind](pr.number, pr.author),
    url: pr.url,
    repo: pr.repo,
    number: pr.number,
    title: pr.title,
    at,
  };
}

async function checkMyPrs(at: string): Promise<PrAlert[]> {
  const prs = (await Promise.all(WATCHED_REPOS.map((repo) => loadMyPullRequests(repo)))).flat();
  const before = lastPrs;
  lastPrs = new Map(prs.map((pr) => [pr.url, snapshotOf(pr, before?.get(pr.url))]));
  if (!before) return [];
  return prs.flatMap((pr) => {
    const was = before.get(pr.url);
    const now = lastPrs!.get(pr.url)!;
    return was ? changesFor(now, was).map((kind) => alertOf(kind, pr, at)) : [];
  });
}

async function checkReviewRequests(at: string): Promise<PrAlert[]> {
  const items = await github.getReviewRequestedPullRequests();
  const before = lastReviewRequests;
  lastReviewRequests = new Set(items.map((item) => item.html_url));
  if (!before) return [];
  return items
    .filter((item) => !before.has(item.html_url))
    .map((item) =>
      alertOf(
        'review_requested',
        {
          url: item.html_url,
          repo: item.repository_url.match(/\/repos\/([^/]+\/[^/]+)$/)?.[1] ?? '',
          number: item.number,
          title: item.title,
          author: item.user.login,
        },
        at,
      ),
    );
}

function stillRelevant(alert: PrAlert): boolean {
  if (alert.kind === 'review_requested') return lastReviewRequests?.has(alert.url) ?? true;
  if (!lastPrs) return true;
  const pr = lastPrs.get(alert.url);
  if (!pr) return false;
  switch (alert.kind) {
    case 'ci_passed':
      return pr.checks_state === 'success';
    case 'ci_failed':
      return pr.checks_state === 'failure';
    case 'approved':
      return pr.review_state === 'approved';
    case 'changes_requested':
      return pr.review_state === 'changes_requested';
    case 'conflict':
      return pr.mergeable_state === 'dirty';
  }
}

async function poll(log: FastifyBaseLogger) {
  const at = new Date().toISOString();
  const results = await Promise.allSettled([checkMyPrs(at), checkReviewRequests(at)]);
  const fresh: PrAlert[] = [];
  for (const result of results) {
    if (result.status === 'fulfilled') fresh.push(...result.value);
    else log.error({ err: result.reason }, 'PR watcher poll failed');
  }
  const kept = recent.filter(stillRelevant);
  const pruned = kept.length !== recent.length;
  recent = [...fresh, ...kept].slice(0, MAX_RECENT);
  if (fresh.length > 0) prEvents.emit('alerts', fresh);
  if (pruned) prEvents.emit('recent', recent);
}

export function pollNow(log: FastifyBaseLogger): Promise<void> {
  if (!github.isGitHubConfigured()) return Promise.resolve();
  inFlight ??= poll(log)
    .catch((err) => log.error({ err }, 'PR watcher poll failed'))
    .finally(() => {
      inFlight = undefined;
    });
  return inFlight;
}

export function startPrWatcher(log: FastifyBaseLogger) {
  if (!github.isGitHubConfigured()) {
    log.info('GitHub not configured, PR watcher off');
    return;
  }
  const tick = async () => {
    await pollNow(log);
    setTimeout(tick, POLL_MS);
  };
  void tick();
}
