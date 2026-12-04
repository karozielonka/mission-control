import { useState } from "react";
import { Crosshair, Moon, Sparkles, Sun } from "lucide-react";
import { getTheme, toggleTheme } from "@/lib/theme";
import { useContextStore } from "@/stores/context-store";
import { StaleIndicator } from "../stale-indicator";
import { CountBar } from "../count-bar";

interface Props {
  lastRefresh: Date;
  refreshing: boolean;
  onRefresh: () => void;
  onSuggestNext: () => void;
  onFocus: () => void;
}

export function Header({ lastRefresh, refreshing, onRefresh, onSuggestNext, onFocus }: Props) {
  const cyclePickupCandidates = useContextStore(({cyclePickupCandidates}) => cyclePickupCandidates);
  const [theme, setTheme] = useState(getTheme);

  const handleToggleTheme = () => setTheme(toggleTheme());

  return (
    <div className="flex items-center justify-between shrink-0">
      <div className="flex items-center gap-3">
        <button
          onClick={handleToggleTheme}
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
          aria-label="Toggle theme"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
        <h2 className="font-display text-2xl font-bold tracking-[0.18em] uppercase text-foreground">
          Mission Control
        </h2>
      </div>
      <div className="flex items-center gap-1.5">
        <CountBar />
        <span aria-hidden className="mx-1 h-5 w-px bg-border" />
        <button
          type="button"
          onClick={onFocus}
          title="Focus mode (F)"
          aria-label="Focus mode"
          className="inline-flex h-7 items-center gap-1.5 px-2 rounded-md text-[12px] font-medium text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
        >
          <Crosshair className="h-4 w-4" />
          Focus
        </button>
        <button
          type="button"
          onClick={onSuggestNext}
          disabled={cyclePickupCandidates.length === 0}
          title="Suggest next ticket to pick up"
          aria-label="Suggest next ticket"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 transition-colors disabled:opacity-40 disabled:cursor-default"
        >
          <Sparkles className="h-4 w-4" />
        </button>
        <StaleIndicator lastRefresh={lastRefresh} refreshing={refreshing} onRefresh={onRefresh} />
      </div>
    </div>
  );
}
