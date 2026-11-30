# Meridian hosted-review implementation handoff

**Review observations:** November 24 and 25, 2026.  
**Handoff prepared:** November 30, 2026.  
**Reviewed URL:** <https://suadtl.github.io/Meridian/>

This document carries the completed hosted-page review into an implementation handoff. The review used the visible interface, rendered DOM/accessibility text, synthetic input and ordinary user-facing exports. It did not inspect repository source, hidden application state or storage. This handoff adds no new live product test. A current PR/history check belongs in the PR description; the dated observations below remain unchanged.

There are **five current observed usability/layout concerns** (F01, F02, F03, F06, F07), **one historical expert design hypothesis** (F04), and **one inclusive-handoff capability recommendation** (F05). Finding IDs are local to this November 25 review. They must not be matched by number alone to the earlier twenty-finding review or other design packages.

The highest concrete layout concern is F07. F03 follows because presentation preparation should be predictable. F01 and F02 have narrower impact than their original November 24 assessments: a manager-linked backup route exists, and Rename gives an immediate eligibility explanation while preserving source. Preserve that counterevidence when implementing or reporting these items.

## How the implementation agent should use this handoff

1. Read the repository's applicable instructions, current PR history and relevant implementation before changing code. Keep any newer fix that already meets the acceptance criteria.
2. Reproduce each proposed defect on the current branch with the exact synthetic fixtures below. Record the commit, environment, viewport and result. If it no longer reproduces, identify the responsible change and retain an appropriate regression test instead of duplicating a fix.
3. Work in this order: F07, F03, F01, F02, F06. Treat F04 as interaction design to evaluate and F05 as capability work with an explicitly chosen scope.
4. Add focused tests that exercise the actual user-visible behavior, including negative paths and recovery. Button activation, a test process exit, or a static file inspection alone does not establish a complete download/import or viewer workflow.
5. Run the repository's required checks and inspect the affected hosted/offline builds as applicable. Record PASS, FAIL, BLOCKED or NOT_RUN with the exact tested scope.
6. Update the PR with an item-by-item disposition, evidence, remaining limitations and any product-scope decisions. Do not claim accessibility conformance, production performance or universal mobile support from the bounded checks in this document.

### Work checklist

The unchecked tasks below are an implementation and verification queue, not a claim that every historical observation still reproduces on a later build.

- [ ] F07: make every essential story-header action and its focus indicator visible and reachable at 390 pixels; complete the narrow export journey.
- [ ] F03: establish the intended persistence/startup contract for Manual versus Timed, implement it consistently and verify both modes.
- [ ] F01: make the applicable backup route clear from the ordinary Projects manager; complete a separate download/import preservation check.
- [ ] F02: evaluate Rename eligibility before changing editing context; preserve source/context on refusal and retain supported Rename/Undo behavior.
- [ ] F06: present one unambiguous command per export purpose.
- [ ] F04: evaluate the four-step decision-and-loop interaction while preserving validation and correct topology.
- [ ] F05: decide the inclusive export scope, preserve public/private separation, and validate any delivered alternative in target viewers and assistive technology.
- [ ] Report every remaining blocked or unrun check explicitly. Preserve unrelated user projects and avoid treating tool failures as product defects.

## Finding index

