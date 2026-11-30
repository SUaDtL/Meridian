import ProjectThumbnail from "./ProjectThumbnail";
import { useMemo, useState } from "react";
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
  const sorted = useMemo(
    () => [...documents].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [documents],
  );
  const matches = sorted.filter((project) =>
    `${project.title} ${project.subtitle}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  return (
    <Modal
      title="Your projects"
      eyebrow="SAVED IN THIS BROWSER"
      wide
      busy={busy}
      onClose={onClose}
    >
      <div className="project-toolbar">
        <p>Pick up where you left off.</p>
        <button className="button secondary" disabled={busy} onClick={onImport}>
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
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Find a project…"
          />
        </label>
      )}
      {inventoryStatus && matches.length > 0 && <p role="status">{inventoryStatus}</p>}
      <div className="project-list">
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
              onClick={() => setPending(project.id)}
            >
              <Trash2 size={16} />
            </button>}
          </div>
        ))}
      </div>
      {!matches.length && (
        <p className="empty-search">
          {inventoryStatus || (documents.length
            ? "No matching projects."
            : "Your workspace is empty. Start a new diagram or import a project.")}
        </p>
      )}
      {pending && (
        <div className="delete-confirm" role="alert">
          <p>
            Remove “
            {documents.find((project) => project.id === pending)?.title ||
              "Untitled diagram"}
            ” from this browser?
          </p>
          <button className="button quiet" onClick={() => setPending(null)}>
            Keep it
          </button>
          <button
            className="button danger-button" disabled={busy}
            onClick={() => {
              onRemove(pending);
              setPending(null);
            }}
          >
            Remove project
          </button>
        </div>
      )}
      <div className="project-modal-footer">
        {current?.kind !== "chart" && <button
          className="button quiet"
          disabled={!current || busy}
          onClick={() => void manageCurrent("duplicate")}
        >
          <Copy size={15} />
          Duplicate current
        </button>}
        <button
          className="button quiet"
          disabled={!current || busy}
          onClick={() => void manageCurrent("download")}
        >
          <Download size={15} />
          Download current backup
        </button>
        <span>{documents.length} saved projects</span>
      </div>
      <p className="muted-note">
        Import a backup to open it as a separate project. Diagram backups include
        Mermaid source, styles, scenes, and private presenter notes.
      </p>
      <button className="button quiet" disabled={busy} onClick={onMigration}>
        Project migration and recovery
      </button>
      <button className="button quiet" disabled={busy} onClick={onCharts}>Chart projects</button>
    </Modal>
  );
}
