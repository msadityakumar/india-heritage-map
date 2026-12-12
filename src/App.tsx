import { useState, useEffect, useCallback } from "react";
import MapView from "./components/MapView";
import SidePanel from "./components/SidePanel";
import SearchBar from "./components/SearchBar";
import FilterBar, { type Filters } from "./components/FilterBar";
import EraChapters from "./components/timeline/EraChapters";
import RegionSwimlanes from "./components/timeline/RegionSwimlanes";
import TimeScrubber from "./components/timeline/TimeScrubber";
import TimelineModeToggle from "./components/timeline/TimelineModeToggle";
import { loadTimelineMode, saveTimelineMode, type TimelineMode } from "./lib/timelineMode";
import LoginModal from "./components/LoginModal";
import MyPlacesPanel from "./components/MyPlacesPanel";
import { useAuth } from "./auth/context";
import { apiFetch } from "./lib/api";
import type { Monument, MonumentStatus } from "./data/monuments";
import "./App.css";

const EMPTY_FILTERS: Filters = { dynasty: "", era: "", state: "", list: "" };

interface PendingStatusAction {
  monumentId: string;
  status: MonumentStatus | null;
}

function App() {
  const { user, logout } = useAuth();
  const [monuments, setMonuments] = useState<Monument[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Monument | null>(null);
  const [flyTarget, setFlyTarget] = useState<Monument | null>(null);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [view, setView] = useState<"map" | "timeline">("map");
  const [timelineMode, setTimelineMode] = useState<TimelineMode>(loadTimelineMode);
  const [statuses, setStatuses] = useState<Record<string, MonumentStatus>>({});
  const [loginOpen, setLoginOpen] = useState(false);
  const [myPlacesOpen, setMyPlacesOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingStatusAction | null>(null);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL ?? ""}/api/monuments`)
      .then((res) => res.json())
      .then((data: Monument[]) => setMonuments(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Load this user's visited / want-to-visit marks; clear them on logout.
  useEffect(() => {
    if (!user) {
      setStatuses({});
      setMyPlacesOpen(false);
      setFilters((f) => (f.list ? { ...f, list: "" } : f));
      return;
    }
    apiFetch("/api/me/statuses")
      .then((res) => (res.ok ? res.json() : []))
      .then((rows: { monumentId: string; status: MonumentStatus }[]) =>
        setStatuses((prev) => {
          const next = { ...prev };
          rows.forEach((r) => { next[r.monumentId] = r.status; });
          return next;
        })
      )
      .catch(console.error);
  }, [user]);

  const applyStatus = useCallback(
    async (monumentId: string, status: MonumentStatus | null) => {
      // Optimistic update; re-asserted (or reverted) once the server answers.
      setStatuses((prev) => {
        const next = { ...prev };
        if (status) next[monumentId] = status;
        else delete next[monumentId];
        return next;
      });

      try {
        const res = status
          ? await apiFetch(`/api/monuments/${monumentId}/status`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status }),
            })
          : await apiFetch(`/api/monuments/${monumentId}/status`, { method: "DELETE" });
        if (!res.ok) throw new Error(`Status update failed (${res.status})`);
        if (status) setStatuses((prev) => ({ ...prev, [monumentId]: status }));
      } catch (err) {
        console.error(err);
        setStatuses((prev) => {
          const next = { ...prev };
          delete next[monumentId];
          return next;
        });
      }
    },
    []
  );

  const handleSetStatus = useCallback(
    (monumentId: string, status: MonumentStatus | null) => {
      if (!user) {
        setPendingAction({ monumentId, status });
        setLoginOpen(true);
        return;
      }
      applyStatus(monumentId, status);
    },
    [user, applyStatus]
  );

  function handleLoginSuccess() {
    setLoginOpen(false);
    if (pendingAction) {
      applyStatus(pendingAction.monumentId, pendingAction.status);
      setPendingAction(null);
    }
  }

  function handleLoginClose() {
    setLoginOpen(false);
    setPendingAction(null);
  }

  const filteredMonuments = monuments.filter(
    (m) =>
      (!filters.dynasty || m.dynasty === filters.dynasty) &&
      (!filters.era || m.era === filters.era) &&
      (!filters.state || m.state === filters.state) &&
      (!filters.list || statuses[m.id] === filters.list)
  );

  function handleSearchSelect(m: Monument) {
    setFilters(EMPTY_FILTERS);
    setView("map");
    setSelected(m);
    setFlyTarget(m);
  }

  function handleTimelineSelect(m: Monument) {
    setView("map");
    setSelected(m);
    setFlyTarget(m);
  }

  function handleMyPlacesSelect(m: Monument) {
    setView("map");
    setSelected(m);
    setFlyTarget(m);
  }

  function changeTimelineMode(mode: TimelineMode) {
    setTimelineMode(mode);
    saveTimelineMode(mode);
  }

  // "Map + time" is still a map, so it keeps the side panel and legend.
  const showsMap = view === "map" || timelineMode === "scrubber";

  const markedCount = Object.keys(statuses).length;

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header-title">
          <h1>Monuments of India</h1>
          <p>An interactive map of the country&rsquo;s historical and architectural heritage</p>
        </div>
        <div className="view-toggle">
          <button
            className={`view-toggle-btn ${view === "map" ? "active" : ""}`}
            onClick={() => setView("map")}
          >
            Map
          </button>
          <button
            className={`view-toggle-btn ${view === "timeline" ? "active" : ""}`}
            onClick={() => setView("timeline")}
          >
            Timeline
          </button>
        </div>
        <SearchBar monuments={monuments} onSelect={handleSearchSelect} />
        <div className="auth-controls">
          {user ? (
            <>
              <button
                className={`auth-btn ${myPlacesOpen ? "toggled" : ""}`}
                onClick={() => setMyPlacesOpen((open) => !open)}
              >
                My places
                {markedCount > 0 && <span className="places-badge">{markedCount}</span>}
              </button>
              <span className="auth-email" title={user.email}>{user.email}</span>
              <button className="auth-btn" onClick={logout}>Sign out</button>
            </>
          ) : (
            <button className="auth-btn primary" onClick={() => setLoginOpen(true)}>
              Sign in
            </button>
          )}
        </div>
      </header>
      <FilterBar
        monuments={monuments}
        filters={filters}
        showListFilter={Boolean(user)}
        onChange={setFilters}
      />
      <main className="app-main">
        {loading ? (
          <p className="loading">Loading monuments…</p>
        ) : view === "timeline" ? (
          <div className="timeline-shell">
            <TimelineModeToggle mode={timelineMode} onChange={changeTimelineMode} />
            <div className="timeline-body">
              {timelineMode === "chapters" && (
                <EraChapters monuments={filteredMonuments} onSelect={handleTimelineSelect} />
              )}
              {timelineMode === "lanes" && (
                <RegionSwimlanes monuments={filteredMonuments} onSelect={handleTimelineSelect} />
              )}
              {timelineMode === "scrubber" && (
                <TimeScrubber
                  monuments={filteredMonuments}
                  statuses={statuses}
                  onSelect={setSelected}
                  flyTarget={flyTarget}
                />
              )}
            </div>
          </div>
        ) : (
          <MapView
            monuments={filteredMonuments}
            statuses={statuses}
            onSelect={setSelected}
            flyTarget={flyTarget}
          />
        )}
        {showsMap && (
          <SidePanel
            monument={selected}
            status={selected ? statuses[selected.id] : undefined}
            onSetStatus={handleSetStatus}
            onClose={() => setSelected(null)}
          />
        )}
        {myPlacesOpen && user && (
          <MyPlacesPanel
            monuments={monuments}
            statuses={statuses}
            onSelect={handleMyPlacesSelect}
            onRemove={(id) => handleSetStatus(id, null)}
            onClose={() => setMyPlacesOpen(false)}
          />
        )}
        {view === "map" && user && !loading && (
          <div className="map-legend">
            <span className="legend-item">
              <span className="legend-dot" aria-hidden="true" /> Monument
            </span>
            <span className="legend-item">
              <span className="legend-dot legend-visited" aria-hidden="true">✓</span> Visited
            </span>
            <span className="legend-item">
              <span className="legend-dot legend-want" aria-hidden="true">★</span> Want to visit
            </span>
          </div>
        )}
      </main>
      {loginOpen && (
        <LoginModal
          prompt={pendingAction ? "Sign in to keep track of the monuments you visit." : undefined}
          onClose={handleLoginClose}
          onSuccess={handleLoginSuccess}
        />
      )}
    </div>
  );
}

export default App;
