import type { Monument, MonumentStatus } from "../data/monuments";
import { cloudinaryResize } from "../lib/cloudinary";

interface MyPlacesPanelProps {
  monuments: Monument[];
  statuses: Record<string, MonumentStatus>;
  onSelect: (m: Monument) => void;
  onRemove: (monumentId: string) => void;
  onClose: () => void;
}

interface PlacesSectionProps {
  title: string;
  kind: "visited" | "want";
  items: Monument[];
  emptyText: string;
  onSelect: (m: Monument) => void;
  onRemove: (monumentId: string) => void;
}

function PlacesSection({ title, kind, items, emptyText, onSelect, onRemove }: PlacesSectionProps) {
  return (
    <section className="places-section">
      <h3 className={`places-section-title ${kind}`}>
        <span className="status-dot" aria-hidden="true" />
        {title}
        <span className="places-count">{items.length}</span>
      </h3>
      {items.length === 0 ? (
        <p className="places-empty">{emptyText}</p>
      ) : (
        <ul className="places-list">
          {items.map((m) => (
            <li key={m.id} className="places-item">
              <button className="places-item-main" onClick={() => onSelect(m)}>
                {m.imageUrl ? (
                  <img
                    className="places-thumb"
                    src={cloudinaryResize(m.imageUrl, "w_96,h_96,c_fill,q_auto,f_auto")}
                    alt=""
                  />
                ) : (
                  <span className="places-thumb places-thumb-placeholder" aria-hidden="true" />
                )}
                <span className="places-item-text">
                  <span className="places-item-name">{m.name}</span>
                  <span className="places-item-meta">
                    {m.state} &middot; {m.era}
                  </span>
                </span>
              </button>
              <button
                className="places-item-remove"
                onClick={() => onRemove(m.id)}
                aria-label={`Remove ${m.name} from this list`}
                title="Remove from list"
              >
                &times;
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function MyPlacesPanel({
  monuments,
  statuses,
  onSelect,
  onRemove,
  onClose,
}: MyPlacesPanelProps) {
  const visited = monuments.filter((m) => statuses[m.id] === "VISITED");
  const wantToVisit = monuments.filter((m) => statuses[m.id] === "WANT_TO_VISIT");

  return (
    <aside className="places-panel">
      <button className="side-panel-close" onClick={onClose} aria-label="Close">
        &times;
      </button>
      <h2 className="places-title">My places</h2>
      <PlacesSection
        title="Visited"
        kind="visited"
        items={visited}
        emptyText="Nothing here yet — open a monument and mark it as visited."
        onSelect={onSelect}
        onRemove={onRemove}
      />
      <PlacesSection
        title="Want to visit"
        kind="want"
        items={wantToVisit}
        emptyText="Nothing here yet — open a monument and add it to your list."
        onSelect={onSelect}
        onRemove={onRemove}
      />
    </aside>
  );
}