| ID | Classification | Severity / priority | Main concern |
| --- | --- | --- | --- |
| [F07](#f07) | Observed twice November 25 | Medium / P2 | Export is mostly outside the 390-pixel story header. |
| [F03](#f03) | Reset and startup behavior observed | Low / P2 | Manual returns to Timed when reopening and Present starts automatically. |
| [F01](#f01) | Retested; assessment narrowed | Low / P2 | Disabled primary backup action obscures an available migration/recovery route. |
| [F02](#f02) | Retested; assessment narrowed | Low / P2 | Initially enabled Rename changes context before rejecting the exact grouped fixture. |
| [F06](#f06) | Both initial destinations compared | Low / P3 | The main palette contains indistinguishable Export diagram entries. |
| [F04](#f04) | November 24 expert hypothesis | Medium / P2 | A correct small decision process requires a verbose form sequence. |
| [F05](#f05) | Capability recommendation | Info / P2 | Graph recipients need a meaningful public text alternative where visual output is insufficient. |

## Synthetic fixtures

All content below was created for testing. The string labeled PRIVATE REVIEW NOTE is synthetic and is intentionally used to detect accidental disclosure in audience exports. It contains no real private information.

<a id="fixture-recovery"></a>
### A. Recovery and two-scene story

Create a scratch project titled `REVIEW 2026-11-25 Recovery`.

Public subtitle:

> Intake reaches approval. Yes leads to delivery; No leads to repair and returns to intake.

```mermaid
flowchart LR
  A["Intake café request"]
  B{"Approved?"}
  C["Deliver result"]
  D["Repair & retry"]
  A --> B
  B -->|Yes| C
  B -->|No| D
  D --> A
```

The expected diagram has four nodes and four directed connections. Set node C, Deliver result, to Pill using the style control; source should remain unchanged.

Create these two scenes in order:

| Setting | Overview | Delivery focus |
| --- | --- | --- |
| Duration | 5 seconds | 10 seconds |
| Entrance transition | 0.7 seconds | 0.7 seconds |
| Visibility | Full diagram | Full diagram |
| Camera | Full diagram | Target C, padding 56 |
| Presenter note | `PRIVATE REVIEW NOTE 2026-11-25. Explain the approval before delivery.` | Same synthetic note |

Use Manual before saving/reopening for F03. For F07, retain both scenes so the Presentation advance selector is present. Test 390 × 844 CSS pixels, then 768 × 1024 and desktop dimensions. A desktop viewport override is a responsive-layout test; real-device and browser-zoom claims require separate checks.

<a id="fixture-grouped"></a>
### B. Exact grouped Rename and historical release graph

For F02, create a fresh scratch project titled `REVIEW 2026-11-25 Grouped rename`, use subtitle `Synthetic grouped source eligibility retest.`, and enter the following source. Do not use an authoring command before recording the first Rename availability.

```mermaid
flowchart LR
  subgraph DEV["Delivery team"]
    A["Plan café release"] --> B["Build & test"]
    B --> C{"Checks pass?"}
  end
  C -->|Yes| D["Stage release"]
  C -->|No| E["Repair"]
  E --> B
  D --> F["Review"]
  F --> G["Ship"]
```

Expected: seven nodes, seven connections and one group. Compare copied source with this exact fixture after the unsupported command attempt.

The historical November 24 export fixture used this same graph, with D styled as Pill and D→F styled as a dashed connector with arrowheads at both ends. Its source remained directed D→F. This distinction matters when authoring a public text alternative: the description must account for intended visual meaning rather than silently ignoring the styled arrowheads.

Historical export story: Overview, 5 seconds, 0.7-second transition, full diagram; Release focus, 5 seconds, 0.7-second transition, full diagram visible with camera targets D and F and padding 56. The focused scene's synthetic note was `Explain the approval before shipping. Synthetic notes.` The historical public subtitle was `Synthetic review fixture: café, validation, recovery, and export.` That subtitle was retained correctly but did not describe the relationships.

For new F05 verification, supply a meaningful public description before export and keep a separately recognizable synthetic private note. Do not infer that an application discarded useful content when the author did not supply it.

<a id="fixture-relationships"></a>
### C. Relationships table and supported Rename

Use New → Build with guidance → Systems and relationships, with title `REVIEW 2026-11-25 Relationships` and this CSV:

```csv
Source,Target,Label
Web café,API,submit
API,"Store, primary",write
"Store, primary",API,read
API,Web café,respond
```

Use Connections table with Source, Target and Label mapped to their matching columns. Expected: three systems and four directed, labeled relationships. Deliberately leave Target unmapped and confirm Preview is unavailable; restore the mapping and create the expected diagram. The quoted comma and café must survive.

Use this project for F01 and F06. For the supported structural-edit regression, use Commands → Rename, choose API, change its label to `API keyboard review`, Preview, Apply, then Undo. The completed review used only keyboard actions inside this bounded task and confirmed the displayed source-editor text was exactly restored. That is distinct from comparing a new downloaded file.

Additional positive recovery fixture: insert the Delivery pipeline component with input from API and output to Store, primary. It adds Build/Test/Release, two internal connections and two attachments, giving six nodes and eight connections. Undo returns to three/four and Redo restores six/eight. Detach preserved displayed source; Undo restored the Detach component action's UI availability. A named checkpoint with Obsidian, followed by Porcelain and Restore, supported Undo/Redo while preserving displayed source.

<a id="fixture-process"></a>
### D. Four-step guided process

Use Build with guidance and paste these four steps:

```text
Intake café request
Review constraints
Approve work
Deliver result
```

Make Review constraints a decision. Retain its next-step connection to Approve work and label it Yes. Add a No connection back to Intake café request. Mark Deliver result as an explicit end. Expected relationships:

| Source | Label | Target |
| --- | --- | --- |
| Intake café request | None | Review constraints |
| Review constraints | Yes | Approve work |
| Review constraints | No | Intake café request |
| Approve work | None | Deliver result |

The final November 24 guided export had four nodes and four connections. The reviewer completed the workflow correctly. F04 concerns the interaction sequence and orientation effort, not invalid generated topology.

<a id="fixture-chart"></a>
### E. Chart lifecycle reference

```csv
Category,Count
Alpha,12
Beta,8
Gamma,5
```

Create `REVIEW 2026-11-25 Chart`, subtitle `Synthetic counts: Alpha 12, Beta 8, Gamma 5.` Use Category as text, Count as number, Bar with X Category/Y Count, no aggregation and Porcelain. The review observed the zero-based 12/8/5 chart, narrative summary and displayed/source data tables after save, Home, reload and Continue. The accessible-HTML download action was seen; its file bytes and assistive-technology behavior were not tested.

## Full findings

<a id="f07"></a>
## F07: At 390 pixels, the story header clips most of Export

**Category:** Responsive layout / action visibility.  
**Severity / priority:** Medium / P2.  
**Claim status:** Observed twice in a desktop Chrome responsive viewport.  
**Confidence:** High for the measured 390 × 844 CSS state; real mobile devices not tested.

**Affected job:** Find and activate Export while editing a two-scene project in a narrow viewport.

**Observed context:** November 25 local Chrome. REVIEW 2026-11-25 Recovery has two scenes, so the presentation-advance selector is visible. Viewports measured at 1366 × 900, 768 × 1024 and 390 × 844 CSS pixels.

**Fixture:** A. Recovery and two-scene story above.

### Reproduction

1. Open the two-scene recovery project and set a 390 × 844 CSS viewport.
2. Inspect the source panel and the header.
3. Tab from Present to Export and inspect the focused button.
4. Activate Export with Enter.
5. Reopen the same project and repeat the 390-pixel measurement.

### Expected basis

The application presents dedicated narrow-screen Canvas/Source/Style/Story navigation. Essential header actions should remain fully visible and practically reachable within that supported-looking layout.

### Expected behavior

Export and its focus indicator fit within the narrow viewport, or appear in a clearly labeled reachable menu without clipping.

### Actual observed behavior

Export extends from x378.59 to x457.28 in a 390-pixel viewport. Only about 11.4 pixels of its 78.69-pixel width remain visible. The document's scrollWidth is 390, and focusing Export does not scroll the full control into view. Enter opens the export dialog, which appeared scrollable in the screenshot. Reaching its Download control at 390 pixels was not completed. The same geometry was measured after reopening. The 768-pixel layout showed the full header and coherent panel tabs.

### Impact and limits

The visible Export label and most of its pointer target disappear offscreen. Keyboard activation remains available, so this is not a complete export block. Touch usability and screen-reader effects were not measured.

### Workaround and counterevidence

Use a wider viewport, or the verified narrow-state path of Tab from Present followed by Enter. The command-palette export route was exercised on the wider Relationships state, not separately on this exact narrow fixture. The responsive override was reset after testing.

### Repeatability

Same measured clipping on two observations separated by reopening the project. No native mobile device, touch emulation or browser zoom test is claimed.

### Recommended change

Reflow the header when story controls are present. Use a labeled overflow menu, a compact but complete export control, or a second row so every essential action and its focus indicator remain within the viewport.

### Acceptance criteria

- [ ] At 390 × 844 CSS pixels with two saved scenes and the advance selector visible, Export is fully visible and reachable by pointer and keyboard.
- [ ] Tab focus does not leave any essential header action clipped outside the viewport.
- [ ] Export opens a usable dialog and its download control can be reached by scrolling; the 768-pixel and desktop layouts remain usable.
- [ ] Check representative narrower/wider breakpoints and actual target devices before claiming general mobile support.

**Priority rationale:** Highest concrete current layout issue. P2/Medium because a core action is substantially obscured in the tested narrow state, with working alternatives.

**Evidence:** [E07: Measured clipping and bounded keyboard alternative](#e07). Original review records: November 25 E34/E35/E36/E49.

<a id="f03"></a>
## F03: Reopening a Manual story resets it to Timed, so Present starts automatic playback

**Category:** Usability / presentation predictability.  
**Severity / priority:** Low / P2.  
**Claim status:** Reset and resulting startup behavior observed; persistence contract remains unknown.  
**Confidence:** High for the tested reset and playback states.

**Affected job:** Reopen a prepared story and present it with the same advance behavior the author selected.

**Observed context:** REVIEW 2026-11-25 Recovery, two scenes: Overview 5 seconds and Delivery focus 10 seconds, each with a 0.7-second entrance.

**Fixture:** A. Recovery and two-scene story above.

### Reproduction

1. Select Manual and observe Saved locally.
2. Open the same saved project in a fresh tab of the same local browser.
3. Observe the advance selector set to Timed.
4. Choose Present without changing the selector, then inspect the initial and completed playback state.
5. Exit, select Manual explicitly, reopen Present, and use ArrowRight.

### Expected basis

Reviewer expectation of predictable presentation preparation. The interface did not explicitly promise that this preference persists, so the concern is not framed as a proven storage-contract violation.

### Expected behavior

Retain the chosen advance behavior, or clearly communicate its session-only scope and make the effective mode unmistakable at presentation startup.

### Actual observed behavior

Manual returned to Timed. Present then showed Pause presentation and an advancing timeline, and subsequently reached Delivery focus at timeline 15. Explicit Manual startup showed Overview, Play presentation and timeline 0; ArrowRight selected Delivery focus while remaining manual. The saved diagram, style and scene controls were retained.

### Impact and limits

An author who expects Manual to remain selected can start an automatically advancing presentation after reopening. The effective selector did say Timed; no timing malfunction, user harm or document loss was observed.

### Workaround and counterevidence

Check and explicitly choose Manual after reopening, before starting the presentation.

### Repeatability

Two November 24 reload resets plus the November 25 fresh-tab reopening reset. Automatic and explicit Manual startup behavior were compared in the current follow-up; exact wall-clock durations were not benchmarked.

### Recommended change

Persist the advance preference with the intended project/session scope, or state that it resets and expose a clear mode choice when launching Present.

### Acceptance criteria

- [ ] Select Manual, wait for the saved state, reload/reopen, and confirm the intended preference contract.
- [ ] If Manual is retained or selected at startup, the story stays at its first scene until the presenter advances it.
- [ ] Timed startup, manual arrow navigation, Pause/Play and scene-end behavior remain correct.

**Priority rationale:** P2 because presentation preparation should be predictable. Keep Low severity: the mode is visible and a simple workaround exists.

**Evidence:** [E03: Advance-mode reset and resulting playback](#e03). Original review records: November 25 E30–E34/E48; November 24 E17/E18.

<a id="f01"></a>
## F01: The primary backup action is disabled while the available route uses migration terminology

**Category:** Usability / action consistency.  
**Severity / priority:** Low / P2.  
**Claim status:** Observed on November 24 and retested November 25; current finding narrowed.  
**Confidence:** High for the tested controls; current file transfer was not verified.

**Affected job:** Back up the current guided diagram from the ordinary project manager.

**Observed context:** November 25 local Chrome, 1366 × 900 CSS viewport. REVIEW 2026-11-25 Relationships was created from a four-row relationship CSV.

**Fixture:** C. Relationships table above.

### Reproduction

1. Create the reviewed relationships project and open Projects.
2. Observe Download current and Duplicate current disabled while the current project is selected.
3. Open Project migration and recovery from that same manager.
4. Observe Download v3 copy for the current project; activate it once.

### Expected basis

The manager tells users to download project files for backup. A primary current-project backup action should work or explain the applicable alternative where the user encounters it.

### Expected behavior

Offer the appropriate backup action directly, or explain why the primary control is unavailable and clearly label the working backup route.

### Actual observed behavior

Download current and Duplicate current remain disabled. The manager does provide Project migration and recovery, which opens a Download v3 copy action for this project. That action returned when activated, but no current download path or bytes were acquired. The older November 24 Authoring tools download was independently inspected and remains positive evidence for that dated route.

### Impact and limits

A user encounters a disabled primary action and must interpret migration/version terminology to find another backup control. This is a discoverability and consistency issue, not evidence that backups are impossible or that data was lost.

### Workaround and counterevidence

Use Projects → Project migration and recovery → Download v3 copy, or the Authoring tools backup route. This review does not certify the current download/import round-trip.

### Repeatability

Disabled primary controls observed twice on the November 24 process fixture and again on the November 25 relationships fixture. The manager-linked alternative was inspected on November 25.

### Recommended change

Route Download current to the applicable project format. If it must stay unavailable, place an explanation and a plainly named Download backup action beside it. Keep version detail secondary.

### Acceptance criteria

- [ ] For this guided relationships project, the ordinary manager exposes an enabled backup action or an explanation with a directly reachable backup alternative.
- [ ] The downloaded project can be imported into a separate workspace with source, style, scenes and other supported content preserved; verify this separately from button activation.
- [ ] Unrelated projects remain untouched and the UI identifies whether import creates a copy or replaces an existing item.

**Priority rationale:** P2 consistency improvement. Current severity is reduced from the historical Medium rating because a manager-linked route is present.

**Evidence:** [E01: Backup controls and available alternative](#e01). Original review records: November 25 E39/E40; November 24 E15/E27 and project comparison.

<a id="f02"></a>
## F02: Rename is enabled before a context-changing eligibility rejection

**Category:** Usability / command eligibility.  
**Severity / priority:** Low / P2.  
**Claim status:** Observed before-and-after on November 25; immediate explanation is material counterevidence.  
**Confidence:** High for this exact grouped fixture; no universal Rename failure claimed.

**Affected job:** Rename a node in a rendered scratch flowchart using the offered command.

**Observed context:** Fresh REVIEW 2026-11-25 Grouped rename scratch project, using the same seven-node grouped/inline-declaration source as the November 24 fixture. No authoring action had been used before the first command capture.

**Fixture:** B. Exact grouped Rename above.

### Reproduction

1. Create the exact grouped source in fixture B above.
2. Open Commands, search Rename node, and record the initially enabled option.
3. Activate it once.
4. Observe the resulting editor state and eligibility alert, then search Rename node again.
5. Use Copy and compare the source with the original fixture.

### Expected basis

A command should validate its prerequisites before changing editing context, or make the transition and limitation explicit before the user commits to it.

### Expected behavior

Open a usable Rename form, or explain the source restriction before entering a different authoring context.

### Actual observed behavior

The first command is enabled. Activation adds Authoring tools and replaces direct source editing with an Edit Mermaid source action, but opens no Rename form. It immediately shows: Open a rendered flowchart with explicit node declarations. The next palette marks Rename unavailable with the same reason. Copy matches the original source exactly. A separate flat guided fixture completed keyboard Rename → Preview → Apply → Undo successfully.

### Impact and limits

The offered action changes context without completing the intended rename. The user does receive a useful reason, and the source is preserved. The changed Undo availability does not establish irreversible history loss.

### Workaround and counterevidence

The resulting UI offers Edit Mermaid source, and structural Rename works on the separately tested flat explicit-declaration fixture. The specific post-transition source-edit route on this grouped fixture was offered but not completed in this follow-up.

### Repeatability

Historical November 24 observation plus a fresh November 25 exact-source retest with the before-state retained. The current alert corrects the earlier impression that the restriction was wholly unexplained.

### Recommended change

Run the same eligibility check before presenting an enabled command. Explain the required source form in place; avoid entering another editing context for an operation that will immediately be rejected.

### Acceptance criteria

- [ ] The initial palette gives the same eligibility result as the subsequent palette for this grouped fixture.
- [ ] Activating an unsupported command preserves editing context and source and gives an actionable explanation.
- [ ] Supported flat explicit source still completes Rename, previews correctly, and restores through Undo.

**Priority rationale:** P2, Low severity after the current immediate alert and exact source preservation are taken into account.

**Evidence:** [E02: First-command eligibility and source preservation](#e02). Original review records: November 25 E45/E46/E47.

<a id="f06"></a>
## F06: The main command palette has two identical Export diagram entries

**Category:** Usability / command polish.  
**Severity / priority:** Low / P3.  
**Claim status:** Observed November 24 and retested November 25; initial destinations compared.  
**Confidence:** High for the two main-palette labels and their indistinguishable observed initial dialogs; handler identity and output-byte equality were not tested.

**Affected job:** Find a single export action quickly in Commands.

**Observed context:** November 25 main editor command palette for REVIEW 2026-11-25 Relationships. The two matching actions and their initial destinations were inspected in this main-palette context.

**Fixture:** C. Relationships table above.

### Reproduction

1. In the main editor of the guided Relationships project, open Commands with Control+k and search export.
2. Select the first Export diagram result and record the initial dialog.
3. Close the dialog, repeat the search, select the second identically named result and compare the initial controls, defaults and dimensions.

### Expected basis

Reviewer expectation that identical action names represent one unambiguous command, or carry labels that explain a meaningful difference.

### Expected behavior

One Export diagram entry, or distinguishable labels if the destinations differ.

### Actual observed behavior

Searching export in the main palette returns Download HTML presentation and two identical Export diagram entries. Selecting each duplicate in turn opens an indistinguishable initial Take your diagram with you dialog with the same seven formats, PNG defaults and 2,910 × 772 dimension for the fixture.

### Impact and limits

The duplicate entries create unnecessary choice and reduce confidence in whether the commands differ. No export failure is established.

### Workaround and counterevidence

Use either entry or the visible Export button. On the tested 390-pixel story layout, the button itself is partly clipped as described in F07.

### Repeatability

Historical duplicate observation and a current main-palette retest. Both initial destinations were inspected, but handler identity and file-byte equality were not tested.

### Recommended change

Deduplicate commands that serve the same user-facing purpose; give distinct labels only if they perform meaningfully different operations.

### Acceptance criteria

- [ ] Searching export in the main editor shows one unambiguous action for each purpose.
- [ ] If distinct export actions remain, their names and descriptions explain the difference before selection.

**Priority rationale:** P3 polish. The tested entries both open the export interface.

**Evidence:** [E06: Duplicate command labels and compared destinations](#e06). Original review records: November 25 E44; November 24 E20.

<a id="f04"></a>
## F04: The tested decision-and-loop process required a long form sequence

**Category:** Usability / guided authoring.  
**Severity / priority:** Medium / P2.  
**Claim status:** Historical November 24 expert usability hypothesis; not retested as the same process on November 25.  
**Confidence:** Medium; one four-step guided journey, no participant study.

**Affected job:** Create a small decision process without learning Mermaid syntax.

**Observed context:** November 24 four-step guided process: one Yes/No decision, a loop back to Intake and an explicit final end step. The November 25 relationships route is separate positive coverage, not a reproduction of this process-form concern.

**Fixture:** D. Four-step guided process above.

### Reproduction

1. Paste four ordinary process steps through Build with guidance.
2. Make Review constraints a decision.
3. Label its existing next-step edge Yes and add a No edge back to Intake.
4. Preview, resolve the final-step continuation/end requirement, preview again and create.

### Expected basis

Reviewer expectation for the page’s guided non-source route: branch decisions and unresolved validation should be understandable near the relevant step.

### Expected behavior

A novice can see which branch/terminal choices remain and reach the relevant controls without mentally reconciling a long stack of separate forms.

### Actual observed behavior

The decision expanded detailed step cards and connection fieldsets. Preview first asked to keep/remove an existing connection; a label edit resolved it. A later validation required marking Deliver result as an end. These guards were correct and the final four-node/four-edge diagram was correct, but the work required scrolling between verbose edit cards and footer review actions.

### Impact and limits

The guided route exposes graph bookkeeping earlier than a small process needs. The probable cost is orientation and extra review effort; no blocked completion, measured delay or novice error rate is claimed.

### Workaround and counterevidence

Use the existing preview, review each connection and explicitly mark terminal steps. The source route remains available for Mermaid users.

### Repeatability

One successfully completed November 24 decision-and-loop fixture. Raw E12 retains the completed review; intermediate validation is in the session narrative. The November 25 relationship-table route completed correctly, but the same decision-and-loop form was not repeated.

### Recommended change

Keep the validation guards. Evaluate compact inline branch destinations/labels on the decision step, with unchanged connections collapsed only when no review remains. Keep unresolved or review-required fields visible. An actionable summary should move focus to the affected step or edge; evaluate keeping Preview/Create reachable during review. These are design hypotheses to test, not observed fixes.

### Acceptance criteria

- [ ] Repeat this exact four-step process with keyboard and pointer. Every validation message identifies the affected step/edge and offers a direct route to correct it.
- [ ] The Yes/No branches and end-step status are understandable together before Create, without requiring a full pass through unrelated fields.
- [ ] Missing branch decisions and nonterminal final steps still block an invalid commit; a corrected preview retains all four intended connections.

**Priority rationale:** Retain as P2 design research, not a newly reproduced correctness defect. Validate the proposed interaction changes before implementation.

**Evidence:** [E04: Correct process with a verbose review sequence](#e04). Original review records: November 24 E12/E13 and session-2 observations; guided project JSON.

<a id="f05"></a>
## F05: Provide a meaningful public description alongside graph exports

**Category:** Accessibility indicator / capability request.  
**Severity / priority:** Info / P2.  
**Claim status:** Historical export structure plus current chart/reopen UI observations; capability request, not conformance failure.  
**Confidence:** High for these exported bytes; actual assistive-technology experience untested.

**Affected job:** Share the meaning of a diagram with a recipient who cannot rely on the visual slide/page.

**Observed context:** November 24 seven-node graph and two-scene exports. November 25 recovery fixture supplied a meaningful public subtitle and separate synthetic private note; current exports of that fixture were not acquired.

**Fixture:** B. Historical release graph, A. Recovery public/private text, E. Chart reference above.

### Reproduction

1. Export the full fixture and two scenes through the offered formats.
2. Inspect page/slide structure, text and descriptions in the downloaded PDF/PPTX.
3. Inspect title/description relationships in SVG/HTML and compare them with the graph’s actual branches and loop.

### Expected basis

A desired inclusive-handoff capability. No PDF/UA, WCAG, editable-shapes or accessibility certification promise was observed for these graph exports.

### Expected behavior

An optional public description or structured outline communicates nodes, relationships, decision branches and scene focus separately from private presenter notes.

### Actual observed behavior

The November 24 graph PDF contains two image-only pages with no authored text layer or tag tree; its PPTX has full-slide pictures and short scene descriptions. SVG/HTML correctly preserve the authored title/subtitle. That deliberately synthetic subtitle did not explain the graph, so there is no evidence that useful supplied content was discarded. The November 25 recovery project retained a meaningful public subtitle separately from private notes in the UI. The chart workflow supplies a narrative summary and displayed/source data tables, and exposes an accessible-HTML download action; its downloaded file and assistive-technology behavior were not tested.

### Impact and limits

For the historical graph fixture as authored, recipients lack a meaningful public text explanation of its relationships in the inspected outputs. Raster PDF/PPTX bodies lack an authored text layer for ordinary search/copy. OCR, native viewer and screen-reader experiences remain untested.

### Workaround and counterevidence

Provide an authored public process outline alongside the visual export. Do not repurpose private speaker notes as alt text. Source Mermaid is portable but is not automatically an adequate audience-facing explanation.

### Repeatability

November 24 static export structure and five original raster images inspected. November 25 chart creation/reload/reopen and public/private UI text checked. No current graph-export bytes, native viewer, OCR or assistive-technology result is claimed.

### Recommended change

Assess the existing public subtitle/description route before adding fields. Where a longer explanation is needed, support an author-reviewed public description or relationship outline and carry it into suitable audience-facing alternatives. Keep private notes distinct. The chart summary/table pattern is useful evidence of a possible product approach; it is not proof of chart-export accessibility.

### Acceptance criteria

- [ ] A recipient can recover the Yes→Stage, No→Repair and Repair→Build relationships from an exported public text alternative without reading the image.
- [ ] The focused scene’s alternative explains its purpose rather than only naming it.
- [ ] The author reviews any generated outline against branches, scene focus and meaning-bearing visual choices. Here D→F remains directed in source while its styled connector has arrowheads at both ends; the description must explain the intended communicated meaning rather than silently choosing one representation.
- [ ] Known private presenter notes remain excluded from audience exports; public descriptions and private notes use clearly distinct channels.
- [ ] Editable project backups preserve presenter notes and other supported authored content so that private authoring state survives a portable recovery round-trip. The audience-export exclusion must not strip notes from editable backups.
- [ ] Validate the resulting formats in actual target viewers and assistive technology before making conformance claims.

**Priority rationale:** P2 capability work when inclusive audience handoff is in scope; Info severity because no applicable conformance requirement or actual assistive-technology failure was established. Elevate if accessibility is an explicit release requirement.

**Evidence:** [E05: Static export structure and public/private content](#e05). Original review records: November 24 export inspection/contract and E16; November 25 E32/E48/E50/E51.

## Curated evidence record

These are scoped summaries from the retained original evidence, not new November 30 test results. Original evidence identifiers are provenance labels; all observations and reproduction inputs needed for this handoff appear in this document. No private download link, browser tab identifier, unrelated project name or original binary export is required to read it.

<a id="e01"></a>
### E01: Backup controls and available alternative

In the Projects manager for the Relationships fixture, Download current and Duplicate current were disabled. The same manager exposed Project migration and recovery. That opened a current-project Download v3 copy action. It was activated once, but no current download path/bytes were acquired. The November 24 review had separately acquired and inspected a v3 download through Authoring tools. The finding is primary-action consistency and discovery, with current end-to-end portable recovery unverified.

<a id="e02"></a>
### E02: First-command eligibility and source preservation

The fresh grouped fixture's first Rename command was enabled. Activation opened an Authoring tools context, exposed Edit Mermaid source and produced the immediate message `Open a rendered flowchart with explicit node declarations.` No Rename form appeared. The next palette marked Rename unavailable with the same explanation. Copy returned the exact original source. A separate supported explicit-source project completed keyboard Rename → Preview → Apply → Undo. The offered grouped-source editing alternative was not completed after this transition; changed Undo availability alone did not establish history loss.

<a id="e03"></a>
### E03: Advance-mode reset and resulting playback

| State | Observed result |
| --- | --- |
| Before reopening | Manual selected; Saved locally displayed. |
| Same saved project reopened in a fresh tab | Timed selected. |
| Present launched without changing the effective selector | Pause presentation displayed; timeline was already advancing; later reached Delivery focus at timeline 15. |
| Manual explicitly selected before Present | Overview displayed, Play presentation shown, timeline 0. |
| ArrowRight in explicit Manual mode | Delivery focus selected, timeline 5, with manual control retained. |

The November 24 session observed the reset twice. The follow-up compared automatic and manual startup behavior. It did not measure exact timing accuracy or establish that preference persistence was a documented contract.

<a id="e04"></a>
### E04: Correct process with a verbose review sequence

The four-step decision fixture expanded detailed step cards and connection fieldsets. Preview first required keeping/removing an existing connection; a label edit resolved that requirement. A subsequent validation required marking Deliver result as an end. Both guards were valid. The final exported source contained all four intended connections. The usability concern was scrolling and orientation between lengthy edit cards and review actions. There was no participant study, measured task-time result or novice error-rate claim, and the same process form was not retested November 25.

<a id="e05"></a>
### E05: Static export structure and public/private content

The November 24 review acquired seven formats. Static checks found a two-page PDF with image-based page bodies and no authored text layer/tag tree, and a two-slide PPTX using full-slide pictures with short scene descriptions. SVG and HTML correctly retained the authored title/subtitle. The supplied synthetic subtitle did not explain the graph, so preservation of it was positive evidence rather than a lost-description defect.

The synthetic private note was absent from inspected PDF streams, PPTX parts and audience HTML, and present in the editable project JSON as expected. These were scoped static-content checks. Native viewer, OCR and screen-reader behavior were not tested.

The November 25 Recovery fixture retained its meaningful public subtitle separately from private presenter notes in the UI. The chart reference retained its summary and data tables after reopening. Neither set of observations establishes the accessibility of new downloaded graph/chart outputs, whose bytes were not acquired in that follow-up.

<a id="e06"></a>
### E06: Duplicate command labels and compared destinations

Main palette search for `export` produced these entries:

```text
Download HTML presentation
Export diagram
Export diagram
```

Each Export diagram entry was selected separately. Both initial dialogs were titled `Take your diagram with you.` and exposed PNG, SVG, HTML, PDF, PowerPoint, Project and Mermaid. Both selected PNG, native frame, 2× resolution, included presentation frame and showed 2,910 × 772 for the tested Relationships state. The observation establishes indistinguishable labels and initial destinations, not identical handlers or equal downloaded bytes.

<a id="e07"></a>
### E07: Measured clipping and bounded keyboard alternative

| Measurement at 390 × 844 CSS pixels | Value |
| --- | --- |
| Export left x | 378.59375 |
| Export right x | 457.28125 |
| Export width | 78.6875 |
| Approximate visible width inside the viewport | 11.40625 |
| Document scrollWidth | 390 |
| Story state | Two scenes; Presentation advance selector present |

Focusing Export did not reveal the whole control. Tab from Present followed by Enter opened the export dialog. The dialog appeared scrollable in the inspected view; reaching its Download control at this width was not completed. The same button geometry recurred after reopening. At 768 × 1024 the header fit and the Canvas/Source/Style/Story navigation worked. Touch and real mobile devices were not tested.

## Coverage and remaining validation

The table records the completed review's original scope. **FAIL** means the named bounded review acceptance expectation was not met. It does not automatically establish a violation of a published specification or conformance standard. In particular, F03 uses a reviewer continuity expectation while the persistence contract is unknown. Rows are not a quality score or a pass-rate percentage.

| ID | Area | Depth | Result | Scope |
| --- | --- | --- | --- | --- |
| C01 | Orientation and route discovery | Verified | PASS | November 24 and 25: scratch, guidance, examples and local-save/export expectations found through the hosted UI. No participant study. |
| C02 | Scratch authoring and exact source | Verified | PASS | November 24 seven-node fixture; November 25 four-node recovery and exact grouped Rename fixture. Grouped Copy equality passed after the context change. |
| C03 | Error recovery and history | Verified | PASS | November 24 invalid-source repair and Undo. November 25 component Undo/Redo, detach/Undo and named checkpoint restore/Undo/Redo passed for the controlled states. |
| C04 | Local document reopening | Verified | PASS | Historical v2 JSON equality remains dated November 24. Current UI reopening retained the checked source content, Pill node, scene order/timings, target C, padding 56 and private note. Current whole-file equality not tested. |
| C05 | Guided process and relationship tables | Verified | PASS | November 24 decision/loop process completed. November 25 CSV with café, a quoted comma, repeated endpoints and four directed labels produced three nodes/four edges; missing target mapping blocked preview. |
| C06 | Examples and chart lifecycle | Verified | PASS | Historical sequence example checked. Current chart confirmed numeric Count, created a zero-based bar chart, then reloaded/reopened with Alpha 12 / Beta 8 / Gamma 5 and source table intact. |
| C07 | Styles and supported structural editing | Verified | PASS | Historical scoped node/edge styles; current Pill persistence and complete keyboard Rename → Preview → Apply → Undo on supported explicit source. |
| C07a | Initial grouped Rename eligibility | Verified | FAIL | F02: first command offered, then context changed and operation rejected with an immediate useful explanation. Exact source preserved. This is a scoped eligibility/interaction failure. |
| C08 | Workspace and panel controls | Verified | PASS | Historical widen/hide/show/splitter tests retained. Current double-click reset restored automatic panel widths; narrow Canvas/Source/Style/Story navigation exercised. |
| C09 | Manual and Timed presentation mechanics | Verified | PASS | Manual opened stopped, ArrowRight advanced, Escape exited. Timed opened playing and reached the second scene/end. Loop, fullscreen and precise timing benchmarks not run. |
| C09a | Reviewer expectation: advance-mode continuity | Verified | FAIL | FAIL against the reviewer continuity expectation: Manual reopened as Timed and automatic playback followed. The persistence contract is unknown, so this is not a proven published storage-contract violation. |
| C10 | Downloaded export content and structure | Verified | PASS | November 24: seven formats acquired, 23 export assertions passed and five original raster images inspected. Static and image-layer results are distinct from runtime and native-viewer claims. |
| C10a | Current portable import and semantic round-trip | Attempted / blocked | BLOCKED | Download-event/transfer access timed out; no current file bytes/path or completed import. A v3 backup control was activated separately, without transfer confirmation. No product failure inferred. |
| C10b | Offline HTML playback and separate SVG runtime | Blocked | BLOCKED | Historical static-content execution boundary remains. Self-containment checks do not establish offline execution. |
| C10c | Native Office and PDF viewer interoperability | Not exercised | NOT_RUN | Original embedded images were inspected; native PowerPoint/LibreOffice, PDF viewer and OCR behavior were not tested. |
| C11 | Bounded keyboard workflow and focus | Verified | PASS | Current pointer-free Rename/Preview/Apply/Undo completed. Escape restored opener focus in inspected flows. After preview, a subsequent Tab reached Apply. No broad focus-trap failure inferred. |
| C11a | Assistive technology and conformance | Not exercised | NOT_RUN | No screen-reader, WCAG or PDF/UA certification; accessible chart UI indicators and static graph-export findings are scoped evidence only. |
| C12 | Bounded diagram scale | Verified | PASS | November 24 deep-chain and wide-branch fixtures each rendered 25 nodes/24 edges with source restoration. Not a performance benchmark. |
| C12a | Instrumented performance | Not exercised | NOT_RUN | No browser latency/resource/Core Web Vitals/capacity measurements. Tool delays are not application performance data. |
| C13 | Responsive layout | Verified | FAIL | Current 1366 × 900, 768 × 1024 and 390 × 844 CSS viewports established. F07 clips Export at 390 with two scenes; 768 navigation works. The temporary viewport override was reset after testing. |
| C13a | Browser zoom and real mobile devices | Not exercised | NOT_RUN | Desktop responsive override does not establish browser zoom/reflow, touch input, mobile Safari/Chrome or device compatibility. |
| C14 | Independent evidence review and draft challenge | Verified | PASS | Separate new-evidence discovery preceded the frozen draft challenge. All seven findings and 24 scoped coverage rows were reviewed and adjudicated; unsupported implications were removed. Artifact checks are recorded separately and add no product coverage. |
| C15 | Components and named checkpoints | Verified | PASS | Inserted Delivery pipeline with two reviewed attachments, observed six nodes/eight edges, Undo three/four and Redo six/eight. Detach preserved source text, Undo restored the Detach component action/UI association availability. Checkpoint restored Obsidian and supported Undo/Redo. |
| C16 | Other discovered workflows | Seen only | NOT_RUN | Engineering files, external-assistant exchange, hostile/corrupt import cases, explicit migration preparation, layout-Apply recovery, every chart option and all scene controls were not completed. |

### Explicit remaining gaps

- Portable project import and semantic re-import round-trip: BLOCKED. The November 24 file-chooser problem and November 25 download-transfer timeout did not yield a verified import. Current UI reopening is a different check.
- Offline HTML playback and independent SVG runtime: BLOCKED by the retained static-execution boundary. Static self-containment and downloaded content were checked historically.
- Native PowerPoint/LibreOffice/PDF viewer interoperability and OCR: NOT_RUN. Original embedded scene images were inspected instead.
- Assistive technology, formal accessibility conformance, real mobile devices, touch input and browser zoom: NOT_RUN. Responsive desktop CSS dimensions and one complete keyboard task were tested.
- Instrumented performance, field metrics, resource use, load/capacity and exact playback timing: NOT_RUN. Browser-tool wall time is not website latency.
- Engineering-file workflows, external-assistant exchange, migration preparation, corrupt/hostile imports, all chart options, layout-Apply recovery, loop/fullscreen/reordering and exhaustive project-type combinations remain outside completed coverage.
- No repository or implementation audit, security assurance, compliance certification, or human participant study. No claim that every feature or every environment passed.

### How to close an item honestly

For each finding, record the exact revision tested and a disposition: reproduced and fixed; already fixed with the responsible commit/PR; unable to reproduce with recorded environment; design/capability work accepted or deferred with a reason; or blocked with the actual blocker. Link the focused test and the user-visible evidence. Preserve counterevidence and report partial results precisely.

A downloaded file is different from a dialog opening. Local reopening is different from portable import. Static format structure is different from native-viewer or offline execution. Desktop CSS viewport resizing is different from a real mobile device or browser zoom. An expert design hypothesis is different from a measured participant result.

## Provenance and independent review

The November 25 follow-up included separate new-evidence interpretation before a frozen-draft challenge. The challenge reviewed all seven findings and 24 coverage rows, followed by coordinating adjudication. It retained all seven findings while removing unsupported implications. This was independent evidence interpretation, not an independent live reproduction or participant study.

For this handoff, the original evidence archive was recovered without modification and verified before extracting. There were 113 archive entries and 112 manifest-listed file digests. The original authoritative structured findings were also checked by SHA-256. This verifies the source used to prepare the document; it adds no product test coverage.

| Preserved source | SHA-256 |
| --- | --- |
| `meridian-live-review-evidence-2026-11-25.zip` | `d1dc16c8f3ec5aabc8a7f584100f4ffd2fbb79385eda888c40c5fde24a228e43` |
| Authoritative follow-up findings JSON | `c08f0d86645cf32d5dfe6af95a117cdb26d103056a7145c523c81106d223b603` |

The public handoff intentionally contains curated synthetic evidence rather than raw browser-session records or large binary artifacts. The original report and archive remain the dated source record.
