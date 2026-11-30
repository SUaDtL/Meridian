# November 25 hosted review: agent handoff

The seven findings from the November 25 Meridian hosted-site follow-up remain outstanding in repository history. This handoff carries the completed review into the repository so an assigned agent can reproduce the findings, implement the appropriate changes, and record the result for each item.

- **Full review and synthetic fixtures:** [REVIEW.md](REVIEW.md).
- **Reviewed application:** [Meridian independent preview](https://suadtl.github.io/Meridian/).
- **Observation dates:** November 24 and 25, 2026. Each finding preserves its own evidence date and limitations.
- **Repository status checked:** November 30, 2026, before this handoff branch was created.
- **Implementation base:** [`fc6d937b1c5641c667f6bf2f5ea3e44e52344adb`](https://github.com/SUaDtL/Meridian/commit/fc6d937b1c5641c667f6bf2f5ea3e44e52344adb).

The original review used the hosted interface and ordinary user-facing exports. It did not inspect application source, repository files, storage internals or private APIs. This later handoff checked repository/PR metadata and engineering instructions. It did not repeat the live review, and the original hosted build identifier was not exposed.

## Has this already been fixed?

**No subsequent PR or main-branch change was found.** At the status check, comparing the merge commit of [PR #235](https://github.com/SUaDtL/Meridian/pull/235) with `main` returned `identical`, with zero commits ahead, zero behind and zero changed files. Searches for PRs created, updated or merged on or after November 25, and for open PRs, all returned no results.

There was substantial earlier work, which explains the possible confusion:

| PR | Merged date | Relationship to this review |
| --- | --- | --- |
| [#231: Fix project continuity, editing, presentation and export workflows](https://github.com/SUaDtL/Meridian/pull/231) | November 24, 2026 | Implements a different, earlier review with F01 through F20. Its IDs must not be used to close the seven findings in this handoff. |
| [#232: PDF and PowerPoint exports](https://github.com/SUaDtL/Meridian/pull/232) | November 24, 2026 | Predates the follow-up. The image-based export structure is part of the retained F05 evidence. |
| [#233: Per-connector layout spacing](https://github.com/SUaDtL/Meridian/pull/233) | November 24, 2026 | Predates the follow-up and does not establish resolution of these findings. |
| [#234: More room for Mermaid source](https://github.com/SUaDtL/Meridian/pull/234) | November 24, 2026 | Addresses desktop source-editor space. F07 concerns the story header's Export control at 390 pixels. |
| [#235: Notify ArbiterForge after release](https://github.com/SUaDtL/Meridian/pull/235) | November 24, 2026 | Latest merge before this handoff; release notification and documentation. |

This history check cannot assess unpublished local work or branches without a PR. It establishes that no later fix reached `main` and no open PR was found at the check. It does not substitute for reproducing the current UI.

## Work queue

| Order | Finding | Classification | Initial handoff status |
| --- | --- | --- | --- |
| 1 | F07: Export clipped in the 390-pixel story header | Medium / P2 observed layout issue | Reproduce, fix and verify pointer/keyboard completion |
| 2 | F03: Manual advance resets to Timed when reopened | Low / P2 observed continuity concern; persistence contract unknown | Decide and expose the preference contract, then verify startup |
| 3 | F01: Disabled primary backup action with a migration/recovery alternative | Low / P2 observed action consistency concern | Make the backup path clear and verify actual transfer/import separately |
| 4 | F02: Rename eligibility rejection occurs after a context change | Low / P2 observed command gating concern | Align initial eligibility and preserve source/context |
| 5 | F06: Duplicate Export diagram entries | Low / P3 observed command ambiguity | Consolidate or clearly distinguish the intended actions |
| 6 | F04: Long guided decision-and-loop form sequence | Historical Medium / P2 expert usability hypothesis | Assess a bounded design improvement; retain validation |
| 7 | F05: Public descriptions alongside graph exports | Info / P2 capability recommendation | Assess the existing description path and audience handoff |

F04 and F05 are design/capability items. They are not newly reproduced correctness defects or formal accessibility failures. F01 and F02 retain the lower severity and counterevidence established in the final adjudication.

## Assignment for the implementation agent

1. Read this handoff, the full review, and applicable repository engineering instructions. Work from the current base and keep the finding IDs scoped to this November 25 review.
2. Reproduce each observed issue using the supplied synthetic fixtures and relevant viewport. Record the exact commit, environment, actual result and any changed behavior before modifying it.
3. Implement F07, F03, F01, F02 and F06 in the order above. Make an explicit design decision for F04 and F05; record an implemented, deferred or rejected disposition with evidence and rationale.
4. Preserve source text, authored meaning, styles, scenes, private notes, local persistence, Undo/Redo, existing exports and keyboard behavior. Do not add project-format migrations or runtime services solely to satisfy a wording issue.
5. Verify each finding's acceptance criteria with meaningful targeted regressions. Keep button activation, file transfer, file inspection, re-import, native viewer behavior and assistive-technology validation as separate results.
6. Keep unrelated user projects intact. Use synthetic data and a disposable test workspace for destructive recovery/import cases.
7. Record PASS, FAIL, BLOCKED or NOT_RUN for the actual checks. Do not mark a blocked tool operation as a product defect, infer conformance from static structure, or use historical test totals as new evidence.
8. Before proposing a release, follow the repository's assemble/validation requirements and obtain the required green checks. Maintain the repository's release boundaries and obtain any separately required authorization for other repositories or domains.

### Completion checklist

- [x] F07. Reflow the header and verify the 390 × 844 export journey with pointer and keyboard.
- [x] F03. Persist Manual and Timed per project and verify presentation startup and controls after reopening.
- [x] F01. Make the primary backup available and verify a separate import with existing projects retained.
- [x] F02. Gate unsupported Rename in place and verify supported Rename, Preview, Apply, and Undo.
- [x] F06. Show one diagram export command and keep the direct HTML download identifiable.
- [x] F04. Repeat the four-step decision and loop and verify that branch and end validation still protect the preview.
- [x] F05. Carry author-written descriptions into audience exports and keep private notes in editable backups.

## Implementation and verification

The baseline was the Pages build from `136f03faddbf8ec365d88691cdfd9a107ce5cf10`, which adds only this handoff to `fc6d937b1c5641c667f6bf2f5ea3e44e52344adb`. The earlier PRs listed above predate the findings. Baseline and implementation checks used local production builds in headless Chromium 158 on Debian 13 with Node 24. The [focused browser regressions](../../../tests/browser/live-review.spec.ts) use synthetic fixtures in isolated contexts.

| Finding | Baseline result | Implementation result |
| --- | --- | --- |
| F07 | Reproduced. Export extended from x378.59 to x460.61 at 390 × 844. | PASS. Header controls and focus clearance checked from 320 to 1600 CSS pixels. At 390 × 844, Tab and Enter completed a PNG download, and pointer input completed an SVG download. |
| F03 | Reproduced. A fresh tab reopened as Timed and Present started playing. | PASS. The advance mode is stored in the editable project. Older projects open in Timed. Manual starts at scene one, and arrow keys change scenes. Timed starts playing, supports Pause and Play, and stops at the end. |
| F01 | Reproduced. The main backup was disabled and Migration offered a v3 download. | PASS. The main manager downloads the current guided project and can duplicate it. A separate context imported the actual backup bytes and exported equivalent project data with a new ID and revision. Source, Unicode labels, connector count, styling, scene data, private notes, public description and advance mode survived. Its existing project remained visible. |
| F02 | Reproduced. The first Rename changed the editor before showing the eligibility message. | PASS. The exact grouped fixture shows a disabled Rename with a source-form explanation before any context change. Repeated attempts retain the exact editor text. The guided fixture still supports keyboard Rename, Preview, Apply, and exact-source Undo. |
| F06 | Reproduced. Export search returned two Export diagram entries. | PASS. Export search returns one Export diagram command and one separately named HTML presentation action. The diagram command opens the normal format picker. |
| F04 | The original four-step process completed with the expected topology after resolving the edge and end checks. | PASS for the bounded interaction. The decision step shows its outgoing branches and an Add branch action. The preview footer stays reachable and validation can focus the affected step or connection. Pointer and keyboard journeys each resolved the three validation states and created the expected four edges. Participant usability testing remains NOT_RUN. |
| F05 | The handoff documented the original export bytes and described the proposed capability. | PASS for the delivered formats. The authored subtitle and scene description produce a selectable UTF-8 outline and a readable description in offline HTML. The release fixture explicitly describes the feedback implied by the two arrowheads. PowerPoint picture alt text carries the scene description. The audience text, HTML and PowerPoint XML exclude the synthetic note, which remains in the editable backup. PDF stays image-based and can be shared alongside the outline. |

The checked HTML ran from a local file in an offline browser context, including keyboard disclosure and scene navigation. SVG content was inspected in the completed narrow download. Native mobile devices, browser zoom, native Office and PDF viewers, screen-reader behavior, and accessibility conformance are NOT_RUN for this implementation. The original review's evidence and broader coverage limits remain in [REVIEW.md](REVIEW.md).

## Handoff verification

The original evidence archive was recovered and its SHA-256, safe paths and all 112 manifest-listed file digests were verified before preparing this handoff. The original structured review matched its retained SHA-256. The full review contains the findings, fixture inputs and curated observation summaries needed for implementation; the original raw archive remains unchanged.

The handoff commits preserve the dated review. The subsequent implementation commit records the product changes and fresh test evidence.
