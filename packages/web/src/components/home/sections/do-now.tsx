import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  Eye,
  FlaskConical,
  GitMerge,
  PencilLine,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import { WATCHED_REPOS } from "@dashboard/shared";
import { cn } from "@/lib/utils";
import { ACTION_TONES, type ActionTone } from "@/lib/styles";
import { subscribeToAlerts, type PrAlert, type PrAlertKind } from "@/lib/api";
import { useContextStore } from "@/stores/context-store";
import { useNow } from "@/lib/use-now";
import { timeAgo } from "../formatters";
import { fixReason, useWorkBuckets } from "../work-buckets";

const MAX_ALERTS = 5;
const STRIP_SIZE = 4;

interface QueueItem {
  id: string;
  tone: ActionTone;
  icon: React.ReactNode;
  primary: string;
  secondary: string;
  actionLabel: string;
  url: string;
  later?: boolean;
}

const ALERT_STYLE: Record<PrAlertKind, { tone: ActionTone; icon: React.ReactNode }> = {
  ci_passed: { tone: "green", icon: <CheckCircle2 className="h-4 w-4" /> },
  approved: { tone: "green", icon: <BadgeCheck className="h-4 w-4" /> },
  ci_failed: { tone: "red", icon: <XCircle className="h-4 w-4" /> },
  changes_requested: { tone: "red", icon: <PencilLine className="h-4 w-4" /> },
  conflict: { tone: "red", icon: <AlertTriangle className="h-4 w-4" /> },
  review_requested: { tone: "amber", icon: <Eye className="h-4 w-4" /> },
};

const FIX_COPY = {
  ci: { icon: <XCircle className="h-4 w-4" />, label: "CI failing on" },
  conflict: { icon: <AlertTriangle className="h-4 w-4" />, label: "Merge conflict on" },
  changes: { icon: <PencilLine className="h-4 w-4" />, label: "Changes requested on" },
};

function useAlertStream() {
  const setAlerts = useContextStore(({ setAlerts }) => setAlerts);
  const fetchPullRequests = useContextStore(({ fetchPullRequests }) => fetchPullRequests);
  const fetchReviewRequestedPRs = useContextStore(
    ({ fetchReviewRequestedPRs }) => fetchReviewRequestedPRs,
  );
  useEffect(
    () =>
      subscribeToAlerts({
        onRecent: setAlerts,
        onAlerts: (fresh) => {
          setAlerts([...fresh, ...useContextStore.getState().alerts].slice(0, MAX_ALERTS));
          void fetchPullRequests([...WATCHED_REPOS]);
          void fetchReviewRequestedPRs();
        },
      }),
    [setAlerts, fetchPullRequests, fetchReviewRequestedPRs],
  );
}

