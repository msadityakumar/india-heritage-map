import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Monument } from "../../data/monuments";
import { REGIONS, formatYear, thumb, withYears, type Dated } from "../../lib/timeline";

interface Props {
  monuments: Monument[];
  onSelect: (m: Monument) => void;
}

type Zoom = "all" | "medieval";

const DOT = 30; // marker diameter, px
const LANE = DOT + 6; // vertical space per stacked lane
const MIN_GAP = DOT + 4; // horizontal space a marker needs in its lane
const LABEL_W_WIDE = 130; // region label column
const LABEL_W_NARROW = 92;
const MIN_PLOT_W = 640; // narrower screens scroll sideways instead of squashing

// Time → 0..1. "all" squeezes the long, sparse prehistory so the busy
// medieval centuries get most of the width (a piecewise-linear axis).
function fraction(y: number, zoom: Zoom): number {
  if (zoom === "medieval") return (y - 550) / (1800 - 550);
  if (y < -600) return ((Math.max(y, -3000) + 3000) / 2400) * 0.08;
  if (y < 600) return 0.08 + ((y + 600) / 1200) * 0.22;
  return 0.3 + ((Math.min(y, 1850) - 600) / 1250) * 0.7;
}

const TICKS: Record<Zoom, number[]> = {
  all: [-3000, -600, 0, 600, 900, 1200, 1500, 1800],
  medieval: [600, 800, 1000, 1200, 1400, 1600, 1800],
};

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

// Direction B: every place on one screen. Time left→right, regions as rows.
export default function RegionSwimlanes({ monuments, onSelect }: Props) {
  const [zoom, setZoom] = useState<Zoom>("all");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [wrapRef, wrapWidth] = useWidth<HTMLDivElement>();
  const LABEL_W = wrapWidth > 0 && wrapWidth < 600 ? LABEL_W_NARROW : LABEL_W_WIDE;
  const plotW = Math.max(MIN_PLOT_W, wrapWidth - LABEL_W - 24);
  const x = (y: number) => fraction(y, zoom) * plotW;

  const dated = useMemo(() => monuments.map(withYears).filter((m) => m.start !== 9999), [monuments]);
  const visible = zoom === "medieval" ? dated.filter((m) => m.end >= 550) : dated;

  // Lay out each region as a row. Inside a row, markers that would overlap
  // are pushed down into extra "lanes" (greedy first-fit, like packing sprites).
  const rows = REGIONS.map((region) => {
    const items = visible.filter((m) => m.region === region).sort((a, b) => a.start - b.start);
    const laneEnds: number[] = [];
    const placed = items.map((m) => {
      const left = Math.max(-DOT / 2, x(m.start) - DOT / 2);
      let lane = laneEnds.findIndex((end) => left - end >= MIN_GAP);
      if (lane === -1) lane = laneEnds.push(left) - 1;
      else laneEnds[lane] = left;
      return { m, left, lane, barW: Math.max(0, Math.min(plotW, x(m.end)) - left - DOT / 2) };
    });
    const height = Math.max(1, laneEnds.length) * LANE + 20;
    return { region, top: 0, height, placed };
  }).filter((r) => r.placed.length > 0);
  // Stack the non-empty rows.
  let y = 0;
  for (const r of rows) { r.top = y; y += r.height; }
  const chartH = y;

  const active: Dated | undefined =
    visible.find((m) => m.id === activeId) ?? visible.find((m) => m.id === "brihadeeswarar-temple") ?? visible[0];

  return (
    <div className="lanes">
      <div className="lanes-toolbar">
        <p className="chapters-count">
          Each dot is a place, its line shows how long it was built or used. Hover or tab through the dots.
        </p>
        <div className="segmented small" role="group" aria-label="Time range">
          <button className={zoom === "all" ? "active" : ""} onClick={() => setZoom("all")}>All 5,000 years</button>
          <button className={zoom === "medieval" ? "active" : ""} onClick={() => setZoom("medieval")}>550 – 1800 CE</button>
        </div>
      </div>

      {visible.length === 0 && <p className="timeline-empty-msg">No monuments match the current filters.</p>}

      <div className="lanes-scroll" ref={wrapRef}>
        <div className="lanes-chart" style={{ width: LABEL_W + plotW + 24, height: chartH + 30 }}>
          <div className="lanes-plot" style={{ left: LABEL_W, width: plotW, height: chartH + 30 }}>
            {TICKS[zoom].map((t) => (
              <div key={t} className="lanes-tick" style={{ left: x(t) }}>
                <span>{t === 0 ? "1 CE" : formatYear(t)}</span>
              </div>
            ))}
          </div>
          {rows.map((r) => (
            <div key={r.region} className="lanes-row" style={{ top: r.top, height: r.height }}>
              <div className="lanes-label" style={{ width: LABEL_W }}>
                <strong>{r.region}</strong>
                <span>{r.placed.length} {r.placed.length === 1 ? "place" : "places"}</span>
              </div>
              {r.placed.map(({ m, left, lane, barW }) => {
                const top = 10 + lane * LANE;
                const src = thumb(m, 80, 80);
                return (
                  <div key={m.id}>
                    <div
                      className="lanes-bar"
                      style={{ left: LABEL_W + left + DOT / 2, top: top + DOT / 2 - 1.5, width: barW }}
                    />
                    <button
                      className={`lanes-dot ${active?.id === m.id ? "active" : ""}`}
                      style={{ left: LABEL_W + left, top, backgroundImage: src ? `url("${src}")` : undefined }}
                      aria-label={`${m.name}, ${m.era}`}
                      onMouseEnter={() => setActiveId(m.id)}
                      onFocus={() => setActiveId(m.id)}
                      onClick={() => onSelect(m)}
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {active && (
        <div className="lanes-detail">
          {thumb(active, 336, 224) ? (
            <img src={thumb(active, 336, 224)!} alt="" />
          ) : (
            <span className="chapter-thumb placeholder" aria-hidden="true" />
          )}
          <div className="lanes-detail-body">
            <span className="chapter-year">{active.era}</span>
            <span className="lanes-detail-name">{active.name}</span>
            <span className="chapter-sub">{active.dynasty} · {active.state}</span>
          </div>
          <button className="auth-btn primary" onClick={() => onSelect(active)}>Show on map</button>
        </div>
      )}
    </div>
  );
}
