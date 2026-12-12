export type TimelineMode = "chapters" | "lanes" | "scrubber";

export const TIMELINE_MODES: { id: TimelineMode; label: string; hint: string }[] = [
  { id: "chapters", label: "Eras", hint: "Scroll down through five eras" },
  { id: "lanes", label: "Regions", hint: "Every place on one screen, by region" },
  { id: "scrubber", label: "Map + time", hint: "Scrub through the centuries on the map" },
];

const STORAGE_KEY = "timelineMode";

export function loadTimelineMode(): TimelineMode {
  const saved = typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
  return TIMELINE_MODES.some((m) => m.id === saved) ? (saved as TimelineMode) : "chapters";
}

export function saveTimelineMode(mode: TimelineMode) {
  try { localStorage.setItem(STORAGE_KEY, mode); } catch { /* private mode etc. */ }
}

