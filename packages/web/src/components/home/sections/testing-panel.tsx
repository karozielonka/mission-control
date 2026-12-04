import { ExternalLink, FlaskConical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useContextStore } from "@/stores/context-store";
import { IssueTypeBadge } from "../badges";
import { IssueRowSkeleton } from "../skeletons";
import { ErrorNote } from "../error-note";
import { PANEL_IDS } from "../work-buckets";

export function TestingPanel() {
  const issues = useContextStore(({unassignedTestingIssues}) => unassignedTestingIssues);
  const loading = useContextStore(({loading}) => loading.unassignedTestingIssues);
  const error = useContextStore(({errors}) => errors.unassignedTestingIssues);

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
          issues.map((issue) => (
            <a
              key={issue.key}
              href={issue.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 px-5 py-3 hover:bg-accent/20 transition-colors group"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono text-muted-foreground">{issue.key}</span>
                  <IssueTypeBadge type={issue.issue_type} />
                  {issue.story_points != null && (
                    <span className="text-[11px] text-muted-foreground">SP:{issue.story_points}</span>
                  )}
                  <Badge className="text-[11px] px-1.5 py-0 bg-cyan-500/20 text-cyan-400 border-cyan-500/30">
                    {issue.status}
                  </Badge>
                </div>
                <p className="text-sm text-foreground line-clamp-2 mt-0.5">{issue.summary}</p>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </a>
          ))
        )}
      </div>
    </div>
  );
}
