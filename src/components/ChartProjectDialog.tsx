import { downloadBlob } from "../lib/download";
import { getTheme } from "../lib/themes";
import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Download, Redo2, Undo2 } from "lucide-react";
import Modal from "./Modal";
import ChartFigure, { describeChart } from "./ChartFigure";
import ChartDataTable, { chartHtml } from "./ChartDataTable";
import ChartFilterEditor from "./ChartFilterEditor";
import ChartAxisScale from "./ChartAxisScale";
import { AuthoringWorkerTimeout, runAuthoringWorker } from "../lib/authoring/authoring-worker";
import Worker from "../lib/authoring/chart-input.worker?worker&inline";
import { chartDataLimits, chartJsonBytes, convertChartCell, type ChartDataset, type ChartField, type ChartProject, type ChartSpec, type FieldType } from "../lib/authoring/chart-data";
import { openChartProjectEditor } from "../lib/authoring/chart-editor";
import type { ChartInput, ChartInputFormat, ColumnConfirmation, ConfirmedChartInput } from "../lib/authoring/chart-input";
import { suggestDelimiter } from "../lib/authoring/delimited-input";
import { canonicalChartNumber, type NumberLocale } from "../lib/authoring/chart-numbers";
import { parseChartProject, validateChartProject } from "../lib/authoring/chart-project";
import type { ReadyProposal } from "../lib/authoring/proposals";
import { listChartCheckpoints, saveChartCheckpoint, type ChartCheckpoint } from "../lib/persistence/chart-drafts";
import { discardGuidedCheckpoint } from "../lib/persistence/guided-drafts";
import type { ProjectSaveState } from "../lib/persistence/project-save-queue";
import { listWorkspaceProjectIds, openWorkspaceDatabase, readWorkspaceProject, writeWorkspaceProject } from "../lib/persistence/workspace-db";
import { downloadText, MAX_PROJECT_FILE_BYTES, safeFilename } from "../lib/storage";
import { cacheThumbnail } from "../lib/persistence/project-thumbnail";
import "./chart.css";

type Accepted = ReturnType<typeof validateChartProject>;
type ChartEditor = Awaited<ReturnType<typeof openChartProjectEditor>>;
type Stage = "choose" | "columns" | "mapping" | "review" | "workspace";
type Pending = { label: string; run: (signal: AbortSignal, extended: boolean) => Promise<void> };
type Mark = ChartSpec["mark"];
type MappingView = "mapping" | "preview";
const fieldTypes: FieldType[] = ["string", "number", "date", "datetime", "boolean"];
const defaultLocale: NumberLocale = { decimal: "period", grouping: "none" };
const byteCount = new Intl.NumberFormat();
const defaultFrame: ChartProject["frame"] = { theme: "porcelain", frame: "auto", padding: 32, showTitle: true, showBrand: true };
const compactMappingQuery = "(max-width: 800px)";
const category = (field: ChartField) => field.type === "string" || field.type === "date" || field.type === "boolean";
const xFields = (dataset: ChartDataset, mark: Mark) => dataset.fields.filter(field =>
  mark === "bar" ? category(field) : field.type === "number" || (mark === "line" && (field.type === "date" || field.type === "datetime")));

function mapping(dataset: ChartDataset, mark: Mark): ChartSpec {
  return {
    version: 1, mark, xField: xFields(dataset, mark)[0]?.id ?? "",
    yField: dataset.fields.find(field => field.type === "number")?.id ?? null, seriesField: null,
    aggregation: "none", ordering: mark === "line" ? "ascending" : "source",
    missing: mark === "line" ? "gap" : "exclude", nullCategory: "separate",
    duplicateX: mark === "line" ? "reject" : "keep-separate", connectMissing: false,
    xDomain: null, yDomain: null, filters: [], unitScale: { x: null, y: null },
    showClippingAnnotation: true, description: "",
  };
}

function ConversionSummary({ dataset, counts }: {
  dataset: ChartDataset;
  counts: ConfirmedChartInput["conversions"] | undefined;
}) {
  const changed = counts?.filter(item => item.invalid || item.empty).flatMap(item => {
    const field = dataset.fields.find(candidate => candidate.id === item.fieldId);
    return field ? [{ ...item, name: field.name }] : [];
  });
  if (!changed?.length) return null;
  return <section aria-label="Data conversion">
    <h3>Values converted to missing</h3>
    <ul>{changed.map(item => <li key={item.fieldId}>{item.name} · {item.invalid} invalid · {item.empty} empty</li>)}</ul>
  </section>;
}

