import { useEffect, useState } from "react";
import { ArrowRight, Check, CheckCircle2, SkipForward, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ACTION_TONES } from "@/lib/styles";
import { useDoneStore } from "@/stores/done-store";
import { useDoNowItems } from "./do-now-items";

export function FocusMode({ onExit }: { onExit: () => void }) {
  const { items, doneCount } = useDoNowItems();
  const markDone = useDoneStore(({ markDone }) => markDone);
  const [skipped, setSkipped] = useState<string[]>([]);

  const remaining = items.filter((i) => !skipped.includes(i.id));
  const current = remaining[0];
  const total = doneCount + items.length;
  const position = current ? items.indexOf(current) + 1 : 0;

  const skip = () => current && setSkipped((prev) => [...prev, current.id]);
  const open = () => current && window.open(current.url, "_blank", "noopener,noreferrer");
  const done = () => current && markDone(current.id);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Enter" && (e.target as HTMLElement | null)?.closest("button, a")) return;
      if (e.key === "Escape") onExit();
      else if (e.key === "j" || e.key === "J") skip();
      else if (e.key === "Enter") open();
      else if (e.key === "d" || e.key === "D") done();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  const t = current ? ACTION_TONES[current.tone] : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Focus mode"
      className="fixed inset-0 z-50 bg-background flex flex-col items-center justify-center px-4"
    >
      <button
        type="button"
        onClick={onExit}
        aria-label="Exit focus mode"
        className="absolute top-4 right-4 p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
      >
        <X className="h-5 w-5" />
      </button>

      <div className="w-full max-w-2xl flex flex-col items-center text-center gap-5">
        {current && t ? (
          <>
            <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-medium">
              Next up · {position} of {items.length}
            </p>
            <div className={cn("p-3 rounded-xl [&_svg]:h-6 [&_svg]:w-6", t.iconWrap, t.iconText)}>
              {current.icon}
            </div>
            <h1 className="font-display text-3xl font-semibold text-foreground leading-tight">
              {current.primary}
            </h1>
            <p className="text-base text-muted-foreground">{current.secondary}</p>
            <div className="flex flex-wrap justify-center gap-2 mt-2">
              <button
                type="button"
                onClick={open}
                className={cn("inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border transition-colors", t.btn)}
              >
                {current.actionLabel}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={skip}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border border-border text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
              >
                <SkipForward className="h-4 w-4" />
                Skip
              </button>
              <button
                type="button"
                onClick={done}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border border-border text-muted-foreground hover:text-green-400 hover:border-green-500/40 hover:bg-green-500/10 transition-colors"
              >
                <Check className="h-4 w-4" />
                Done
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="p-3 rounded-xl bg-green-500/10 text-green-400">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="font-display text-3xl font-semibold text-foreground">
              {items.length === 0 ? "You're clear." : "That's everything you skipped."}
            </h1>
            <p className="text-base text-muted-foreground">
              {items.length === 0
                ? "Nothing left in Do now — good time to pick up something new."
                : `${items.length} ${items.length === 1 ? "item is" : "items are"} still waiting.`}
            </p>
            <div className="flex gap-2 mt-2">
              {items.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSkipped([])}
                  className="px-4 py-2 rounded-lg text-sm font-medium border border-border text-foreground hover:bg-accent/50 transition-colors"
                >
                  Start over
                </button>
              )}
              <button
                type="button"
                onClick={onExit}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-border text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
              >
                Back to board
              </button>
            </div>
          </>
        )}

        {total > 0 && (
          <div className="w-full max-w-md mt-6 flex flex-col items-center gap-2">
            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-cyan-400 transition-[width] duration-500"
                style={{ width: `${(doneCount / total) * 100}%` }}
              />
            </div>
            <p className="text-[12px] text-muted-foreground tabular-nums">
              {doneCount} of {total} cleared today
            </p>
          </div>
        )}

        <p className="text-[11px] text-muted-foreground/80 flex flex-wrap justify-center gap-x-3 gap-y-1">
          <span><Kbd>Enter</Kbd> open</span>
          <span><Kbd>J</Kbd> skip</span>
          <span><Kbd>D</Kbd> done</span>
          <span><Kbd>Esc</Kbd> exit</span>
        </p>
      </div>
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-border bg-muted text-muted-foreground">
      {children}
    </kbd>
  );
}
