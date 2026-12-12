import { useEffect, useMemo, useState } from "react";
import {
  Check,
  CircleAlert,
  Code2,
  Download,
  FileCode2,
  FileImage,
  FileText,
  Presentation,
  FileJson,
  Frame,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";
import type { RenderResult, StudioDocument } from "../types";
import {
  buildExportFrame,
  publicDiagramOutline,
  downloadSvg,
  exportPng,
  pngDimensions,
  type ExportFrameOptions,
} from "../lib/export";
import { downloadText, safeFilename } from "../lib/storage";
import { downloadBlob } from "../lib/download";
import { getTheme } from "../lib/themes";
import { sceneSnapshot } from "../lib/scene-snapshot";
import type { StoryScene } from "../types/storyboard";
import type { RenderTargetTable } from "../lib/authoring/project-render";
import type { BriefingFormat, BriefingPage } from "../lib/briefing-export";
import Modal from "./Modal";

type Format = BriefingFormat | "png" | "svg" | "html" | "project" | "source" | "txt";
const FORMATS = [
  ["png", FileImage, "PNG", "Still image for slides"],
  ["svg", Frame, "SVG", "Scalable vector artwork"],
  ["html", FileCode2, "HTML", "Offline animated presentation"],
  ["pdf", FileText, "PDF", "Widescreen document"],
  ["pptx", Presentation, "PowerPoint", "Widescreen slide deck"],
  ["project", FileJson, "Project", "Editable source, style + scenes"],
  ["txt", FileText, "Text outline", "Public diagram and scene descriptions"],
  ["source", Code2, "Mermaid", "Plain .mmd source"],
] as const;

export default function ExportDialog({
  document,
  result,
  stale,
  rendering,
  renderError,
  onRender,
  onEditSource,
  onDownload,
  presentation,
  onClose,
}: {
  document: Pick<StudioDocument, "title" | "subtitle" | "source" | "settings">;
  result: RenderResult | null;
  stale: boolean;
  rendering: boolean;
  renderError: string;
  onRender?: () => void;
  onEditSource: () => void;
  onDownload: () => void;
  presentation: {
    scenes?: StoryScene[];
    targets?: RenderTargetTable | null;
    download: (svg: string, options: ExportFrameOptions) => Promise<void>;
    unavailable?: string;
  };
  onClose: () => void;
}) {
  const [format, setFormat] = useState<Format>("png");
  const [target, setTarget] = useState<NonNullable<ExportFrameOptions["target"]>>("current");
  const [previewUrl, setPreviewUrl] = useState("");
  const [scope, setScope] = useState<"diagram" | "scenes">("diagram");
  const [pageIndex, setPageIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [previewError, setPreviewError] = useState("");
  const [scale, setScale] = useState(2);
  const [transparent, setTransparent] = useState(false);
  const [includeFrame, setIncludeFrame] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const briefing = format === "pdf" || format === "pptx";
  const outline = format === "txt" ? publicDiagramOutline(document, presentation.scenes) : "";
  const scenePages = briefing && scope === "scenes" && !!presentation.scenes?.length;
  const visual = briefing || format === "png" || format === "svg" || format === "html";
  const sourceIssue = /[\uD800-\uDFFF]/u.test(document.source)
    ? "This source contains an unmatched Unicode surrogate. Download the project to preserve it exactly."
    : "";
  const valid = result !== null && !stale && !renderError && !(format === "html" && presentation.unavailable);
  const frame = useMemo(
    () =>
      visual && valid && result
        ? buildExportFrame(result, document, {
            target: briefing ? "slide" : target, transparent: briefing ? false : transparent,
            includeFrame: briefing || includeFrame,
            animated: format === "html",
          })
        : null,
    [visual, valid, result, document, transparent, includeFrame, format, target],
  );
  const size = frame ? pngDimensions(frame.width, frame.height, scale) : null;
  const pages = useMemo<BriefingPage[]>(() => {
    if (!frame || !briefing) return [];
    if (!scenePages) return [{ title: document.title, description: document.subtitle, svg: () => frame.svg }];
    const template = new DOMParser().parseFromString(frame.svg, "image/svg+xml").documentElement as unknown as SVGSVGElement;
    return presentation.scenes!.map(scene => ({ title: scene.title, description: scene.publicDescription, svg: () => sceneSnapshot(template, scene, presentation.targets) }));
  }, [frame, briefing, scenePages, presentation.scenes, presentation.targets, document.title, document.subtitle]);
  const currentPage = Math.min(pageIndex, Math.max(0, pages.length - 1));
  useEffect(() => {
    setPreviewError("");
    if (!frame) { setPreviewUrl(""); return; }
    let svg: string;
    try { svg = pages[currentPage]?.svg() ?? frame.svg; }
    catch { setPreviewUrl(""); setPreviewError("The selected scene could not be prepared. Try exporting the full diagram."); return; }
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [frame, pages, currentPage]);
  const viewingScale = frame && target === "slide" ? Math.min(1280 / frame.width, 720 / frame.height)
    : frame && target === "figure" ? 640 / frame.width : 1;
  const viewingWidth = frame ? Math.round(frame.width * viewingScale).toLocaleString() : "";
  const sceneCount = presentation.scenes?.length ?? 0;
  const sizes = (result?.elements ?? []).flatMap(element => element.appearance?.labelSizeInDiagram ? [element.appearance.labelSizeInDiagram] : []);
  const smallest = frame && sizes.length ? Math.min(...sizes) * frame.diagramScale * viewingScale : null;
  const occupancy = frame && result ? Math.min(result.width * frame.diagramScale / frame.width, result.height * frame.diagramScale / frame.height) : 1;
  const filename = safeFilename(document.title);
  const download = async () => {
    setBusy(true);
    setProgress(0);
    setError("");
    setSuccess("");
    try {
      if (format === "project") {
        onDownload();
        setSuccess("Project downloaded.");
      } else if (format === "txt") {
        downloadText(outline, `${filename}.txt`, "text/plain;charset=utf-8");
        setSuccess("Public text outline downloaded.");
      } else if (format === "source") {
        if (sourceIssue) throw new Error(sourceIssue);
        downloadText(
          document.source,
          `${filename}.mmd`,
          "text/plain;charset=utf-8",
        );
        setSuccess("Mermaid source downloaded.");
      } else if (!frame)
        throw new Error(
          "Render the current diagram successfully before exporting it.",
        );
      else if (format === "pdf" || format === "pptx") {
        const { briefingFile } = await import("../lib/briefing-export");
        const file = await briefingFile(format, document.title, pages, getTheme(document.settings.theme).canvas, setProgress);
        downloadBlob(file, filename + "." + format);
        setSuccess(`${format === "pdf" ? "PDF" : "PowerPoint deck"} downloaded.`);
      } else if (format === "svg") {
        downloadSvg(frame.svg, `${filename}.svg`);
        setSuccess("SVG downloaded.");
      } else if (format === "html") {
        await presentation.download(frame.svg, { target, transparent, includeFrame });
        setSuccess("Offline HTML presentation downloaded.");
      } else {
        const pixels = await exportPng(frame.svg, `${filename}.png`, scale);
        setSuccess(
          `PNG downloaded at ${pixels.width.toLocaleString()} × ${pixels.height.toLocaleString()} pixels.`,
        );
      }
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Export could not finish. Try SVG or a lower PNG resolution.",
      );
    } finally {
      setBusy(false);
    }
  };
  const extension = format === "project" ? "meridian.json" : format === "source" ? "mmd" : format;
  const downloadLabel = format === "project" ? "project" : format === "source" ? "Mermaid"
    : format === "txt" ? "text outline" : format.toUpperCase();
  const unavailable = (visual && (!valid || !!previewError)) || (format === "source" && !!sourceIssue)
    || (format === "txt" && !outline);
  const sizeLimited = size && frame && (size.width < Math.floor(frame.width * scale)
    || size.height < Math.floor(frame.height * scale));
  return (
    <Modal
      title="Export diagram"
      wide
      onClose={onClose}
      busy={busy}
      footer={<>
        {error && <p className="inline-error" role="alert"><CircleAlert size={16} />{error}</p>}
        {success && <span className="sr-only" role="status">{success}</span>}
        <div className="export-bottom">
          <div className="export-info">
            <span title={`${filename}.${extension}`}>{filename}.{extension}</span>
            {format === "png" && size && <strong aria-live="polite">
              {size.width.toLocaleString()} × {size.height.toLocaleString()} px
            </strong>}
            {format === "html" && sceneCount > 0 && <strong>{sceneCount} {sceneCount === 1 ? "scene" : "scenes"}</strong>}
          </div>
          <button className="button primary" disabled={busy || unavailable} onClick={download}>
            {busy ? <LoaderCircle className="spin" size={16} /> : <Download size={16} />}
            {busy
              ? (briefing && progress ? `Preparing page ${progress} of ${pages.length}…` : "Preparing download…")
              : `Download ${downloadLabel}`}
          </button>
        </div>
      </>}
    >
      <div className="export-workspace">
        <div className="export-format-grid" role="group" aria-label="File format">
          {FORMATS.map(([value, Icon, label, description]) => (
            <button
              key={value}
              disabled={busy}
              className="export-format"
              aria-label={`${label} ${description}`}
              title={description}
              onClick={() => {
                setFormat(value);
                setError("");
                setSuccess("");
              }}
              aria-pressed={format === value}
            >
              <Icon size={17} />
              <span>{label}</span>
              {format === value && <Check size={15} />}
            </button>
          ))}
        </div>
        <div className="export-settings">
          {visual && valid && (
            <fieldset className="export-options" disabled={busy}>
              {briefing ? (
                <>
                  <label>Pages
                    <select value={scenePages ? "scenes" : "diagram"} onChange={e => {
                      setScope(e.target.value as typeof scope);
                      setPageIndex(0);
                    }}>
                      <option value="diagram">Full diagram · 1 page</option>
                      {!!presentation.scenes?.length && !presentation.unavailable &&
                        <option value="scenes">One page per scene · {presentation.scenes.length} pages</option>}
                    </select>
                  </label>
                  {scenePages && <label>Preview scene
                    <select value={currentPage} onChange={e => setPageIndex(Number(e.target.value))}>
                      {pages.map((page, i) => <option key={i} value={i}>{i + 1}. {page.title}</option>)}
                    </select>
                  </label>}
                </>
              ) : (
                <label>Output target
                  <select value={target} onChange={event => {
                    setTarget(event.target.value as typeof target);
                    setIncludeFrame(true);
                  }}>
                    <option value="current">Current frame · native size</option>
                    <option value="slide">Widescreen · 1280 × 720 preview</option>
                    <option value="figure">Document figure · 640 px preview</option>
                  </select>
                </label>
              )}
              {previewError && <p role="alert">{previewError}</p>}
              {previewUrl && frame && (
                <figure className="export-proof" style={briefing ? { background: getTheme(document.settings.theme).canvas } : undefined}>
                  <img src={previewUrl} alt="Preview of the export frame" />
                </figure>
              )}
              {briefing ? (
                <p>1920 × 1080 per page. {format === "pdf"
                  ? "PDF pages are images. Include the text outline for selectable text."
                  : "Each slide contains one movable picture."} Private presenter notes are excluded.</p>
              ) : (
                <>
                  {format === "png" && (
                    <label>Resolution
                      <select value={scale} onChange={event => setScale(Number(event.target.value))}>
                        <option value={1}>1× · Standard</option>
                        <option value={2}>2× · High</option>
                        <option value={4}>4× · Large format</option>
                      </select>
                    </label>
                  )}
                  <label className="check-label">
                    <input type="checkbox" checked={includeFrame} onChange={event => setIncludeFrame(event.target.checked)} />
                    <span>Include presentation frame<small>Heading, spacing and canvas settings</small></span>
                  </label>
                  <label className="check-label">
                    <input type="checkbox" checked={transparent} onChange={event => setTransparent(event.target.checked)} />
                    <span>Transparent background{transparent && <small>Text and node colors stay the same.</small>}</span>
                  </label>
                  {format === "png" && sizeLimited && <p className="export-warning">Sized to the browser export limit.</p>}
                  {smallest !== null && smallest < 14 && <p className="export-warning">
                    At {viewingWidth} px wide, the smallest label is {smallest.toFixed(1)} px. Try a tighter frame or a focused scene.
                  </p>}
                  {occupancy < .45 && <p className="export-warning">
                    The diagram fills less than 45% of the frame in one direction. Try a document figure or remove the frame.
                  </p>}
                  <details className="export-measurements">
                    <summary>Frame details</summary>
                    {frame && <p>Frame {Math.round(frame.width).toLocaleString()} × {Math.round(frame.height).toLocaleString()} px
                      {format === "png" && size && ` · ${((size.width * size.height) / 1_000_000).toFixed(1)} megapixels`}
                    </p>}
                    {smallest === null ? <p>Label sizes unavailable for this diagram.</p>
                      : smallest >= 14 && <p>At {viewingWidth} px wide, the smallest label is {smallest.toFixed(1)} px.</p>}
                  </details>
                </>
              )}
            </fieldset>
          )}
          {visual && !valid && (
            <div className="export-recovery" role="status">
              <CircleAlert size={18} />
              <div>
                <strong>
                  {format === "html" && presentation.unavailable ? presentation.unavailable
                    : renderError ? "Correct the source before exporting."
                    : !document.source.trim() ? "Add a diagram before exporting."
                    : rendering ? "Rendering changes…" : "Update the canvas before exporting."}
                </strong>
                <p>{sourceIssue ? "Download the project to preserve the exact source." : "Project and Mermaid downloads are still available."}</p>
                {(renderError || !document.source.trim() || onRender) && (
                  <button className="button secondary" disabled={rendering}
                    onClick={renderError || !document.source.trim() ? () => { onClose(); onEditSource(); } : onRender}>
                    {renderError || !document.source.trim()
                      ? <><Code2 size={14} />Open source</>
                      : <><RefreshCw size={14} />Render now</>}
                  </button>
                )}
              </div>
            </div>
          )}
          {format === "project" && <p>Editable backup with Mermaid source, styles, scenes and <strong>private presenter notes</strong>.</p>}
          {format === "source" && (sourceIssue
            ? <p role="status">{sourceIssue}</p>
            : <p>Mermaid source only. Download the project to keep styles and scenes.</p>)}
          {format === "txt" && (outline ? <>
            <p>Public subtitle and scene descriptions. Check that branch labels, loops and connector styles are clear in the text.</p>
            <pre className="export-text-outline" aria-label="Public text outline preview">{outline}</pre>
          </> : <p role="status">Add a subtitle or a public scene description to create an outline.</p>)}
        </div>
      </div>
    </Modal>
  );
}
