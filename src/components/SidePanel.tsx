import type { Monument, MonumentStatus } from "../data/monuments";
import { cloudinaryResize } from "../lib/cloudinary";

interface SidePanelProps {
  monument: Monument | null;
  status: MonumentStatus | undefined;
  onSetStatus: (monumentId: string, status: MonumentStatus | null) => void;
  onClose: () => void;
}

export default function SidePanel({ monument, status, onSetStatus, onClose }: SidePanelProps) {
  if (!monument) return null;

  function toggle(next: MonumentStatus) {
    if (!monument) return;
    onSetStatus(monument.id, status === next ? null : next);
  }

  return (
    <aside className="side-panel">
      <button className="side-panel-close" onClick={onClose} aria-label="Close">
        &times;
      </button>
      {monument.imageUrl && (
        <img
          className="side-panel-image"
          src={cloudinaryResize(monument.imageUrl, "w_720,h_400,c_fill,q_auto,f_auto")}
          alt={monument.name}
        />
      )}
      <div className="side-panel-body">
        <p className="side-panel-eyebrow">
          {monument.state} &middot; {monument.era}
        </p>
        <h2 className="side-panel-title">{monument.name}</h2>
        <p className="side-panel-dynasty">{monument.dynasty} dynasty</p>

        <div className="status-actions">
          <button
            className={`status-btn visited ${status === "VISITED" ? "active" : ""}`}
            onClick={() => toggle("VISITED")}
          >
            <span className="status-dot" aria-hidden="true" />
            {status === "VISITED" ? "Visited" : "Mark as visited"}
          </button>
          <button
            className={`status-btn want ${status === "WANT_TO_VISIT" ? "active" : ""}`}
            onClick={() => toggle("WANT_TO_VISIT")}
          >
            <span className="status-dot" aria-hidden="true" />
            {status === "WANT_TO_VISIT" ? "On your list" : "Want to visit"}
          </button>
        </div>

        <p className="side-panel-description">{monument.description}</p>
      </div>
    </aside>
  );
}
