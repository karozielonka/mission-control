import { useMemo, useState } from "react";
import { ExternalLink, FlaskConical } from "lucide-react";
import type { LinearIssue } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useContextStore } from "@/stores/context-store";
import { AgePill, IssueTypeBadge } from "../badges";
import { IssueRowSkeleton } from "../skeletons";
import { ErrorNote } from "../error-note";
import { PANEL_IDS } from "../work-buckets";

const ALL = "__all__";
const OTHER = "__other__";

export function TestingPanel() {
  const issues = useContextStore(({unassignedTestingIssues}) => unassignedTestingIssues);
  const loading = useContextStore(({loading}) => loading.unassignedTestingIssues);
  const error = useContextStore(({errors}) => errors.unassignedTestingIssues);

  const [filter, setFilter] = useState(ALL);

  const modules = useMemo(() => {
    const counts = new Map<string, number>();
    for (const issue of issues) {
      const key = issue.module ?? OTHER;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts.entries()].sort(([a, x], [b, y]) =>
      a === OTHER ? 1 : b === OTHER ? -1 : y - x || a.localeCompare(b),
    );
  }, [issues]);

  const activeFilter = modules.some(([m]) => m === filter) ? filter : ALL;
  const visible =
    activeFilter === ALL ? issues : issues.filter((i) => (i.module ?? OTHER) === activeFilter);

  const total = issues.length;

  return (
    <div
      id={PANEL_IDS.testing}
      className={cn(
        "rounded-xl border bg-card overflow-hidden flex flex-col min-h-0 transition-shadow lg:col-span-2 xl:col-span-1",
        total > 0 ? "border-cyan-500" : "border-cyan-500/40",
      )}
    >
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-border shrink-0">
        <div className="flex items-center gap-2">
          <FlaskConical className={cn("h-4 w-4", total > 0 ? "text-cyan-600" : "text-muted-foreground")} />
          <h3
            className={cn(
              "font-display text-base font-semibold tracking-wide",
              total > 0 ? "text-cyan-700" : "text-foreground",
            )}
          >
            Ready to test
          </h3>
        </div>
        <Badge
          className={cn("text-[11px]", total > 0 ? "bg-cyan-100 text-cyan-700 border-cyan-300" : "")}
          variant={total > 0 ? undefined : "secondary"}
        >
          {total}
        </Badge>
      </div>
      {modules.length > 1 && (
        <div className="flex flex-wrap gap-1.5 px-5 py-2 border-b border-border shrink-0">
          <FilterChip label="All" count={total} active={activeFilter === ALL} onClick={() => setFilter(ALL)} />
          {modules.map(([module, count]) => (
            <FilterChip
              key={module}
              label={module === OTHER ? "no module" : module}
              count={count}
              active={activeFilter === module}
              onClick={() => setFilter(module)}
            />
          ))}
        </div>
      )}
      <div className="overflow-y-auto flex-1 divide-y divide-border">
        {loading && total === 0 ? (
          <>
            {[0, 1, 2].map((i) => (
              <IssueRowSkeleton key={i} />
            ))}
          </>
        ) : error ? (
          <ErrorNote message={error} />
        ) : total === 0 ? (
          <p className="text-sm text-muted-foreground p-5">No unassigned tickets in testing</p>
        ) : (
          visible.map((issue) => (
            <TestingRow key={issue.key} issue={issue} />
          ))
        )}
      </div>
    </div>
  );
}

function FilterChip({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 h-6 px-2.5 rounded-full border text-[11px] transition-colors",
        active
          ? "text-cyan-400 border-cyan-500/50 bg-cyan-500/10"
          : "text-muted-foreground border-border hover:text-foreground hover:bg-accent/40",
      )}
    >
      {label}
      <span className="tabular-nums opacity-70">{count}</span>
    </button>
  );
}

function TestingRow({ issue }: { issue: LinearIssue }) {
  return (
    <a
      href={issue.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3 px-5 py-3 hover:bg-accent/20 transition-colors group"
    >
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 whitespace-nowrap">
          <span className="text-[11px] font-mono text-muted-foreground">{issue.key}</span>
          <IssueTypeBadge type={issue.issue_type} />
          {issue.module && (
            <span className="text-[11px] text-muted-foreground border border-dashed border-border rounded px-1.5">
              {issue.module}
            </span>
          )}
          {issue.status_changed_at && <AgePill since={issue.status_changed_at} />}
          {issue.story_points != null && (
            <span className="text-[11px] text-muted-foreground">SP:{issue.story_points}</span>
          )}
        </div>
        <p className="text-sm text-foreground line-clamp-2 mt-1">{issue.summary}</p>
      </div>
      <ExternalLink className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
    </a>
  );
}
