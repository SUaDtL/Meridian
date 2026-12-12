# Using the studio

Use a project backup to continue editing in another browser or on another computer. For a Mermaid diagram, the backup keeps the source, design settings, scenes and private presenter notes together.

## Entry and everyday work

Home and **New** share the same starting points. Open an empty Mermaid document, enter process steps or relationships, chart a dataset, choose a component, review an engineering file, browse examples or import a project. The first visit shows four example drawings. Each opens as a separate project. The gallery searches titles, descriptions and diagram categories.

With saved work, recent projects replace the four examples and come first on a phone. **Continue** and the current row in **Manage projects** refer to the same project, including after removal, Undo and reload. Home lists up to six projects and offers search across the full list when there are more than three. **Manage projects** includes import, duplication, backups and removal. Removing the last project returns to an empty workspace. **Undo** restores the removed project and stays available while focused.

An empty Mermaid document opens with the desktop editor focused or the Source panel active on a phone. Existing drawings open on Canvas on a phone.

On a desktop, drag a panel divider or focus it and use the left and right arrow keys. Each press moves the divider by 16 pixels within the available space. Double-click the divider or press Home to restore automatic width. In high contrast, outlines mark selected controls and the theme samples retain their colors.

Choose the title or subtitle on the drawing, the pencil beside the project name or the heading control in the inspector. The same editor opens with the chosen field focused. Press Enter to apply or Escape to cancel. The editor also controls whether the heading appears in the frame. Heading changes leave the diagram layout intact. Long titles are measured against the available export width.

## Reversible editing and persistence

Undo and Redo cover the current editing session. Applying a preset or resetting styles takes one Undo. Consecutive edits to the same field are grouped. Changes to different properties and changes to scene structure stay separate. History holds up to 50 entries within an estimated 8 MB. Switching projects starts a fresh history. The source editor also supports its native text undo.

Autosave runs when the workspace changes and flushes dirty state when the page is hidden. Opening Home creates no projects. An unreadable saved workspace is retained, with options to download its original bytes, import a backup, or explicitly use the current in-memory workspace. Changes from another tab pause autosave and offer a controlled reload. **Quick guide** covers browser storage, backup contents, gestures, playback and keyboard shortcuts.

If an editing tool fails to load, **Back to home** and **Reload Meridian** remain available. **Download project** appears for the affected Studio document only. Error notifications and Undo stay inside an open dialog's focus boundary. Outside dialogs, notifications sit above the canvas controls.

## Build a process or system map

**Build with guidance** accepts one process step per line. Leading bullets and numbering followed by a space are removed. Unreviewed input stays in this session. **Review connections** checks the list and saves a local draft when storage is available. A saved draft shows its expiry. To switch project types after typing, close the dialog and choose another starting point from Home or **New**.

Process and relationship imports lead to a review before creation. The drawing comes first, with source details available for comparison. **Edit Mermaid source** in a guided project keeps a draft until you preview and apply it. After each edit, preview the new drawing before applying it. **Outline** exposes bulk edits when there is a selection and counts selected elements hidden by a filter.

## Tables and charts

Pasting data clears the previous file selection. Meridian reads the file extension or the first unquoted separator in a pasted header. A manual separator choice stays in effect while editing. If a replacement relationship file is too large or unreadable, **Read previous table** keeps the earlier input available.

The chart builder separates column types, field mapping and review. Refresh the mapping preview before accepting a change. Use **Displayed values** for the numbers in the chart and **Source data** for the rows behind them. Chart projects retain all rows in the chosen columns, including rows hidden by filters. **Storage details** opens when the dataset or project reaches 90% of its size limit.

## Design controls

Use **Diagram** for project-wide styles or **Selected** for an individual element. The element picker supports search on larger drawings. Themes stay visible. **Connections & layout**, **Canvas & frame** and **Design presets** open when needed.

The inspector shows the rendered value for properties without an override. Each property can return to its inherited value independently. Numeric and hexadecimal color fields keep a draft until the value is valid. Quick fills and the main fill control update the same property. Existing node accents can be inspected and reset. Unlabeled connections explain why text styling is unavailable.

Presets, layout refinement and selected-style resets each apply as one update. Authored group borders survive typography changes. Frame and effects edits preserve the Infrastructure preset’s routing mode. The inspector marks modified presets and limits the options to those supported by the active drawing.

## Storyboard and presentation

Selecting a scene shows its final frame. Previous and Next do the same while paused. During playback, they begin the selected scene’s entrance. Scrubbing moves directly to the selected time. Pause playback to edit a scene.

Type a complete duration or transition value. Press Enter or leave the field to commit it. Escape restores the previous value. Scene deletion and removal of missing targets support Undo. Missing targets stay in the project until you remove them. You can choose targets on the canvas or search the list.

On mobile, **Preview** opens Canvas. **Present** can start from Story and returns to that panel on exit. Inactive panels are hidden and inert so keyboard focus stays in the active panel. The stage restores the editing camera after presentation. Reduced motion suppresses moving effects while retaining scene contents. The scene list appears when there is more than one scene. Descriptions are public. Presenter notes stay in the editor and project backups.

## Exports

**Export diagram** offers PNG, SVG, HTML, PDF, PowerPoint, Project, Text outline and Mermaid. Options change with the selected format. The filename and download action remain in view while the options scroll. PNG reports exact output dimensions and browser size limits. Readability uses the intended viewing width. A stale drawing offers **Render now**. **Open source** leads back to a blank or invalid document. You can back up the project even if the diagram cannot render. Choose **Project** if a text encoding error prevents a Mermaid download. During export the dialog stays open until the file is ready or an error appears.

## Assistant requests

The optional companion opens a request file locally. Check the filename, scope, permitted edits and maximum charge before authorizing **Generate proposal**. **Check status** uses the request ID. **Stop waiting** ends the wait in this tab. A provider may still finish the request and charge for it. Review any downloaded proposal in Meridian before applying its changes.

If the service confirms that your session has expired, the companion clears the selected file, authorization and proposal. Sign in again and reopen the request file to check its status. A temporary outage leaves a recovered proposal available to download.

## Further reading

See the [interface review](reviews/2026-12-12-interface-review.md) for the design decisions and the [performance notes](PERFORMANCE.md) for details on loading, rendering and caching.
