import { useMemo, useState } from "react";
import type { Monument } from "../../data/monuments";
import { ERA_BANDS, formatYear, thumb, withYears } from "../../lib/timeline";

interface Props {
  monuments: Monument[];
  onSelect: (m: Monument) => void;
}

// Direction A: the timeline scrolls down, grouped into five eras.
export default function EraChapters({ monuments, onSelect }: Props) {
  const [focus, setFocus] = useState<string | null>(null);
  const [compact, setCompact] = useState(false);

  const chapters = useMemo(() => {
    const dated = monuments.map(withYears).sort((a, b) => a.start - b.start);
    return ERA_BANDS.map((band) => {
      const items = dated.filter((m) => m.start >= band.from && m.start < band.to);
      const dynasties = [...new Set(items.map((m) => m.dynasty.split(/[/(]/)[0].trim()))];
      return { band, items, dynasties };
    });
  }, [monuments]);

  const shown = chapters.filter((c) => c.items.length > 0 && (!focus || c.band.key === focus));
  const total = shown.reduce((n, c) => n + c.items.length, 0);

  return (
    <div className="chapters">
      <div className="chapters-intro">
        <div className="chapters-intro-row">
          <p className="chapters-count">
            {total} {total === 1 ? "place" : "places"}, oldest first. Pick an era to focus on it.
          </p>
          <div className="segmented small" role="group" aria-label="Layout">
            <button className={!compact ? "active" : ""} onClick={() => setCompact(false)}>Cards</button>
            <button className={compact ? "active" : ""} onClick={() => setCompact(true)}>Compact</button>
          </div>
        </div>
        {/* Ribbon: each era's width is proportional to how many places it holds. */}
        <nav className="era-ribbon" aria-label="Eras">
          {chapters.map(({ band, items }) => (
            <button
              key={band.key}
              className={`era-chip ${focus === band.key ? "active" : ""}`}
              style={{ flexGrow: items.length }}
              disabled={items.length === 0}
              aria-pressed={focus === band.key}
              onClick={() => setFocus(focus === band.key ? null : band.key)}
            >
              <span className="era-chip-name">{band.name}</span>
              <span className="era-chip-count">{items.length}</span>
            </button>
          ))}
        </nav>
      </div>

      {shown.length === 0 && <p className="timeline-empty-msg">No monuments match the current filters.</p>}

      {shown.map(({ band, items, dynasties }) => (
        <section key={band.key} className="chapter">
          <header className="chapter-head">
            <h2>{band.name}</h2>
            <span className="chapter-range">{band.range}</span>
            <span className="chapter-meta">
              {items.length} {items.length === 1 ? "place" : "places"} · {dynasties.slice(0, 4).join(", ")}
              {dynasties.length > 4 ? "…" : ""}
            </span>
          </header>
          <div className={compact ? "chapter-list" : "chapter-grid"}>
            {items.map((m) => {
              const src = thumb(m, compact ? 120 : 400, compact ? 90 : 266);
              return (
                <button key={m.id} className={compact ? "chapter-row" : "chapter-card"} onClick={() => onSelect(m)}>
                  {src ? (
                    <img className="chapter-thumb" src={src} alt="" loading="lazy" />
                  ) : (
                    <span className="chapter-thumb placeholder" aria-hidden="true" />
                  )}
                  <span className="chapter-body">
                    <span className="chapter-year">c. {formatYear(m.start)}</span>
                    <span className="chapter-name">{m.name}</span>
                    <span className="chapter-sub">
                      {compact ? m.state : `${m.dynasty} · ${m.state}`}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
