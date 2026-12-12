import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { CircleAlert, LoaderCircle } from "lucide-react";
import { listStoredProjects, studioListItem, type ProjectListItem } from "./lib/persistence/project-inventory";
import Home, { StartChoices, type Builder } from "./components/Home";
import Modal from "./components/Modal";
import WorkspaceBoundary from "./components/WorkspaceBoundary";
import type { GuidedProcessDraft } from "./components/GuidedProcessDialog";
import { emptySystemsSession } from "./lib/authoring/systems-session";
import type { RelationshipTableDraft } from "./components/GuidedRelationshipTableDialog";
import { NoticeContext, NoticeMessage, type Notice } from "./components/Notice";
import { useWorkspace } from "./hooks/useWorkspace";
import {
  createDocument,
  downloadText,
  LEGACY_STORAGE_KEY,
  MAX_PROJECT_FILE_BYTES,
  normalizeSource,
  parseProject,
  safeFilename,
  serializeProject,
  STORAGE_KEY,
} from "./lib/storage";
import type { DiagramTemplate, StudioDocument } from "./types";

const V3ProjectSession = lazy(() => import("./components/V3ProjectSession"));
const Studio = lazy(() => import("./Studio"));
const ExampleGallery = lazy(() => import("./components/ExampleGallery"));
const ProjectManager = lazy(() => import("./components/ProjectManager"));
const Guide = lazy(() => import("./components/Guide"));
const WorkspaceMigrationReview = lazy(() => import("./components/WorkspaceMigrationReview"));
const GuidedProcessDialog = lazy(() => import("./components/GuidedProcessDialog"));
const GuidedSystemsDialog = lazy(() => import("./components/GuidedSystemsDialog"));
const GuidedRelationshipTableDialog = lazy(() => import("./components/GuidedRelationshipTableDialog"));
const ComponentProjectDialog = lazy(() => import("./components/ComponentProjectDialog"));
const ChartProjectDialog = lazy(() => import("./components/ChartProjectDialog"));
const OpenApiImportDialog = lazy(() => import("./components/OpenApiImportDialog"));
const TerraformImportDialog = lazy(() => import("./components/TerraformImportDialog"));
const SchemaImportDialog = lazy(() => import("./components/SchemaImportDialog"));
type Dialog = "new" | "examples" | "projects" | "guide" | "recovery" | "migration" | Builder | "guided-systems" | "saved-charts" | "terraform-file" | "schema-file" | null;
function copyTitle(title: string) {
  return `${title.slice(0, 110).replace(/[\uD800-\uDBFF]$/, '') || "Untitled diagram"} copy`;
}

const emptyRelationshipTable: RelationshipTableDraft = { title: "", text: "", delimiter: ",", header: true };
export type Notify = (
  message: string,
  tone?: "success" | "error",
  action?: { label: string; run: () => void },
) => void;