export default function ChartProjectDialog({ onBack, onClose, onOpened, initialId, fromProjects = false }: {
  onBack: () => void; onClose: () => void; onOpened: (id: string) => void; fromProjects?: boolean; initialId?: string;
}) {
  const [stage, setStage] = useState<Stage>("choose");
  const [projects, setProjects] = useState<{ id: string; title: string }[]>([]);
  const [drafts, setDrafts] = useState<ChartCheckpoint[]>([]);
  const [checkpoint, setCheckpoint] = useState<ChartCheckpoint>();
  const [format, setFormat] = useState<ChartInputFormat>(",");
  const manualFormat = useRef(false);
  const [paste, setPaste] = useState("");
  const [file, setFile] = useState<File>();
  const dataFile = useRef<HTMLInputElement>(null);
  const [raw, setRaw] = useState<ChartInput>();
  const [columns, setColumns] = useState<ColumnConfirmation[]>([]);
  const [excludedColumns, setExcludedColumns] = useState<ReadonlySet<number>>(new Set());
  const [dataset, setDataset] = useState<ChartDataset>();
  const [conversions, setConversions] = useState<ConfirmedChartInput["conversions"]>();
  const [spec, setSpec] = useState<ChartSpec>();
  const [frame, setFrame] = useState(defaultFrame);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [candidate, setCandidate] = useState<Accepted>();
  const reviewDataset = stage === "review" ? candidate?.project.dataset : undefined;
  const datasetBytes = useMemo(() => reviewDataset && chartJsonBytes(reviewDataset), [reviewDataset]);
  const [editProposal, setEditProposal] = useState<ReadyProposal>();
  const [saveState, setSaveState] = useState<ProjectSaveState>();
  const [acceptTruncatedAxis, setAcceptTruncatedAxis] = useState(false);
  const [compactMapping, setCompactMapping] = useState(() => window.matchMedia(compactMappingQuery).matches);
  const [mappingView, setMappingView] = useState<MappingView>("mapping");
  const mappingId = useId();
  const mappingDraft = useMemo(() => ({ dataset, spec, frame, title, subtitle, acceptTruncatedAxis }),
    [dataset, spec, frame, title, subtitle, acceptTruncatedAxis]);
  const [mappingPreview, setMappingPreview] = useState<{ draft: typeof mappingDraft; value: Accepted }>();
  const currentPreview = mappingPreview?.draft === mappingDraft ? mappingPreview.value : undefined;
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [retry, setRetry] = useState<Pending>();
  const active = useRef<AbortController | null>(null);
  const chartSession = useRef<{ db: IDBDatabase; editor: ChartEditor } | null>(null);
  const editingBase = useRef<ChartProject | undefined>(undefined);
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const media = window.matchMedia(compactMappingQuery);
    const update = () => setCompactMapping(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => () => {
    active.current?.abort();
    chartSession.current?.editor.dispose();
    chartSession.current?.db.close();
  }, []);
  useEffect(() => {
    let current = true;
    void (async () => {
      const db = await openWorkspaceDatabase();
      try {
        const [ids, available] = await Promise.all([listWorkspaceProjectIds(db, "chart"), listChartCheckpoints(db)]);
        const entries = await Promise.all(ids.map(id => readWorkspaceProject(db, id, "chart")));
        if (current) {
          setProjects(entries.flatMap(entry => entry ? [{ id: entry.id, title: entry.document.title }] : []));
          setDrafts(available);
          if (initialId) openSaved(initialId);
        }
      } finally {
        db.close();
      }
    })().catch(reason => { if (current) setError(reason instanceof Error ? reason.message : "Saved charts could not be loaded."); });
    return () => { current = false; };
  }, []);

  useEffect(() => {
    if (stage !== "workspace" || !candidate || !svg.current) return;
    const controller = new AbortController();
    void cacheThumbnail("chart/" + candidate.project.id, candidate.project.updatedAt,
      new XMLSerializer().serializeToString(svg.current), controller.signal).catch(() => {});
    return () => controller.abort();
  }, [stage, candidate]);

  function resetNotice() { setError(""); setStatus(""); setRetry(undefined); }

  async function perform(job: Pending, extended = false) {
    if (active.current) return;
    resetNotice();
    const controller = new AbortController();
    active.current = controller;
    setBusy(job.label);
    try {
      await job.run(controller.signal, extended);
    } catch (reason) {
      if (controller.signal.aborted) return;
      setError(reason instanceof Error ? reason.message : "The chart could not be prepared.");
      if (reason instanceof AuthoringWorkerTimeout && !extended) setRetry(job);
    } finally {
      if (active.current === controller) active.current = null;
      if (!controller.signal.aborted) setBusy("");
    }
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.currentTarget.files?.[0];
    setFile(selected);
    if (selected) setPaste("");
    resetNotice();
    if (!selected) return;
    const name = selected.name.toLowerCase();
    if (name.endsWith(".json") || name.endsWith(".tsv")) {
      manualFormat.current = false;
      setFormat(name.endsWith(".json") ? "json" : "\t");
    } else if (!manualFormat.current || (name.endsWith(".csv") && format === "json")) {
      manualFormat.current = false;
      setFormat(",");
    }
  }

  function readData() {
    const input = file ?? new Blob([paste]);
    if (!input.size) return;
    void perform({ label: "Reading chart data", async run(signal, extended) {
      if (input.size > chartDataLimits.bytes) throw new Error("Choose a file no larger than 2,000,000 bytes.");
      const bytes = await input.arrayBuffer();
      const data = await runAuthoringWorker<ChartInput>(() => new Worker(), { action: "read", bytes, format }, signal, "Reading the data", extended);
      signal.throwIfAborted();
      setFile(undefined);
      setPaste("");
      manualFormat.current = false;
      setRaw(data);
      setColumns(data.headings.map(name => ({ name, type: "string", unit: "", emptyIsNull: false })));
      setExcludedColumns(new Set());
      setStage("columns");
    } });
  }

  function confirmColumns() {
    if (!raw) return;
    const choices = columns.map((column, index) => excludedColumns.has(index) ? null : column);
    void perform({ label: "Checking the typed data", async run(signal, extended) {
      const typed = await runAuthoringWorker<ConfirmedChartInput>(() => new Worker(), { action: "confirm", input: raw, columns: choices },
        signal, "Checking the typed data", extended);
      signal.throwIfAborted();
      setColumns(choices.filter(column => column !== null));
      setDataset(typed.dataset);
      setConversions(typed.conversions);
      setSpec(mapping(typed.dataset, "bar"));
      setCheckpoint(undefined);
      setRaw(undefined);
      setMappingPreview(undefined);
      setMappingView("mapping");
      setStage("mapping");
    } });
  }

  function review(inMapping = false) {
    if (!dataset || !spec) return;
    void perform({ label: "Checking the chart preview", async run(signal) {
      let yDomain: string[] | null = null;
      let xDomain: string[] | null = null;
      if (spec.xDomain) {
        const field = dataset.fields.find(item => item.id === spec.xField);
        if (!field || !["number", "date", "datetime"].includes(field.type)) throw new Error("Choose a numeric or time field for the custom X range.");
        try { xDomain = spec.xDomain.map(value => convertChartCell(value, field.type) as string); }
        catch { throw new Error("Enter two valid limits for the selected X field."); }
      }
      if (spec.yDomain) {
        try { yDomain = spec.yDomain.map(canonicalChartNumber); }
        catch { throw new Error("Enter two valid decimals for the custom Y range."); }
      }
      if (spec.mark === "bar" && yDomain && (Number(yDomain[0]) > 0 || Number(yDomain[1]) < 0) && !acceptTruncatedAxis) {
        throw new Error("Accept the truncated bar axis before previewing a range that excludes zero.");
      }
      const edit = { title: title.trim() || "Untitled chart", subtitle, chartSpec: { ...spec, xDomain, yDomain }, frame };
      const session = chartSession.current;
      let value: Accepted;
      if (session && editingBase.current) {
        const prepared = await session.editor.prepare(edit, editingBase.current);
        signal.throwIfAborted();
        if (!inMapping) setEditProposal(prepared.proposal);
        value = prepared.next;
      } else {
        value = validateChartProject({ schema: "meridian-chart/v1", documentKind: "chart",
          id: crypto.randomUUID(), revision: 0, updatedAt: new Date().toISOString(), dataset, ...edit });
      }
      if (inMapping) { setMappingPreview({ draft: mappingDraft, value }); return; }
      setMappingPreview(undefined);
      setMappingView("mapping");
      setCandidate(value);
      setStage("review");
    } });
  }

  async function startSession(db: IDBDatabase, id: string, signal: AbortSignal) {
    const editor = await openChartProjectEditor(db, id, setSaveState);
    if (signal.aborted) {
      editor.dispose();
      signal.throwIfAborted();
    }
    const previous = chartSession.current;
    previous?.editor.dispose();
    if (previous && previous.db !== db) previous.db.close();
    chartSession.current = { db, editor };
    onOpened(id);
    setSaveState(editor.saveState());
    setCandidate(editor.snapshot());
    setStage("workspace");
  }

  async function saveAccepted(accepted: Accepted, signal: AbortSignal, imported = false) {
    const db = await openWorkspaceDatabase();
    try {
      signal.throwIfAborted();
      await writeWorkspaceProject(db, accepted.project, null, undefined, imported ? { kind: "import" } : undefined);
      await startSession(db, accepted.project.id, signal);
    } catch (reason) {
      db.close();
      throw reason;
    }
  }

  function create() {
    if (candidate) void perform({ label: "Saving the chart", async run(signal) {
      await saveAccepted(candidate, signal);
      if (checkpoint) {
        try {
          const db = await openWorkspaceDatabase();
          try { await discardGuidedCheckpoint(db, checkpoint); } finally { db.close(); }
        } catch {
          setStatus("Chart saved. Its draft could not be cleared.");
        }
      }
    } });
  }

  function saveDraft() {
    if (!dataset) return;
    void perform({ label: "Saving the chart draft", async run(signal) {
      const db = await openWorkspaceDatabase();
      try {
        signal.throwIfAborted();
        const record = await saveChartCheckpoint(db, {
          title, subtitle, dataset, chartSpec: spec?.xField ? spec : null,
          delimiter: format === "\t" ? "tab" : format === ";" ? "semicolon" : "comma",
          conversions: dataset.fields.map((field, index) => ({
            fieldId: field.id, emptyToNull: columns[index]?.emptyIsNull ?? false,
            ...(field.type === "number" ? columns[index]?.numeric ?? defaultLocale : defaultLocale),
            invalid: columns[index]?.invalidToNull ? "null" : "block",
          })),
        }, checkpoint);
        setDrafts(previous => [record, ...previous.filter(item => item.id !== record.id)]);
        setCheckpoint(record);
        setStatus("Typed data and mapping draft saved in this browser.");
      } finally { db.close(); }
    } });
  }

  function resume(draft: ChartCheckpoint) {
    resetNotice();
    const { dataset, chartSpec, title, subtitle, delimiter, conversions } = draft.payload;
    setCheckpoint(draft);
    setTitle(title);
    setSubtitle(subtitle);
    setFormat(delimiter === "tab" ? "\t" : delimiter === "semicolon" ? ";" : ",");
    setDataset(dataset);
    setConversions(undefined);
    setSpec(chartSpec ?? mapping(dataset, "bar"));
    setFrame(defaultFrame);
    setAcceptTruncatedAxis(false);
    setColumns(dataset.fields.map(({ id, name, type, unit }) => {
      const conversion = conversions.find(item => item.fieldId === id);
      return { name, type, unit, emptyIsNull: conversion?.emptyToNull ?? false,
        invalidToNull: conversion?.invalid === "null",
        numeric: conversion ? { decimal: conversion.decimal, grouping: conversion.grouping } : undefined };
    }));
    setStage("mapping");
  }

  function discard(draft: ChartCheckpoint) {
    void perform({ label: "Discarding the chart draft", async run(signal) {
      const db = await openWorkspaceDatabase();
      try {
        signal.throwIfAborted();
        await discardGuidedCheckpoint(db, draft);
        setDrafts(previous => previous.filter(item => item.id !== draft.id));
        if (checkpoint?.id === draft.id) setCheckpoint(undefined);
        setStatus("Chart draft discarded.");
      } finally { db.close(); }
    } });
  }

  function openSaved(id: string) {
    void perform({ label: "Opening the saved chart", async run(signal) {
      const db = await openWorkspaceDatabase();
      try {
        await startSession(db, id, signal);
      } catch (reason) {
        db.close();
        throw reason;
      }
    } });
  }


  function editSaved() {
    const current = chartSession.current?.editor.snapshot().project;
    if (!current) return;
    editingBase.current = current;
    resetNotice();
    setDataset(current.dataset);
    setSpec(current.chartSpec);
    setTitle(current.title);
    setSubtitle(current.subtitle);
    setFrame(current.frame);
    setAcceptTruncatedAxis(current.chartSpec.yDomain !== null);
    setMappingPreview(undefined);
    setMappingView("mapping");
    setStage("mapping");
  }

  function saveSeparateChart() {
    const snapshot = chartSession.current?.editor.snapshot();
    if (!snapshot) return;
    void perform({ label: "Saving the chart", async run(signal) {
      const project = { ...snapshot.project, id: crypto.randomUUID(), revision: 0, updatedAt: new Date().toISOString() };
      await saveAccepted({ ...snapshot, project }, signal);
      setStatus("Saved as a separate chart project.");
    } });
  }

  function returnToSaved() {
    const current = chartSession.current?.editor.snapshot();
    if (!current) return;
    editingBase.current = undefined;
    resetNotice();
    setCandidate(current);
    setEditProposal(undefined);
    setStage("workspace");
  }

  function applyEdit() {
    const editor = chartSession.current?.editor;
    if (!editor || !editProposal) return;
    void perform({ label: "Applying chart changes", async run(signal) {
      signal.throwIfAborted();
      const result = await editor.apply(editProposal);
      if (result === "applied" || result === "unchanged") returnToSaved();
      else throw new Error(result === "stale" ? "The chart changed. Reopen its mapping before previewing changes." : "The chart could not reserve Undo for this edit.");
    } });
  }

  function changeHistory(action: "undo" | "redo") {
    const editor = chartSession.current?.editor;
    if (!editor) return;
    void perform({ label: action === "undo" ? "Undoing chart changes" : "Redoing chart changes", async run() {
      if (editor[action]()) setCandidate(editor.snapshot());
    } });
  }

  function closeChart() {
    const editor = chartSession.current?.editor;
    if (!editor || editor.saveState().phase === "saved") { onClose(); return; }
    void perform({ label: "Saving before closing", async run() {
      await editor.flush();
      if (editor.saveState().phase === "saved") onClose();
      else throw new Error("Your changes are still open. Download the chart project before closing.");
    } });
  }

  function importSaved(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!selected) return;
    void perform({ label: "Checking the chart project", async run(signal) {
      if (selected.size > chartDataLimits.bytes) throw new Error("Choose a project file no larger than 2,000,000 bytes.");
      const text = new TextDecoder("utf-8", { fatal: true }).decode(await selected.arrayBuffer());
      signal.throwIfAborted();
      const imported = parseChartProject(text);
      const project = { ...imported.project, id: crypto.randomUUID(), revision: 0, updatedAt: new Date().toISOString() };
      await saveAccepted({ ...imported, project }, signal, true);
    } });
  }

  function download(kind: "json" | "svg" | "html" | "pdf" | "pptx") {
    if (!candidate || !svg.current) return;
    const { project, projection } = candidate;
    const name = safeFilename(project.title);
    if (kind === "json") return downloadText(JSON.stringify(project), `${name}.meridian.json`);
    const serialized = new XMLSerializer().serializeToString(svg.current);
    if (kind === "svg") return downloadText(serialized, `${name}.svg`, "image/svg+xml;charset=utf-8");
    const { description } = describeChart(project, projection);
    if (kind === "pdf" || kind === "pptx") {
      void perform({ label: "Preparing chart download", async run(signal) {
        const { briefingFile } = await import("../lib/briefing-export");
        const file = await briefingFile(kind, project.title, [{ title: description, svg: () => serialized }],
          getTheme(project.frame.theme).canvas, undefined, signal);
        signal.throwIfAborted(); downloadBlob(file, name + "." + kind);
      } });
      return;
    }
    void perform({ label: "Preparing accessible HTML", async run(signal) {
      const html = await chartHtml(project.title, serialized, description, projection);
      signal.throwIfAborted();
      downloadText(html, `${name}.html`, "text/html;charset=utf-8");
    } });
  }

  const editing = !!editingBase.current;
  const canPreview = !!spec?.xField && (!!spec.yField || spec.aggregation === "countRows");
  const blocked = ["Saving the chart", "Saving the chart draft", "Discarding the chart draft", "Checking the chart project", "Applying chart changes", "Saving before closing"].includes(busy);
  const step = {
    choose: null, columns: "Chart columns", mapping: "Map fields",
    review: "Review chart", workspace: candidate?.project.title || "Chart",
  }[stage];
  const changeColumn = (index: number, change: Partial<ColumnConfirmation>) => setColumns(previous =>
    previous.map((column, position) => position === index ? { ...column, ...change } : column));
  const closeToLimit = datasetBytes !== undefined && (datasetBytes >= chartDataLimits.datasetBytes * .9
    || (candidate?.projectBytes ?? 0) >= MAX_PROJECT_FILE_BYTES * .9);
  const feedback = <>
    {busy && <p role="status">{busy}…</p>}
    {status && <p role="status">{status}</p>}
    {error && <p role="alert">{error}</p>}
    {retry && <button className="button secondary" onClick={() => void perform(retry, true)}>Retry with more time</button>}
  </>;
  const actions = stage === "choose" ? (
    <div className="review-actions">
      <button className="button quiet" type="button" disabled={!!busy} onClick={onBack}>Back</button>
      <button className="button primary" type="submit" form={mappingId} disabled={(!file && !paste.trim()) || !!busy}>Read data</button>
    </div>
  ) : stage === "columns" && raw ? (
    <div className="review-actions">
      <button className="button quiet" type="button" disabled={!!busy} onClick={() => { setStage("choose"); setRaw(undefined); resetNotice(); }}>Choose another file</button>
      <button className="button primary" type="submit" form={mappingId} disabled={!!busy || excludedColumns.size === columns.length}>Confirm columns</button>
    </div>
  ) : stage === "mapping" && (!compactMapping || mappingView === "mapping") ? (
    <div className="review-actions">
      {editing ? <button className="button quiet" type="button" disabled={!!busy} onClick={returnToSaved}>Cancel chart changes</button> : <>
        <button className="button quiet" type="button" disabled={!!busy} onClick={() => { setStage("choose"); resetNotice(); }}>Choose different data</button>
        <button className="button secondary" type="button" disabled={!!busy} onClick={saveDraft}>Save data draft</button>
      </>}
      <button className="button primary" type="submit" form={mappingId} disabled={!!busy || !canPreview}>Review chart</button>
    </div>
  ) : stage === "review" && candidate ? (
    <div className="review-actions">
      <button className="button quiet" disabled={!!busy} onClick={() => { setStage("mapping"); resetNotice(); }}>Back to mapping</button>
      <button className="button primary" disabled={!!busy} onClick={editing ? applyEdit : create}>{editing ? "Apply chart changes" : "Create chart project"}</button>
    </div>
  ) : null;

  return <Modal title={fromProjects ? "Chart projects" : "Chart values"} step={step} wide busy={blocked} onClose={closeChart}
    footer={actions && <>{feedback}{actions}</>}>
    {stage === "choose" && <>
      {drafts.length > 0 && <ul className="project-list">
        {drafts.map(draft => <li className="project-row" key={draft.id}>
          <button className="project-open" disabled={!!busy} onClick={() => resume(draft)}><strong>Resume {draft.payload.title || "untitled chart"}</strong></button>
          <button className="button quiet" disabled={!!busy} onClick={() => discard(draft)} aria-label={`Discard draft ${draft.payload.title || "untitled chart"}`}>Discard draft</button>
        </li>)}
      </ul>}
      {projects.length > 0 && <ul className="project-list">
        {projects.map(project => <li className="project-row" key={project.id}>
          <button className="project-open" disabled={!!busy} onClick={() => openSaved(project.id)}><strong>{project.title}</strong></button>
        </li>)}
      </ul>}
      <form id={mappingId} className="heading-form chart-input" onSubmit={event => { event.preventDefault(); readData(); }}>
        <label>Paste chart data<textarea rows={4} value={paste} disabled={!!busy} onChange={event => {
          const text = event.target.value;
          setPaste(text);
          setFile(undefined);
          if (dataFile.current) dataFile.current.value = "";
          if (!manualFormat.current) {
            const records = /^\s*\[\s*(?:\{|\])/.test(text.slice(0, 256));
            setFormat(records ? "json" : suggestDelimiter(text) ?? ",");
          }
          resetNotice();
        }} /></label>
        <label>Chart data file<input ref={dataFile} type="file" accept=".csv,.txt,.tsv,.json,text/plain,text/csv,application/json" disabled={!!busy} onChange={chooseFile} /></label>
        <label>Data format<select value={format} disabled={!!busy} onChange={event => {
          manualFormat.current = true;
          setFormat(event.target.value as ChartInputFormat);
          resetNotice();
        }}>
          <option value=",">Comma-separated</option><option value={"\t"}>Tab-separated</option><option value=";">Semicolon-separated</option><option value="json">JSON records</option>
        </select></label>
      </form>
      <label className="chart-import">Import a Meridian chart project<input type="file" accept=".json,application/json" disabled={!!busy} onChange={importSaved} /></label>
    </>}
    {stage === "columns" && raw && <form id={mappingId} className="heading-form" onSubmit={event => { event.preventDefault(); confirmColumns(); }}>
      <p>{raw.rows.length.toLocaleString()} rows · {columns.length - excludedColumns.size} of {columns.length} columns kept</p>
      <div className="chart-columns">
        {columns.map((column, index) => <fieldset key={index} disabled={!!busy}>
          <legend>{raw.headings[index] || `Column ${index + 1}`}</legend>
          <label className="chart-option">
            <input type="checkbox" checked={!excludedColumns.has(index)} onChange={event => {
              const include = event.target.checked;
              setExcludedColumns(previous => {
                const next = new Set(previous);
                if (include) next.delete(index);
                else next.add(index);
                return next;
              });
              resetNotice();
            }} />Keep this column
          </label>
          {!excludedColumns.has(index) && <>
            <p className="muted-note">First row: {String(raw.rows[0]?.cells[index] ?? "Missing")}</p>
            <label>Name<input value={column.name} maxLength={200} onChange={event => changeColumn(index, { name: event.target.value })} /></label>
            <label>Type<select value={column.type} onChange={event => changeColumn(index, { type: event.target.value as FieldType })}>
              {fieldTypes.map(type => <option key={type} value={type}>{({ string: "Text", number: "Number", date: "Date", datetime: "Timestamp", boolean: "Boolean" })[type]}</option>)}
            </select></label>
            <label>Unit<input value={column.unit} maxLength={80} onChange={event => changeColumn(index, { unit: event.target.value })} /></label>
            {column.type === "number" && raw.format !== "json" && <>
              <label>Decimal separator<select value={column.numeric?.decimal ?? defaultLocale.decimal} onChange={event => {
                const decimal = event.target.value as NumberLocale["decimal"];
                const previous = column.numeric?.grouping ?? defaultLocale.grouping;
                changeColumn(index, { numeric: { decimal, grouping: previous === decimal ? "none" : previous } });
              }}><option value="period">Period</option><option value="comma">Comma</option></select></label>
              <label>Thousands separator<select value={column.numeric?.grouping ?? defaultLocale.grouping} onChange={event => {
                changeColumn(index, { numeric: { decimal: column.numeric?.decimal ?? defaultLocale.decimal, grouping: event.target.value as NumberLocale["grouping"] } });
              }}>
                <option value="none">None</option>
                <option value="period" disabled={(column.numeric?.decimal ?? defaultLocale.decimal) === "period"}>Period</option>
                <option value="comma" disabled={column.numeric?.decimal === "comma"}>Comma</option>
                <option value="space">Space</option>
              </select></label>
            </>}
            <label className="chart-option"><input type="checkbox" checked={column.emptyIsNull} onChange={event => changeColumn(index, { emptyIsNull: event.target.checked })} />Treat empty fields as missing</label>
            <label>Invalid values<select value={column.invalidToNull ? "null" : "block"}
              onChange={event => changeColumn(index, { invalidToNull: event.target.value === "null" })}>
              <option value="block">Require valid values</option><option value="null">Convert invalid nonempty values to missing</option>
            </select></label>
          </>}
        </fieldset>)}
      </div>
      <p className="muted-note">Meridian keeps the confirmed typed data. It discards the input file bytes.</p>
    </form>}
    {stage === "mapping" && dataset && spec && <div className="chart-mapping-workspace" data-preview={!!mappingPreview}>
      {compactMapping && <div className="chart-mapping-tabs" role="tablist" aria-label="Chart mapping views" onKeyDown={event => {
        const view = event.key === "Home" ? "mapping" : event.key === "End" ? "preview"
          : ["ArrowLeft", "ArrowRight"].includes(event.key) ? (mappingView === "mapping" ? "preview" : "mapping") : null;
        if (!view || busy) return;
        event.preventDefault();
        setMappingView(view);
        event.currentTarget.querySelector<HTMLButtonElement>(`[data-view="${view}"]`)?.focus();
      }}>
        {(["mapping", "preview"] as const).map(view => <button key={view} type="button" className="button quiet"
          id={`${mappingId}-tab-${view}`} data-view={view} role="tab" aria-selected={mappingView === view}
          tabIndex={mappingView === view ? 0 : -1} aria-controls={`${mappingId}-panel-${view}`} disabled={!!busy}
          onClick={() => setMappingView(view)}>{view === "mapping" ? "Mapping" : "Preview"}</button>)}
      </div>}
      <div className="chart-mapping-form" id={`${mappingId}-panel-mapping`}
        role={compactMapping ? "tabpanel" : undefined} aria-labelledby={compactMapping ? `${mappingId}-tab-mapping` : undefined}
        hidden={compactMapping && mappingView !== "mapping"}>
        <form id={mappingId} className="heading-form" onSubmit={event => { event.preventDefault(); review(); }}>
          <fieldset className="chart-mapping-controls" disabled={!!busy}>
            <ConversionSummary dataset={dataset} counts={conversions} />
            {!conversions && !editing && columns.some(column => column.invalidToNull) && <p>
              The restored draft uses the reviewed missing-value rules. Original conversion counts are available during file import.
            </p>}
            <div className="chart-map">
              <label>Title<input maxLength={120} value={title} onChange={event => setTitle(event.target.value)} /></label>
              <label>Subtitle<input maxLength={240} value={subtitle} onChange={event => setSubtitle(event.target.value)} /></label>
              <label>Chart type<select value={spec.mark} onChange={event => setSpec({ ...mapping(dataset, event.target.value as Mark), filters: spec.filters })}>
                <option value="bar">Bar</option><option value="line">Line</option><option value="scatter">Scatter</option>
              </select></label>
              <label>X field<select value={spec.xField} onChange={event => setSpec({ ...spec, xField: event.target.value,
                xDomain: null, unitScale: { ...spec.unitScale, x: null } })}>
                <option value="">Choose a field</option>{xFields(dataset, spec.mark).map(field => <option key={field.id} value={field.id}>{field.name}</option>)}
              </select></label>
              <label>Y field<select disabled={spec.aggregation === "countRows"} value={spec.yField ?? ""} onChange={event => setSpec({ ...spec, yField: event.target.value || null })}>
                <option value="">Choose a numeric field</option>{dataset.fields.filter(field => field.type === "number").map(field => <option key={field.id} value={field.id}>{field.name}</option>)}
              </select></label>
              <label>Series field<select value={spec.seriesField ?? ""} onChange={event => setSpec({ ...spec, seriesField: event.target.value || null })}>
                <option value="">One series</option>{dataset.fields.filter(category).map(field => <option key={field.id} value={field.id}>{field.name}</option>)}
              </select></label>
              {spec.mark !== "scatter" && <label>Aggregation<select value={spec.aggregation} onChange={event => {
                const aggregation = event.target.value as ChartSpec["aggregation"];
                const counting = aggregation === "countRows" || aggregation === "countValues";
                setSpec({ ...spec, aggregation, unitScale: counting ? { ...spec.unitScale, y: null } : spec.unitScale,
                  duplicateX: aggregation !== "none" ? "aggregate" : spec.mark === "bar" ? "keep-separate" : "reject",
                  yField: aggregation === "countRows" ? null : spec.yField ?? dataset.fields.find(field => field.type === "number")?.id ?? null });
              }}>
                <option value="none">None</option><option value="sum">Sum</option><option value="mean">Mean</option>
                <option value="min">Minimum</option><option value="max">Maximum</option><option value="countRows">Count rows</option><option value="countValues">Count present values</option>
              </select></label>}
            </div>
            <details className="chart-frame">
              <summary>Theme and frame</summary>
              <div className="chart-map">
              <label>Chart theme<select value={frame.theme} onChange={event => setFrame({ ...frame, theme: event.target.value as ChartProject["frame"]["theme"] })}>
                {(["porcelain", "obsidian", "blueprint", "ember", "dusk", "moss"] as const).map(theme =>
                  <option key={theme} value={theme}>{theme[0].toUpperCase() + theme.slice(1)}</option>)}
              </select></label>
              <label>Frame ratio<select value={frame.frame} onChange={event => setFrame({ ...frame, frame: event.target.value as ChartProject["frame"]["frame"] })}>
                <option value="auto">Automatic</option><option value="16:9">16:9</option><option value="4:3">4:3</option><option value="1:1">Square</option>
              </select></label>
              <label>Frame padding<input type="number" min={0} max={240} value={Number.isFinite(frame.padding) ? frame.padding : ""}
                onChange={event => setFrame({ ...frame, padding: event.target.valueAsNumber })} /></label>
            </div>
            <label className="check-label"><input type="checkbox" checked={frame.showTitle} onChange={event => setFrame({ ...frame, showTitle: event.target.checked })} />Show the title and subtitle</label>
            <label className="check-label"><input type="checkbox" checked={frame.showBrand} onChange={event => setFrame({ ...frame, showBrand: event.target.checked })} />Show the Meridian signature</label>
            </details>
            {spec.mark !== "bar" && spec.xField && <>
              <label className="check-label"><input type="checkbox" checked={spec.xDomain !== null} onChange={event =>
                setSpec({ ...spec, xDomain: event.target.checked ? ["", ""] : null })} />Set a custom X range</label>
              {spec.xDomain && <div className="chart-map">
                {["X minimum", "X maximum"].map((label, index) => <label key={label}>{label}
                  <input value={spec.xDomain?.[index] ?? ""} maxLength={64} onChange={event => {
                    const limits = [...spec.xDomain!];
                    limits[index] = event.target.value;
                    setSpec({ ...spec, xDomain: limits });
                  }} />
                </label>)}
              </div>}
              {dataset.fields.some(field => field.id === spec.xField && field.type === "number") &&
                <ChartAxisScale axis="X" scale={spec.unitScale.x} onChange={x => setSpec({ ...spec, unitScale: { ...spec.unitScale, x } })} />}
            </>}
            {spec.yField && spec.aggregation !== "countRows" && spec.aggregation !== "countValues" &&
              <ChartAxisScale axis="Y" scale={spec.unitScale.y} onChange={y => setSpec({ ...spec, unitScale: { ...spec.unitScale, y } })} />}
            {(spec.unitScale.x || spec.unitScale.y) && <p className="muted-note">Custom limits use the displayed units.</p>}
            <label className="check-label"><input type="checkbox" checked={spec.yDomain !== null} onChange={event => {
              setAcceptTruncatedAxis(false);
              setSpec({ ...spec, yDomain: event.target.checked ? ["", ""] : null });
            }} />Set a custom Y range</label>
            {spec.yDomain && <>
              <div className="chart-map">
                {["Y minimum", "Y maximum"].map((label, index) => <label key={label}>{label}
                  <input value={spec.yDomain?.[index] ?? ""} inputMode="decimal" maxLength={64} onChange={event => {
                    const limits = [...spec.yDomain!];
                    limits[index] = event.target.value;
                    setAcceptTruncatedAxis(false);
                    setSpec({ ...spec, yDomain: limits });
                  }} />
                </label>)}
              </div>
              {spec.mark === "bar" && <label className="check-label"><input type="checkbox" checked={acceptTruncatedAxis}
                onChange={event => setAcceptTruncatedAxis(event.target.checked)} />Accept a truncated axis if the range excludes zero</label>}
            </>}
            <ChartFilterEditor dataset={dataset} filters={spec.filters} disabled={!!busy}
              onChange={filters => setSpec({ ...spec, filters })} />
          </fieldset>
        </form>
      </div>
      <section className="chart-mapping-preview" id={`${mappingId}-panel-preview`}
        role={compactMapping ? "tabpanel" : undefined} aria-labelledby={compactMapping ? `${mappingId}-tab-preview` : undefined}
        hidden={compactMapping && mappingView !== "preview"} aria-label={compactMapping ? undefined : "Chart preview"}
        aria-busy={busy === "Checking the chart preview"}>
        {!compactMapping && mappingPreview && <h4>Chart preview</h4>}
        {currentPreview ? <><ChartFigure project={currentPreview.project} values={currentPreview.projection} />
          <p>{describeChart(currentPreview.project, currentPreview.projection).description}</p></>
          : mappingPreview && <p role="status" className="muted-note">The mapping changed.</p>}
        <div className="dialog-actions">
          {!currentPreview && <button type="button" className="button secondary" disabled={!!busy || !canPreview}
            onClick={() => review(true)}>{mappingPreview ? "Update preview" : "Show preview"}</button>}
          {!compactMapping && mappingPreview && <button type="button" className="button quiet" disabled={!!busy}
            onClick={() => setMappingPreview(undefined)}>Hide preview</button>}
          {compactMapping && currentPreview && <button type="button" className="button primary" disabled={!!busy}
            onClick={() => review()}>Review chart</button>}
        </div>
      </section>
    </div>}
    {(stage === "review" || stage === "workspace") && candidate && <>
      <ConversionSummary dataset={candidate.project.dataset} counts={conversions} />
      <ChartFigure project={candidate.project} values={candidate.projection} svgRef={svg} />
      <p>{describeChart(candidate.project, candidate.projection).description}</p>
      {datasetBytes !== undefined && <section className="chart-storage" aria-label="Chart storage">
        <p>The project saves all rows in the selected columns, even those hidden by filters.</p>
        <details open={closeToLimit}>
          <summary>Storage details</summary>
          <p>Chart data {byteCount.format(datasetBytes)} of {byteCount.format(chartDataLimits.datasetBytes)} bytes.</p>
          <p>Complete project {byteCount.format(candidate.projectBytes)} of {byteCount.format(MAX_PROJECT_FILE_BYTES)} bytes.</p>
        </details>
      </section>}
      {stage === "workspace" && <>
        <div className="chart-tools">
          <p role="status" className={saveState?.phase === "saved" ? "muted-note" : ""}>{saveState?.phase === "saved" ? "Chart saved in this browser."
          : saveState?.phase === "error" || saveState?.phase === "conflict" ? saveState.message : "Saving chart changes…"}</p>
          <button type="button" className="button secondary" disabled={!!busy} onClick={editSaved} aria-label="Edit chart mapping and frame">Edit chart</button>
          <button type="button" className="button quiet" disabled={!!busy || !chartSession.current?.editor.canUndo()} onClick={() => changeHistory("undo")} aria-label="Undo" title="Undo"><Undo2 size={16} /></button>
          <button type="button" className="button quiet" disabled={!!busy || !chartSession.current?.editor.canRedo()} onClick={() => changeHistory("redo")} aria-label="Redo" title="Redo"><Redo2 size={16} /></button>
        </div>
        {(saveState?.phase === "error" || saveState?.phase === "conflict") && <div className="dialog-actions">
          {saveState.phase === "error" && <button className="button secondary" disabled={!!busy} onClick={() => {
            void perform({ label: "Retrying chart save", async run() { await chartSession.current?.editor.retry(); } });
          }}>Retry chart save</button>}
          {saveState.phase === "conflict" && <button className="button secondary" disabled={!!busy} onClick={saveSeparateChart}>Save as a separate chart</button>}
          <button className="button quiet" disabled={!!busy} onClick={onClose}>Close chart with unsaved changes</button>
        </div>}
        <div className="chart-downloads" role="group" aria-label="Download chart">
          <span><Download size={16} />Download</span>
          <button className="button quiet" aria-label="Download chart project" onClick={() => download("json")}>Project</button>
          <button className="button quiet" aria-label="Download SVG" onClick={() => download("svg")}>SVG</button>
          <button className="button quiet" aria-label="Download PDF" disabled={!!busy} onClick={() => download("pdf")}>PDF</button>
          <button className="button quiet" aria-label="Download PowerPoint" disabled={!!busy} onClick={() => download("pptx")}>PowerPoint</button>
          <button className="button quiet" aria-label="Download accessible HTML" onClick={() => download("html")}>Accessible HTML</button>
        </div>
      </>}
      <ChartDataTable dataset={candidate.project.dataset} values={candidate.projection} />
    </>}
    {!actions && feedback}
  </Modal>;
}
