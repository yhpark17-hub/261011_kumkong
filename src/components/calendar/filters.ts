import { EVENT_VIEWS, type EventView } from "@/lib/meta";
import type { CalendarEvent, Category, EventType, MajorType } from "@/lib/types";

export interface Filters {
  /** 비어 있으면 전체 */
  categories: Category[];
  types: EventType[];
  favoritesOnly: boolean;
  query: string;
  major: MajorType | "all";
  blindOnly: boolean;
  /** 채용 구분 — 전체 · 신입(채용형 인턴 포함)만 · 체험형 인턴만 */
  hire: "all" | "new" | "intern";
}

export const ALL_TYPES: EventType[] = ["doc", "written", "interview1", "interview2", "final", "posting"];

export const DEFAULT_FILTERS: Filters = {
  categories: [],
  types: ALL_TYPES,
  favoritesOnly: false,
  query: "",
  major: "all",
  blindOnly: false,
  hire: "all",
};

/** 지금 골라 보는 일정 (null = 전체) */
export const activeView = (f: Filters): EventView | null => EVENT_VIEWS.find((v) => v.types.length === f.types.length && v.types.every((t) => f.types.includes(t))) ?? null;

export function isDefaultFilters(f: Filters): boolean {
  return (
    f.categories.length === 0 &&
    f.types.length === ALL_TYPES.length &&
    !f.favoritesOnly &&
    f.query.trim() === "" &&
    f.major === "all" &&
    !f.blindOnly &&
    f.hire === "all"
  );
}

function normalize(s: string) {
  return s.replace(/\s+/g, "").toLowerCase();
}

export function applyFilters(
  events: CalendarEvent[],
  f: Filters,
  favorites: Set<string>,
): CalendarEvent[] {
  const q = normalize(f.query);
  return events.filter((ev) => {
    const c = ev.company;
    if (!f.types.includes(ev.type)) return false;
    if (f.categories.length && !f.categories.includes(c.category)) return false;
    if (f.favoritesOnly && !favorites.has(c.id)) return false;
    if (f.major !== "all" && c.majorType !== f.major) return false;
    if (f.blindOnly && c.blind !== "full") return false;
    if (f.hire === "new" && ev.recruitment.kind === "intern") return false;
    if (f.hire === "intern" && ev.recruitment.kind !== "intern") return false;
    if (q) {
      const hay = normalize(`${c.name}${c.shortName}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function groupByDay(events: CalendarEvent[]): Map<string, CalendarEvent[]> {
  const map = new Map<string, CalendarEvent[]>();
  for (const ev of events) {
    const list = map.get(ev.date);
    if (list) list.push(ev);
    else map.set(ev.date, [ev]);
  }
  return map;
}
