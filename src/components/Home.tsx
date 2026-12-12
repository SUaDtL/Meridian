import { useEffect, useRef, useState } from "react";
import {
  ArrowRight, BookOpen, ChartColumn, Code2, FileInput, FolderOpen,
  GalleryHorizontalEnd, ListTree, Network, Shapes, Upload,
} from "lucide-react";
import type { ProjectListItem } from "../lib/persistence/project-inventory";
import { TEMPLATES } from "../lib/templates";
import { getTheme } from "../lib/themes";
import type { DiagramTemplate } from "../types";
import Brand from "./Brand";
import ProjectThumbnail from "./ProjectThumbnail";

const singleColumnQuery = "(max-width: 800px)";

const examples = import.meta.glob<string>(
  "../assets/examples/{edge-to-cloud,request-lifecycle,system-map,delivery-roadmap}.webp",
  { eager: true, query: "?url", import: "default" },
);

export type Builder = "guided" | "guided-table" | "guided-chart" | "components" | "engineering-file";
export interface StartActions {
  onBuild: (builder: Builder) => void;
  onBlank: () => void;
  onExamples: () => void;
  onImport: () => void;
}

export function StartChoices({ onBuild, onBlank, onExamples, onImport }: StartActions) {
  return (
    <div className="start-choices">
      <button className="start-blank" onClick={onBlank} aria-label="Start from scratch">
        <Code2 size={18} />Start from scratch <small>Mermaid</small>
      </button>
      <button onClick={() => onBuild("guided")} aria-label="Build with guidance">
        <ListTree size={18} />Build with guidance <small>Process</small>
      </button>
      <button onClick={() => onBuild("guided-table")}><Network size={18} />Systems and relationships</button>
      <button onClick={() => onBuild("guided-chart")}><ChartColumn size={18} />Chart values</button>
      <button onClick={() => onBuild("components")}><Shapes size={18} />Browse components</button>
      <button onClick={() => onBuild("engineering-file")}><FileInput size={18} />Engineering file</button>
      <button onClick={onExamples}><GalleryHorizontalEnd size={18} />Browse examples</button>
      <button className="start-import" onClick={onImport}><Upload size={18} />Import a project or Mermaid file</button>
    </div>
  );
}

export default function Home({
  recent, inventoryReady, inventoryError, dialogOpen, onOpen, onManage, onGuide, onChoose, ...actions
}: StartActions & {
  recent: ProjectListItem[];
  inventoryReady: boolean;
  inventoryError: string;
  dialogOpen: boolean;
  onOpen: (id: string) => void;
  onManage: () => void;
  onGuide: () => void;
  onChoose: (template: DiagramTemplate) => void;
}) {
  const [search, setSearch] = useState("");
  const [singleColumn, setSingleColumn] = useState(() => window.matchMedia(singleColumnQuery).matches);
  useEffect(() => {
    const media = window.matchMedia(singleColumnQuery);
    const update = () => setSingleColumn(media.matches);
    media.addEventListener("change", update);
    update();
    return () => media.removeEventListener("change", update);
  }, []);
  const opener = useRef<HTMLButtonElement | null>(null);
  // A lazy dialog can mount after the inert home screen has lost focus.
  // Keep the original trigger across any intermediate builder dialogs.
  useEffect(() => {
    if (!dialogOpen) {
      opener.current?.focus({ preventScroll: true });
      opener.current = null;
    }
  }, [dialogOpen]);
  const query = recent.length > 3 ? search.trim().toLowerCase() : "";
  const visible = query ? recent.filter(project =>
    `${project.title} ${project.subtitle}`.toLowerCase().includes(query)
  ) : recent.slice(0, 6);
  // Change reading and Tab order together. A stable key keeps focus across a resize.
  const recentFirst = singleColumn && recent.length > 0;
  const NewHeading = recentFirst ? "h2" : "h1";
  const RecentHeading = recentFirst ? "h1" : "h2";
  const create = (
    <section key="create" className="home-create">
      <NewHeading>New project</NewHeading>
      <StartChoices {...actions} />
    </section>
  );
  return (
    <div className="home-screen" inert={dialogOpen} aria-hidden={dialogOpen || undefined}
      onClickCapture={event => {
        if (event.target instanceof Element) opener.current = event.target.closest("button");
      }}>
      <header className="home-header">
        <Brand />
        <button className="button quiet" onClick={onGuide} title="Quick guide" aria-label="Quick guide">
          <BookOpen size={17} /><span>Quick guide</span>
        </button>
        <button className="button secondary" onClick={onManage} aria-label="Manage projects">
          <FolderOpen size={17} />Manage projects
        </button>
      </header>
      {inventoryError && <p role="alert" className="home-error">{inventoryError}</p>}
      <main className="home-main">
        {!recentFirst && create}
        {recent.length > 0 ? (
          <section className="recent-projects" aria-labelledby="recent-title">
            <div className="home-section-heading">
              <RecentHeading id="recent-title">Recent projects</RecentHeading>
              <span>In this browser</span>
            </div>
            {recent.length > 3 && (
              <label className="search-field">
                <input type="search" aria-label="Search recent projects" placeholder="Search projects"
                  value={search} onChange={event => setSearch(event.target.value)} />
              </label>
            )}
            {visible.map(project => {
              const current = project === recent[0];
              const title = project.title || "Untitled diagram";
              return (
                <button key={project.id} className="recent-project" onClick={() => onOpen(project.id)}
                  aria-label={current ? `Continue project: ${title}` : undefined}>
                  <ProjectThumbnail project={project} />
                  <span>
                    <strong title={title}>{title}</strong>
                    <small>
                      {project.kind === "chart" ? "Chart" : "Diagram"}
                      {project.sceneCount > 0 && ` · ${project.sceneCount} ${project.sceneCount === 1 ? "scene" : "scenes"}`}
                      {" · "}{new Date(project.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                    </small>
                  </span>
                  {current && <span className="resume-label">Continue</span>}
                  <ArrowRight size={16} />
                </button>
              );
            })}
            {!visible.length && <p role="status" className="empty-search">No matching projects.</p>}
          </section>
        ) : inventoryReady && (
          <section className="home-examples" aria-label="Example diagrams">
            <h2>Examples</h2>
            <div className="home-previews">
              {TEMPLATES.map(template => {
                const thumbnail = examples[`../assets/examples/${template.id}.webp`];
                return thumbnail && (
                  <button key={template.id} onClick={() => onChoose(template)} title={template.description}>
                    <img src={thumbnail} width={540} height={240} alt="" style={{ background: getTheme(template.theme).canvas }} />
                    <strong>{template.title}</strong>
                    <small>{template.category}</small>
                  </button>
                );
              })}
            </div>
          </section>
        )}
        {recentFirst && create}
      </main>
    </div>
  );
}
