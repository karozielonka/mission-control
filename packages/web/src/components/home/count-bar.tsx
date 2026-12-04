import { cn } from "@/lib/utils";
import { PANEL_IDS, useWorkBuckets } from "./work-buckets";

const FLASH = ["ring-2", "ring-offset-2", "ring-offset-background", "ring-primary"];

function jumpTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  el.classList.add(...FLASH);
  setTimeout(() => el.classList.remove(...FLASH), 1200);
}

const CHIPS = [
  { key: "fix", label: "to fix", panel: PANEL_IDS.pullRequests, tone: "text-red-400 border-red-500/40 bg-red-500/10 hover:bg-red-500/20" },
  { key: "review", label: "to review", panel: PANEL_IDS.reviews, tone: "text-amber-400 border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20" },
  { key: "merge", label: "to merge", panel: PANEL_IDS.pullRequests, tone: "text-green-400 border-green-500/40 bg-green-500/10 hover:bg-green-500/20" },
  { key: "test", label: "to test", panel: PANEL_IDS.testing, tone: "text-cyan-400 border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20" },
] as const;

export function CountBar() {
  const buckets = useWorkBuckets();
  return (
    <div className="flex items-center gap-1.5">
      {CHIPS.map(({ key, label, panel, tone }) => {
        const count = buckets[key].length;
        return (
          <button
            key={key}
            type="button"
            onClick={() => jumpTo(panel)}
            disabled={count === 0}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 px-2.5 rounded-full border text-[12px] transition-colors tabular-nums",
              count > 0 ? tone : "text-muted-foreground border-border opacity-50 cursor-default",
            )}
          >
            <span className="font-semibold">{count}</span>
            {label}
          </button>
        );
      })}
    </div>
  );
}
