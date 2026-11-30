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

- [ ] F07: All essential header controls and focus indicators remain visible at 390 × 844; pointer and keyboard can reach and complete export. Check surrounding breakpoints.
- [ ] F03: Manual/Timed persistence or startup semantics are explicit and tested across reopening, arrow navigation, Pause/Play and scene end.
- [ ] F01: Primary backup availability is clear. Verify the downloaded file and a separate import without changing unrelated projects.
- [ ] F02: Unsupported Rename is gated before a context change; supported Rename, preview, apply and Undo continue to work.
- [ ] F06: Export command results identify each purpose unambiguously.
- [ ] F04: Repeat the exact four-step decision-and-loop journey and document the design disposition without weakening validation.
- [ ] F05: Document the public text alternative and scene-description decision; keep private notes excluded from audience-facing exports while preserving them in editable project backups, and scope accessibility claims to actual viewer/AT checks.
- [ ] Update this checklist with evidence, remaining gaps and the final disposition of every finding.

## Handoff verification

The original evidence archive was recovered and its SHA-256, safe paths and all 112 manifest-listed file digests were verified before preparing this handoff. The original structured review matched its retained SHA-256. The full review contains the findings, fixture inputs and curated observation summaries needed for implementation; the original raw archive remains unchanged.

This PR initially adds documentation for assignment. Product implementation and fresh product-test results belong in the agent's subsequent commits. Creating or merging these documents alone does not resolve the findings.
