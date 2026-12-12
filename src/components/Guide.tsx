import { Code2, Keyboard, Move, Play, Save } from "lucide-react";
import Modal from "./Modal";

const shortcuts = [
  ["Ctrl / ⌘ K", "Find a command"],
  ["Ctrl / ⌘ S", "Download project"],
  ["Ctrl / ⌘ Enter", "Render now"],
  ["Ctrl / ⌘ Z", "Undo"],
  ["Ctrl / ⌘ Shift Z", "Redo"],
  ["F", "Fit diagram"],
  ["P", "Toggle presentation"],
  ["Esc", "Exit presentation or preview"],
  ["H", "Hide or show presentation controls"],
  ["Space", "Play or pause"],
  ["← / →", "Previous or next scene"],
];

export default function Guide({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Quick guide" wide onClose={onClose}>
      <div className="guide-grid">
        <section>
          <h3><Code2 size={17} />Mermaid source</h3>
          <p>Live rendering keeps the last valid drawing visible as you type. In a guided project, use Edit Mermaid source to review changes before applying them.</p>
          <pre className="guide-code">{"flowchart LR\n  A[Request] --> B{Approved?}\n  B -->|Yes| C[Publish]\n  B -->|No| A"}</pre>
          <a href="https://mermaid.js.org/intro/" target="_blank" rel="noreferrer">Mermaid syntax reference</a>
        </section>
        <section>
          <h3><Move size={17} />Canvas and design</h3>
          <p>Drag to pan, scroll or pinch to zoom. Double-click the background to fit the diagram.</p>
          <p>Choose an element on the canvas or from the Design list. Style overrides stay separate from the source. Reset a property to inherit the diagram style.</p>
        </section>
        <section>
          <h3><Play size={17} />Scenes and playback</h3>
          <p>Preview shows a scene after its transition. Play includes the transition. Manual advance holds each scene until you move on.</p>
          <p>HTML preserves playback offline. Scene descriptions are public. Presenter notes stay in the editor and project backups.</p>
        </section>
        <section>
          <h3><Save size={17} />Storage and backups</h3>
          <p>Projects save in this browser. Download a project before clearing browser data or moving devices. Import opens a separate copy.</p>
          <p>Project backups keep styles and scenes. Chart backups include filtered rows. A .mmd file contains only Mermaid source.</p>
        </section>
      </div>
      <h3 className="guide-shortcuts"><Keyboard size={17} />Keyboard shortcuts</h3>
      <div className="shortcut-grid">
        {shortcuts.map(([keys, action]) => <span key={keys}><kbd>{keys}</kbd>{action}</span>)}
      </div>
    </Modal>
  );
}