export default function App() {
  const workspace = useWorkspace();
  const [screen, setScreen] = useState<"home" | "studio" | "author">("home");
  const [dialog, setDialog] = useState<Dialog>(null);
  const [builderParent, setBuilderParent] = useState<"guided" | "new" | null>(null);
  const [guidedDraft, setGuidedDraft] = useState<GuidedProcessDraft>({ title: "", text: "" });
  const [guidedSystems, setGuidedSystems] = useState(emptySystemsSession);
  const [relationshipTable, setRelationshipTable] = useState(emptyRelationshipTable);
  const [author, setAuthor] = useState<{ id: string; command?: string }>();
  const upgrading = useRef(false);
  const [savedProjects, setSavedProjects] = useState<ProjectListItem[]>([]);
  const [inventoryError, setInventoryError] = useState("");
  const [inventoryReady, setInventoryReady] = useState(false);
  const [lastOpened, setLastOpened] = useState<string | null>(() => {
    try { return localStorage.getItem("meridian:last-opened"); } catch { return null; }
  });
  const rememberOpened = useCallback((id: string) => {
    setLastOpened(id);
    try { localStorage.setItem("meridian:last-opened", id); } catch { /* session only */ }
  }, []);
  const [chartId, setChartId] = useState<string>();
  useEffect(() => {
    if (dialog !== "projects" && (dialog || screen !== "home")) return;
    let active = true;
    const refresh = () => listStoredProjects().then(items => {
      if (active) { setSavedProjects(items); setInventoryError(""); setInventoryReady(true); }
    }).catch(() => { if (active) { setInventoryError("Some saved projects could not be listed. Reopen Projects to retry."); setInventoryReady(true); } });
    void refresh();
    window.addEventListener("focus", refresh);
    return () => { active = false; window.removeEventListener("focus", refresh); };
  }, [dialog, screen]);
  const inventory = useMemo(() => {
    const converted = new Map(savedProjects.flatMap(({ origin }) => origin?.kind === "upgrade" ? [[origin.sourceId, origin.updatedAt] as const] : []));
    // Home and Projects must agree even when the remembered item was removed.
    const preferred = lastOpened ?? workspace.activeId;
    return [...workspace.documents.filter(doc => converted.get(doc.id) !== doc.updatedAt).map(studioListItem), ...savedProjects]
      .sort((a, b) => Number(b.id === preferred) - Number(a.id === preferred) || b.updatedAt.localeCompare(a.updatedAt));
  }, [workspace.documents, workspace.activeId, savedProjects, lastOpened]);
  const openAuthor = useCallback((id: string, command?: string) => {
    rememberOpened("mermaid/" + id);
    setAuthor({ id, command });
    setScreen("author");
    setDialog(null);
  }, []);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [openModals, setOpenModals] = useState(0);
  const dismissNotice = useCallback(() => setNotice(null), []);
  const clearReceipt = useCallback(() => {
    setNotice(current => current?.tone === "success" && !current.action ? null : current);
  }, []);
  const registerModal = useCallback(() => {
    setOpenModals((count) => count + 1);
    clearReceipt();
    return () => setOpenModals((count) => Math.max(0, count - 1));
  }, [clearReceipt]);
  const [importing, setImporting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const workspaceRef = useRef(workspace);
  workspaceRef.current = workspace;
  const notify = useCallback<Notify>(
    (message, tone = "success", action) => setNotice({ message, tone, action }),
    [],
  );
  useEffect(() => {
    if (!notice) return;
    function dismissWhenIdle() {
      if (document.querySelector(".toast:focus-within, .toast:hover")) {
        timer = window.setTimeout(dismissWhenIdle, 4_800);
      } else {
        setNotice(null);
      }
    }
    let timer = window.setTimeout(
      dismissWhenIdle,
      notice.action ? 12_000 : notice.tone === "error" ? 8_000 : 4_800,
    );
    return () => window.clearTimeout(timer);
  }, [notice]);

  const open = useCallback((id: string) => {
    rememberOpened(id);
    if (id.startsWith("mermaid/")) { openAuthor(id.slice(8)); return; }
    if (id.startsWith("chart/")) { setChartId(id.slice(6)); setDialog("saved-charts"); return; }
    workspaceRef.current.open(id);
    setScreen("studio");
    setDialog(null);
  }, []);
  const goHome = useCallback(() => {
    workspaceRef.current.flush();
    clearReceipt();
    setScreen("home");
    setDialog(null);
  }, [clearReceipt]);
  const showExamples = useCallback(() => setDialog("examples"), []);
  const showProjects = useCallback(() => setDialog("projects"), []);
  const showMigration = useCallback(() => {
    workspaceRef.current.flush();
    setDialog("migration");
  }, []);
  const showNew = useCallback(() => setDialog("new"), []);
  const showGuide = useCallback(() => setDialog("guide"), []);
  const closeDialog = useCallback(() => setDialog(null), []);
  const importClick = useCallback(() => fileInput.current?.click(), []);

  const addProject = useCallback(
    (project: StudioDocument) => {
      if (workspaceRef.current.documents.length >= 50) {
        notify(
          "Your workspace holds 50 projects. Download and remove an older one to make room.",
          "error",
        );
        return false;
      }
      workspaceRef.current.add(project);
      rememberOpened(project.id);
      setScreen("studio");
      setDialog(null);
      return true;
    },
    [notify],
  );
  const createProject = useCallback(
    (template?: DiagramTemplate) => {
      addProject(createDocument(template));
    },
    [addProject],
  );
  const blankProject = useCallback(() => createProject(), [createProject]);

  const downloadProject = useCallback(() => {
    const project = workspaceRef.current.document;
    if (!project) return;
    downloadText(serializeProject(project), `${safeFilename(project.title)}.meridian.json`);
  }, []);

  async function manageCurrentProject(item: ProjectListItem, action: "download" | "duplicate") {
    try {
      if (item.kind === "diagram") {
        const project = workspaceRef.current.documents.find(doc => doc.id === item.id);
        if (!project) throw new Error("This project is no longer available. Reopen Projects to refresh the list.");
        if (action === "duplicate") {
          if (!addProject({ ...project, id: createDocument().id, title: copyTitle(project.title), updatedAt: new Date().toISOString() })) return;
        } else {
          downloadText(serializeProject(project), `${safeFilename(project.title)}.meridian.json`);
        }
      } else {
        const { openWorkspaceDatabase, readWorkspaceProject, saveWorkspaceProjectCopy } = await import("./lib/persistence/workspace-db");
        const db = await openWorkspaceDatabase();
        try {
          const id = item.id.slice(item.kind.length + 1);
          const stored = item.kind === "chart" ? await readWorkspaceProject(db, id, "chart") : await readWorkspaceProject(db, id);
          if (!stored) throw new Error("This project is no longer available. Reopen Projects to refresh the list.");
          const project = stored.document;
          if (action === "duplicate" && project.documentKind === "mermaid") {
            const copy = await saveWorkspaceProjectCopy(db, { ...project, title: copyTitle(project.title), updatedAt: new Date().toISOString() });
            openAuthor(copy.id);
          } else {
            const text = project.documentKind === "chart" ? JSON.stringify(project) : serializeProject(project);
            downloadText(text, `${safeFilename(project.title)}.meridian.json`);
          }
        } finally { db.close(); }
      }
    } catch (reason) {
      notify(reason instanceof Error ? reason.message : "The project action could not finish.", "error");
    }
  }

  const remove = useCallback(
    (id: string) => {
      const current = workspaceRef.current;
      const project = current.documents.find((value) => value.id === id);
      if (!project) return;
      current.remove(id);
      if (id === current.activeId) setScreen("home");
      notify(`Removed ${project.title || "Untitled diagram"}.`, "success", {
        label: "Undo",
        run: () => {
          if (workspaceRef.current.documents.length >= 50) {
            notify(
              "Remove another project before restoring this one.",
              "error",
            );
            return;
          }
          workspaceRef.current.restore(project);
          rememberOpened(project.id);
          setScreen("studio");
          setDialog(null);
          setNotice(null);
        },
      });
    },
    [notify, rememberOpened],
  );

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImporting(true);
    try {
      if (file.size > MAX_PROJECT_FILE_BYTES)
        throw new Error("Choose a project or Mermaid file smaller than 2 MB.");
      const text = await file.text();
      let project: StudioDocument;
      if (file.name.toLowerCase().endsWith(".json")) {
        const schema = JSON.parse(text)?.schema;
        if (schema === "meridian/v3" || schema === "meridian-chart/v1") {
          const { openWorkspaceDatabase, importWorkspaceProject, writeWorkspaceProject } = await import("./lib/persistence/workspace-db");
          const db = await openWorkspaceDatabase();
          try {
            if (schema === "meridian/v3") {
              openAuthor((await importWorkspaceProject(db, text)).id);
              notify("Imported as a separate project.");
            } else {
              const { parseChartProject } = await import("./lib/authoring/chart-project");
              const original = parseChartProject(text).project;
              const chart = { ...original, id: crypto.randomUUID(), revision: 0, updatedAt: new Date().toISOString() };
              await writeWorkspaceProject(db, chart, null, undefined, { kind: "import" });
              open("chart/" + chart.id);
            }
          } finally { db.close(); }
          return;
        }
        project = parseProject(text);
      }
      else {
        const source = normalizeSource(text);
        if (source.length > 100_000)
          throw new Error("Mermaid source is limited to 100,000 characters.");
        project = {
          ...createDocument(),
          source,
          title:
            file.name.replace(/\.(mmd|mermaid|md|txt)$/i, "").slice(0, 120) ||
            "Imported diagram",
        };
      }
      const id = createDocument().id;
      if (addProject({ ...project, id, updatedAt: new Date().toISOString() })) {
        try { localStorage.setItem("meridian:import/" + id, "1"); } catch { /* optional list annotation */ }
        notify("Imported as a separate project.");
      }
    } catch (reason) {
      notify(
        reason instanceof Error
          ? reason.message
          : "The file could not be imported.",
        "error",
      );
    } finally {
      setImporting(false);
    }
  };

  async function upgradeForAuthoring(command: string) {
    if (upgrading.current) return;
    const doc = workspaceRef.current.document;
    if (!doc) return;
    upgrading.current = true;
    setImporting(true);
    try {
      workspaceRef.current.flush();
      const existing = savedProjects.find(({ origin }) => origin?.kind === "upgrade" && origin.sourceId === doc.id && origin.updatedAt === doc.updatedAt);
      if (existing) { openAuthor(existing.id.slice(8), command); return; }
      const { inspectLegacyProject } = await import("./lib/authoring/migrate-legacy-project");
      const next = await inspectLegacyProject(doc);
      if (next.status !== "migrated") throw new Error("This diagram could not be prepared for structured editing. Check the source and try again.");
      if (workspaceRef.current.document !== doc) throw new Error("The diagram changed. Run the command again.");
      const { openWorkspaceDatabase, saveWorkspaceProjectCopy } = await import("./lib/persistence/workspace-db");
      const db = await openWorkspaceDatabase();
      try {
        const stored = await saveWorkspaceProjectCopy(db, next.document, { kind: "upgrade", sourceId: doc.id, updatedAt: doc.updatedAt });
        openAuthor(stored.id, command);
      } finally { db.close(); }
    } catch (reason) { notify(reason instanceof Error ? reason.message : "The project could not be opened.", "error"); }
    finally { upgrading.current = false; setImporting(false); }
  }

  const backupWorkspace = () => {
    try {
      const raw =
        localStorage.getItem(STORAGE_KEY) ??
        localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw === null) {
        notify("There is no saved browser workspace to download.", "error");
        return;
      }
      downloadText(raw, "meridian-workspace-recovery.json");
      notify("Original browser data downloaded without changing it.");
    } catch {
      notify(
        "Browser storage cannot be read. Download any open project to keep your current work.",
        "error",
      );
    }
  };

  function openBuilder(builder: Builder) {
    setBuilderParent(dialog === "new" || dialog === "guided" ? dialog : null);
    setDialog(builder);
  }
  const actions = {
    onBuild: openBuilder,
    onBlank: blankProject,
    onExamples: showExamples,
    onImport: importClick,
  };
  return (
    <NoticeContext.Provider
      value={{ notice, dismiss: dismissNotice, registerModal }}
    >
      <WorkspaceBoundary
        resetKey={`${screen}:${dialog}`}
        onHome={goHome}
        onDownload={downloadProject}
        hasProject={screen === "studio" && !!workspace.document}
      >
        <div className="application">
          <input
            ref={fileInput}
            type="file"
            accept=".json,.mmd,.mermaid,.md,.txt"
            onChange={importFile}
            aria-label="Import project file"
            hidden
          />
          {workspace.warning && (
            <div className="storage-banner" role="alert">
              <CircleAlert size={17} />
              <span>{workspace.warning}</span>
              {workspace.document && (
                <button onClick={downloadProject}>
                  {screen === "studio" ? "Download current project" : `Download ${workspace.document.title || "untitled diagram"}`}
                </button>
              )}
              {!workspace.autosave && (
                <button
                  onClick={
                    workspace.externalChange
                      ? () => {
                          if (workspace.reload()) {
                            setScreen("home");
                            setDialog(null);
                          }
                        }
                      : () => setDialog("recovery")
                  }
                >
                  {workspace.externalChange
                    ? "Reload workspace"
                    : "Recovery options"}
                </button>
              )}
            </div>
          )}
          {screen === "author" && author ? <Suspense fallback={<div className="app-loading" role="status">Opening diagram…</div>}>
            <V3ProjectSession key={author.id} id={author.id} initialCommand={author.command} onOpenCopy={openAuthor}
              onBack={() => { setScreen("home"); showProjects(); }} navigation={{ notify, onHome: goHome, onNew: showNew,
                onGuide: showGuide, onExamples: showExamples, onImport: importClick, onProjects: showProjects }} />
          </Suspense> : screen === "studio" && workspace.document ? (
            <Suspense
              fallback={
                <div className="app-loading" role="status">
                  <LoaderCircle size={24} className="spin" />
                  <h1>Opening diagram…</h1>
                  <button className="button quiet" onClick={goHome}>
                    Back to home
                  </button>
                </div>
              }
            >
              <Studio
                key={workspace.document.id}
                document={workspace.document}
                workspace={workspace}
                onAuthoring={upgradeForAuthoring}
                notify={notify}
                onHome={goHome}
                onNew={showNew}
                onExamples={showExamples}
                onProjects={showProjects}
                onGuide={showGuide}
                onImport={importClick}
                onDownload={downloadProject}
              />
            </Suspense>
          ) : (
            <Home
              dialogOpen={dialog !== null}
              recent={inventory}
              inventoryReady={inventoryReady}
              inventoryError={inventoryError}
              onOpen={open}
              onChoose={createProject}
              onManage={showProjects}
              onGuide={showGuide}
              {...actions}
            />
          )}
          <Suspense
            fallback={
              <div className="dialog-loading" role="status">
                <LoaderCircle className="spin" size={18} />
                Opening…
              </div>
            }
          >
            {dialog === "examples" && (
              <ExampleGallery onChoose={createProject} onClose={closeDialog} />
            )}
            {dialog === "projects" && (
              <ProjectManager
                documents={inventory}
                inventoryStatus={inventoryError || (!inventoryReady ? "Checking saved projects…" : "")}
                activeId={inventory[0]?.id ?? null}
                onOpen={open}
                onNew={showNew}
                onImport={importClick}
                onManageCurrent={manageCurrentProject}
                onRemove={remove}
                onMigration={showMigration}
                onCharts={() => { setChartId(undefined); setDialog("saved-charts"); }}
                onClose={closeDialog}
              />
            )}
            {dialog === "guide" && <Guide onClose={closeDialog} />}
            {dialog === "migration" && (
              <WorkspaceMigrationReview onClose={showProjects} onDownloadLegacy={backupWorkspace} />
            )}
            {dialog === "guided" && (
              <GuidedProcessDialog draft={guidedDraft} onDraft={setGuidedDraft} onClose={closeDialog}
                onRelationshipTable={() => openBuilder("guided-table")}
                onComponents={() => openBuilder("components")}
                onChart={() => openBuilder("guided-chart")}
                onEngineeringFile={() => openBuilder("engineering-file")}
                onCreated={(id, draftRetained) => {
                  if (draftRetained) notify("Project saved. The local draft could not be cleared.", "error");
                  setGuidedDraft({ title: "", text: "" });
                  openAuthor(id);
                }} />
            )}
            {dialog === "guided-table" && (
              <GuidedRelationshipTableDialog draft={relationshipTable} onDraft={setRelationshipTable} onClose={closeDialog}
                onProcess={() => setDialog("guided")} onSystems={() => setDialog("guided-systems")}
                onCreated={(id, draftRetained) => {
                  if (draftRetained) notify("Project saved. The local draft could not be cleared.", "error");
                  setRelationshipTable(emptyRelationshipTable);
                  openAuthor(id);
                }} />
            )}
            {dialog === "guided-systems" && <GuidedSystemsDialog session={guidedSystems} onSession={setGuidedSystems}
              onBack={() => setDialog("guided-table")} onClose={closeDialog} onCreated={(id, draftRetained) => {
                if (draftRetained) notify("Project saved. The local draft could not be cleared.", "error");
                setGuidedSystems(emptySystemsSession);
                openAuthor(id);
              }} />}
            {dialog === "components" && <ComponentProjectDialog onBack={() => setDialog(builderParent)} onClose={closeDialog}
              onCreated={id => { openAuthor(id); }} />}
            {(dialog === "guided-chart" || dialog === "saved-charts") && <ChartProjectDialog onOpened={id => rememberOpened("chart/" + id)} initialId={dialog === "saved-charts" ? chartId : undefined} fromProjects={dialog === "saved-charts"}
              onBack={() => setDialog(dialog === "saved-charts" ? "projects" : builderParent)} onClose={closeDialog} />}
            {dialog === "engineering-file" && <OpenApiImportDialog onBack={() => setDialog(builderParent)} onClose={closeDialog}
              onFormat={setDialog}
              onCreated={id => { openAuthor(id); }} />}
            {dialog === "terraform-file" && <TerraformImportDialog onFormat={setDialog} onBack={() => setDialog(builderParent)} onClose={closeDialog}
              onCreated={id => { openAuthor(id); }} />}
            {dialog === "schema-file" && <SchemaImportDialog onFormat={setDialog} onBack={() => setDialog(builderParent)} onClose={closeDialog}
              onCreated={id => { openAuthor(id); }} />}
          </Suspense>
          {dialog === "new" && (
            <Modal title="New project" onClose={closeDialog}>
              <StartChoices {...actions} />
            </Modal>
          )}
          {dialog === "recovery" && (
            <Modal
              title="Recover workspace"
              onClose={closeDialog}
            >
              <p className="modal-intro">
                The original data in this browser has been left untouched. You
                can download it for recovery, or import a previously saved
                Meridian project.
              </p>
              <div className="recovery-actions">
                <button className="button secondary" onClick={backupWorkspace}>
                  Download original browser data
                </button>
                <button className="button secondary" onClick={importClick}>
                  Import a saved project
                </button>
              </div>
              <p className="muted-note">
                If you choose to use the current workspace, it will replace the
                unreadable browser data. Download the original first if you need
                it.
              </p>
              <div className="dialog-actions">
                <button className="button quiet" onClick={closeDialog}>
                  Keep original data
                </button>
                <button
                  className="button primary"
                  onClick={() => {
                    workspace.resume();
                    closeDialog();
                  }}
                >
                  Use current workspace
                </button>
              </div>
            </Modal>
          )}
          {importing && (
            <div className="import-progress" role="status">
              <LoaderCircle className="spin" size={17} />
              {upgrading.current ? "Preparing authoring tools…" : "Importing your file…"}
            </div>
          )}
          {openModals === 0 && (
            <NoticeMessage notice={notice} onDismiss={dismissNotice} />
          )}
        </div>
      </WorkspaceBoundary>
    </NoticeContext.Provider>
  );
}
