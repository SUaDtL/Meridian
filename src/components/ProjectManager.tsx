import ProjectThumbnail from "./ProjectThumbnail";
import { useRef, useState } from "react";
import { useFocusAfterUpdate } from "../hooks/useFocusAfterUpdate";
import {
  Copy,
  Download,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import type { ProjectListItem } from "../lib/persistence/project-inventory";
import { getTheme } from "../lib/themes";
import Modal from "./Modal";

export default function ProjectManager({
  documents,
  inventoryStatus,
  activeId,
  onOpen,
  onNew,
  onImport,
  onManageCurrent,
  onRemove,
  onMigration,
  onCharts,
  onClose,
}: {
  documents: ProjectListItem[];
  inventoryStatus: string;
  activeId: string | null;
  onOpen: (id: string) => void;
  onNew: () => void;
  onImport: () => void;
  onManageCurrent: (item: ProjectListItem, action: "download" | "duplicate") => Promise<void>;
  onRemove: (id: string) => void;
  onMigration: () => void;
  onCharts: () => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const current = documents.find(project => project.id === activeId);
  async function manageCurrent(action: "download" | "duplicate") {
    if (!current || busy) return;
    setBusy(true);
    try { await onManageCurrent(current, action); }
    finally { setBusy(false); }
  }

  const [pending, setPending] = useState<string | null>(null);
  const removeTrigger = useRef<HTMLButtonElement>(null);
  const cancelRemoval = useRef<HTMLButtonElement>(null);
  const focusAfterUpdate = useFocusAfterUpdate(busy);
  const matches = documents.filter((project) =>
    `${project.title} ${project.subtitle}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <Modal
      title="Your projects"
      wide
      busy={busy}
      onClose={onClose}
    >
      <div className="project-toolbar">
        <p>{documents.length} {documents.length === 1 ? "project" : "projects"} in this browser</p>
        <button className="button secondary" disabled={busy} onClick={onImport}
          title="Import a backup to open it as a separate project">
          <Upload size={15} />
          Import
        </button>
        <button className="button primary" disabled={busy} onClick={onNew}>
          <Plus size={16} />
          New diagram
        </button>
      </div>
      {documents.length > 0 && (
        <label className="search-field">
          <Search size={16} />
          <input
            aria-label="Search projects"
            type="search" value={search}
            onChange={event => { setPending(null); setSearch(event.target.value); }}
            placeholder="Search projects"
          />
        </label>
      )}
      {inventoryStatus && matches.length > 0 && <p role="status">{inventoryStatus}</p>}
      <div className="project-list managed-projects">
        {matches.map((project) => (
          <div
            key={project.id}
            className={`project-row ${activeId === project.id ? "current" : ""}`}
          >
            <button className="project-open" disabled={busy} onClick={() => onOpen(project.id)}>
              <ProjectThumbnail project={project} />
              <span>
                <strong>{project.title || "Untitled diagram"}</strong>
                <small>
                  {project.kind === "chart" ? "Chart" : "Diagram"} · {getTheme(project.theme).name} ·{" "}
                  {new Date(project.updatedAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })}
                  {project.id === activeId ? " · Current" : ""}
                </small>
              </span>
            </button>
            {project.kind === "diagram" && <button
              className="icon-button danger" disabled={busy}
              aria-label={`Delete ${project.title || "Untitled diagram"}`}
              onClick={event => {
                removeTrigger.current = event.currentTarget;
                setPending(project.id);
                focusAfterUpdate(() => cancelRemoval.current);
              }}
            >
              <Trash2 size={16} />
            </button>}
            {pending === project.id ? (
              <div className="delete-confirm" role="alert">
                <p>Remove “{project.title || "Untitled diagram"}” from this browser?</p>
                <button className="button quiet" ref={cancelRemoval} onClick={() => {
                  setPending(null);
                  focusAfterUpdate(() => removeTrigger.current);
                }}>Cancel</button>
                <button className="button danger-button" disabled={busy} onClick={() => {
                  onRemove(project.id);
                  setPending(null);
                }}>Remove project</button>
              </div>
            ) : current?.id === project.id && (
              <div className="project-row-actions">
                {current.kind !== "chart" && (
                  <button className="button quiet" disabled={busy} onClick={() => void manageCurrent("duplicate")}>
                    <Copy size={15} />Duplicate current
                  </button>
                )}
                <button className="button quiet" disabled={busy} onClick={() => void manageCurrent("download")}>
                  <Download size={15} />Download current backup
                </button>
                <small>{current.kind === "chart"
                  ? "Backups include the full dataset, even filtered rows."
                  : "Backups include private presenter notes."}</small>
              </div>
            )}
          </div>
        ))}
      </div>
      {!matches.length && (
        <p className="empty-search">
          {inventoryStatus || (documents.length
            ? "No matching projects."
            : "No saved projects.")}
        </p>
      )}
      <div className="project-modal-footer">
        <button className="button quiet" disabled={busy} onClick={onCharts}>Chart projects</button>
        <button className="button quiet" disabled={busy} onClick={onMigration}>
          Project migration and recovery
        </button>
      </div>
    </Modal>
  );
}
