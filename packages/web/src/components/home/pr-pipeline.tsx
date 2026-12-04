import type { PullRequest } from "@/lib/api";
import { cn } from "@/lib/utils";

type StepTone = "done" | "waiting" | "running" | "blocked" | "changes" | "idle";

interface Step {
  label: string;
  tone: StepTone;
  detail: string;
}

const DOT: Record<StepTone, string> = {
  done: "bg-green-500",
  waiting: "bg-amber-400",
  running: "bg-amber-400 animate-pulse",
  blocked: "bg-red-500",
  changes: "bg-orange-400",
  idle: "bg-zinc-600",
};

const TEXT: Record<StepTone, string> = {
  done: "text-green-400",
  waiting: "text-muted-foreground",
  running: "text-muted-foreground",
  blocked: "text-red-400",
  changes: "text-orange-400",
  idle: "text-muted-foreground/70",
};

function ciStep(pr: PullRequest): Step {
  switch (pr.checks_state) {
    case "success":
      return { label: "CI", tone: "done", detail: "Checks passed" };
    case "failure":
      return { label: "CI", tone: "blocked", detail: "Checks failing" };
    case "pending":
      return { label: "CI", tone: "running", detail: "Checks running" };
    default:
      return { label: "CI", tone: "idle", detail: "No checks reported" };
  }
}

function reviewStep(pr: PullRequest): Step {
  if (pr.review_state === "approved") return { label: "Review", tone: "done", detail: "Approved" };
  if (pr.review_state === "changes_requested")
    return { label: "Review", tone: "changes", detail: "Changes requested" };
  if (pr.state === "draft") return { label: "Review", tone: "idle", detail: "Draft, not requested yet" };
  return { label: "Review", tone: "waiting", detail: "Waiting for review" };
}

function mergeStep(pr: PullRequest, ci: Step, review: Step): Step {
  if (pr.mergeable_state === "dirty") return { label: "Merge", tone: "blocked", detail: "Merge conflicts" };
  if (pr.mergeable_state === "behind")
    return { label: "Merge", tone: "waiting", detail: "Behind the base branch" };
  if (ci.tone !== "blocked" && ci.tone !== "running" && review.tone === "done" && pr.state !== "draft")
    return { label: "Merge", tone: "done", detail: "Ready to merge" };
  return { label: "Merge", tone: "idle", detail: "Not ready yet" };
}

export function PrPipeline({ pr }: { pr: PullRequest }) {
  const ci = ciStep(pr);
  const review = reviewStep(pr);
  const steps = [ci, review, mergeStep(pr, ci, review)];
  return (
    <div className="flex items-center shrink-0" aria-label={steps.map((s) => s.detail).join(", ")}>
      {steps.map((step, i) => (
        <div key={step.label} className="flex items-center">
          {i > 0 && (
            <span
              aria-hidden
              className={cn(
                "h-px w-3 mx-1.5",
                steps[i - 1].tone === "done" && step.tone === "done" ? "bg-green-500" : "bg-border",
              )}
            />
          )}
          <span title={step.detail} className={cn("flex items-center gap-1 text-[11px]", TEXT[step.tone])}>
            <span className={cn("h-2 w-2 rounded-full", DOT[step.tone])} />
            <span className={cn(step.tone === "done" && i === steps.length - 1 && "font-semibold")}>
              {step.label}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}
