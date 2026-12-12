import { TIMELINE_MODES, type TimelineMode } from "../../lib/timelineMode";

interface Props {
  mode: TimelineMode;
  onChange: (mode: TimelineMode) => void;
}

export default function TimelineModeToggle({ mode, onChange }: Props) {
  const current = TIMELINE_MODES.find((m) => m.id === mode)!;
  return (
    <div className="timeline-modebar">
      <span className="timeline-modebar-label">View as</span>
      <div className="segmented" role="radiogroup" aria-label="Timeline layout">
        {TIMELINE_MODES.map((m) => (
          <button
            key={m.id}
            role="radio"
            aria-checked={m.id === mode}
            className={m.id === mode ? "active" : ""}
            title={m.hint}
            onClick={() => onChange(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>
      <span className="timeline-modebar-hint">{current.hint}</span>
    </div>
  );
}
