import { useEffect, useMemo, useState } from "react";
import MapView from "../MapView";
import type { Monument, MonumentStatus } from "../../data/monuments";
import { formatYear, withYears } from "../../lib/timeline";

interface Props {
  monuments: Monument[];
  statuses: Record<string, MonumentStatus>;
  onSelect: (m: Monument) => void;
  flyTarget: Monument | null;
}

interface Bin {
  from: number;
  to: number;
  short: string;
  label: string;
}

function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${s}`;
}

// One bar for everything before 600 BCE, then one bar per century.
const BINS: Bin[] = [{ from: -Infinity, to: -600, short: "Older", label: "Before 600 BCE" }];
for (let c = -600; c < 1800; c += 100) {
  BINS.push({
    from: c,
    to: c + 100,
    short: c < 0 ? `${ordinal(-c / 100)} BCE` : ordinal(c / 100 + 1),
    label: c < 0 ? `${-c}–${-c - 100} BCE` : `${c}–${c + 100} CE`,
  });
}
BINS[BINS.length - 1].to = Infinity; // the 18th-century bar also catches anything later

const STEP_MS = 1100;

// Direction C: the map *is* the timeline. A bar chart of places per century
// sits under the map; picking a century (or pressing play) shows only what
// was begun in that window — a 3-century window centred on the chosen bar.
export default function TimeScrubber({ monuments, statuses, onSelect, flyTarget }: Props) {
  const [cur, setCur] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);

  const dated = useMemo(() => monuments.map(withYears), [monuments]);
  const counts = useMemo(
    () => BINS.map((b) => dated.filter((m) => m.start >= b.from && m.start < b.to).length),
    [dated]
  );
  const max = Math.max(1, ...counts);

  const lo = cur === null ? -Infinity : BINS[Math.max(0, cur - 1)].from;
  const hi = cur === null ? Infinity : BINS[Math.min(BINS.length - 1, cur + 1)].to;

  // Keep the array identity stable while the window is unchanged, so the
  // map's cluster layer is not rebuilt on every render.
  const inWindow = useMemo(
    () => dated.filter((m) => m.start >= lo && m.start < hi),
    [dated, lo, hi]
  );

  // Play: step one century at a time, like scrubbing an animation timeline.
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setCur((c) => (c === null || c >= BINS.length - 1 ? 0 : c + 1)), STEP_MS);
    return () => clearInterval(id);
  }, [playing]);

  const windowLabel =
    cur === null
      ? "All of time"
      : `${lo === -Infinity ? "Prehistory" : formatYear(lo)} – ${hi === Infinity ? "today" : formatYear(hi)}`;

  return (
    <div className="scrubber">
      <div className="scrubber-map">
        <MapView monuments={inWindow} statuses={statuses} onSelect={onSelect} flyTarget={flyTarget} />
      </div>
      <div className="scrubber-strip">
        <button
          className="scrubber-play"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause" : "Play through time"}
        >
          {playing ? (
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <rect x="3" y="2" width="3.5" height="12" fill="currentColor" />
              <rect x="9.5" y="2" width="3.5" height="12" fill="currentColor" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4 2 L14 8 L4 14 Z" fill="currentColor" />
            </svg>
          )}
        </button>
        <div className="scrubber-chart">
          <div className="scrubber-head">
            <strong>{windowLabel}</strong>
            <span>
              {inWindow.length} {inWindow.length === 1 ? "place" : "places"}
              {cur === null ? "" : " begun in this window"}
            </span>
            {cur !== null && (
              <button className="scrubber-reset" onClick={() => { setCur(null); setPlaying(false); }}>
                Show all
              </button>
            )}
          </div>
          <div className="scrubber-bars">
            {BINS.map((b, i) => {
              const inside = cur !== null && Math.abs(i - cur) <= 1;
              return (
                <button
                  key={b.label}
                  className={`scrubber-bar ${i === cur ? "current" : inside ? "inside" : ""}`}
                  style={{ height: `${8 + (counts[i] / max) * 92}%` }}
                  aria-label={`${b.label}: ${counts[i]} places`}
                  title={`${b.label}: ${counts[i]}`}
                  onClick={() => { setCur(i === cur ? null : i); setPlaying(false); }}
                />
              );
            })}
          </div>
          <div className="scrubber-labels" aria-hidden="true">
            {BINS.map((b) => <span key={b.label}>{b.short}</span>)}
          </div>
        </div>
      </div>
    </div>
  );
}
