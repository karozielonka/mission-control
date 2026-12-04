import { create } from "zustand";

const STORAGE_KEY = "mission-control.done-today";

export const dayKey = (ms: number) => new Date(ms).toLocaleDateString("en-CA");

interface DoneState {
  day: string;
  ids: string[];
  markDone: (id: string) => void;
}

function load(): { day: string; ids: string[] } {
  const today = dayKey(Date.now());
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as { day?: unknown; ids?: unknown }) : null;
    if (parsed?.day === today && Array.isArray(parsed.ids)) {
      return { day: today, ids: parsed.ids.filter((id): id is string => typeof id === "string") };
    }
  } catch {
    // Storage blocked or corrupt; start the day empty.
  }
  return { day: today, ids: [] };
}

export const useDoneStore = create<DoneState>((set, get) => ({
  ...load(),
  markDone: (id) => {
    const today = dayKey(Date.now());
    const prev = get().day === today ? get().ids : [];
    const next = { day: today, ids: prev.includes(id) ? prev : [...prev, id] };
    set(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Not persisted; still hidden for this session.
    }
  },
}));

export function useDoneToday(now: number): string[] {
  const day = useDoneStore(({ day }) => day);
  const ids = useDoneStore(({ ids }) => ids);
  return day === dayKey(now) ? ids : [];
}
