import { useMemo } from "react";
import type { LinearIssue, PullRequest, ReviewRequestedPR } from "@/lib/api";
import { useContextStore } from "@/stores/context-store";

export const PANEL_IDS = {
  pullRequests: "panel-pull-requests",
  reviews: "panel-reviews",
  testing: "panel-testing",
} as const;

export interface WorkBuckets {
  fix: PullRequest[];
  review: ReviewRequestedPR[];
  merge: PullRequest[];
  test: LinearIssue[];
}

export const fixReason = (pr: PullRequest): "ci" | "conflict" | "changes" | null =>
  pr.checks_state === "failure"
    ? "ci"
    : pr.mergeable_state === "dirty"
      ? "conflict"
      : pr.review_state === "changes_requested"
        ? "changes"
        : null;

const byOldest = (a: { created_at: string }, b: { created_at: string }) =>
  new Date(a.created_at).getTime() - new Date(b.created_at).getTime();

export function useWorkBuckets(): WorkBuckets {
  const pullRequests = useContextStore(({pullRequests}) => pullRequests);
  const reviewRequestedPRs = useContextStore(({reviewRequestedPRs}) => reviewRequestedPRs);
  const test = useContextStore(({unassignedTestingIssues}) => unassignedTestingIssues);

  return useMemo(() => {
    const open = pullRequests.filter((pr) => pr.state === "open").sort(byOldest);
    return {
      fix: open.filter((pr) => fixReason(pr) !== null),
      review: [...reviewRequestedPRs].sort(byOldest),
      merge: open.filter((pr) => fixReason(pr) === null && pr.review_state === "approved"),
      test,
    };
  }, [pullRequests, reviewRequestedPRs, test]);
}