export function DoNowQueue() {
  useAlertStream();
  const alerts = useContextStore(({ alerts }) => alerts);
  const dismissAlert = useContextStore(({ dismissAlert }) => dismissAlert);
  const buckets = useWorkBuckets();
  const now = useNow();

  const items = useMemo<QueueItem[]>(() => {
    const fix = buckets.fix.map((pr) => {
      const copy = FIX_COPY[fixReason(pr) ?? "changes"];
      return {
        id: `fix-${pr.url}`,
        tone: "red" as const,
        icon: copy.icon,
        primary: `${copy.label} #${pr.number}`,
        secondary: `${pr.repo} · ${pr.title}`,
        actionLabel: "Fix",
        url: pr.url,
      };
    });
    const review = buckets.review.map((pr) => ({
      id: `review-${pr.url}`,
      tone: "amber" as const,
      icon: <Eye className="h-4 w-4" />,
      primary: `Review ${pr.author}'s PR`,
      secondary: `${pr.repo}#${pr.number} · ${pr.title} · waiting ${timeAgo(pr.created_at, now)}`,
      actionLabel: "Review",
      url: pr.url,
    }));
    const merge = buckets.merge.map((pr) => ({
      id: `merge-${pr.url}`,
      tone: "green" as const,
      icon: <GitMerge className="h-4 w-4" />,
      primary: `#${pr.number} approved, ready to merge`,
      secondary: `${pr.repo} · ${pr.title}`,
      actionLabel: "Merge",
      url: pr.url,
    }));
    const test = buckets.test.slice(0, 1).map((issue) => ({
      id: `test-${issue.key}`,
      tone: "blue" as const,
      icon: <FlaskConical className="h-4 w-4" />,
      primary: `Pick up ${issue.key} for testing`,
      secondary: [issue.issue_type, issue.summary].filter(Boolean).join(" · "),
      actionLabel: "Open",
      url: issue.url,
      later: true,
    }));
    return [...fix, ...review, ...merge, ...test];
  }, [buckets, now]);

  const alertByUrl = useMemo(() => {
    const map = new Map<string, PrAlert>();
    for (const alert of alerts) if (!map.has(alert.url)) map.set(alert.url, alert);
    return map;
  }, [alerts]);
  const queuedUrls = new Set(items.map((i) => i.url));
  const updates = alerts.filter((a) => !queuedUrls.has(a.url));

  const markSeen = (url: string) => {
    for (const alert of alerts) if (alert.url === url) dismissAlert(alert.id);
  };

  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? items : items.slice(0, STRIP_SIZE);
  const hidden = items.length - STRIP_SIZE;

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden shrink-0">
      <div className="flex flex-wrap items-center gap-2 px-4 py-2 border-b border-border/60 bg-background/30">
        <Zap className={cn("h-3.5 w-3.5", items.length === 0 ? "text-green-400" : "text-amber-400")} />
        <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-medium">
          Do now
        </p>
        <span className="text-[11px] text-muted-foreground tabular-nums">{items.length}</span>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5">
          {updates.map((alert) => (
            <UpdateChip
              key={alert.id}
              alert={alert}
              ago={timeAgo(alert.at, now)}
              onDismiss={() => dismissAlert(alert.id)}
            />
          ))}
          {hidden > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1 h-6 px-2 rounded-md text-[11px] font-medium text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
            >
              {expanded ? "Show less" : `+${hidden} more`}
              <ChevronDown className={cn("h-3 w-3 transition-transform", expanded && "rotate-180")} />
            </button>
          )}
        </div>
      </div>
      {items.length === 0 ? (
        <div className="flex items-center gap-3 px-4 py-3">
          <div className="p-1.5 rounded-md bg-green-500/10 text-green-400 shrink-0">
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <p className="text-sm text-foreground">
            <span className="font-medium">You're clear.</span>{" "}
            <span className="text-muted-foreground">Nothing urgent right now — good time to pick up something new.</span>
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2 p-2">
          {visible.map((item, i) => (
            <QueueCard
              key={item.id}
              item={item}
              rank={i + 1}
              alert={alertByUrl.get(item.url)}
              onOpen={() => markSeen(item.url)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function QueueCard({
  item,
  rank,
  alert,
  onOpen,
}: {
  item: QueueItem;
  rank: number;
  alert: PrAlert | undefined;
  onOpen: () => void;
}) {
  const t = ACTION_TONES[item.tone];
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onOpen}
      className={cn(
        "group relative flex items-center gap-3 pl-4 pr-3 py-2.5 rounded-lg border border-border/60 bg-background/20 transition-colors",
        t.rowHover,
        item.later && "opacity-60 hover:opacity-100",
      )}
    >
      <span aria-hidden className={cn("absolute inset-y-2 left-0 w-[3px] rounded-full", t.bar)} />
      <span className="w-3 text-[11px] font-display font-semibold text-muted-foreground tabular-nums shrink-0">
        {rank}
      </span>
      <div className={cn("p-1.5 rounded-md shrink-0", t.iconWrap, t.iconText)}>{item.icon}</div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-1.5">
          <p className="text-sm text-foreground font-medium truncate">{item.primary}</p>
          {alert && (
            <span
              title={alert.text}
              className="shrink-0 mt-1 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-indigo-400"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse" />
              New
            </span>
          )}
        </div>
        <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">{item.secondary}</p>
      </div>
      <span
        className={cn(
          "shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors",
          t.btn,
        )}
      >
        {item.actionLabel}
        <ArrowRight className="h-3 w-3" />
      </span>
    </a>
  );
}

function UpdateChip({ alert, ago, onDismiss }: { alert: PrAlert; ago: string; onDismiss: () => void }) {
  const { tone, icon } = ALERT_STYLE[alert.kind];
  const t = ACTION_TONES[tone];
  return (
    <span className={cn("inline-flex items-center gap-1 h-6 pl-1.5 pr-0.5 rounded-full border text-[11px]", t.btn)}>
      <a
        href={alert.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onDismiss}
        title={`${alert.repo} · ${alert.title} · ${ago}`}
        className="inline-flex items-center gap-1 min-w-0 max-w-[280px]"
      >
        <span className="shrink-0 [&_svg]:h-3 [&_svg]:w-3">{icon}</span>
        <span className="truncate">{alert.text}</span>
      </a>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="p-0.5 rounded-full hover:bg-background/40 transition-colors shrink-0"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}
