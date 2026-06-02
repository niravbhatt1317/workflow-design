# Handoff — 2026-05-27

## Context from CLAUDE.md to read first
- **V8 architecture section** — keyboard model, `KBBlank`, `activeStep`/`activeField`, `WhatNextBar`, `INLINE_PARAM_FIELDS`. All V8 changes this session touch this area.
- **V7 architecture section** — V8 is built on V7's rail/indent/icon system; the `AddDot` hover card pattern was ported from V7 to V8 this session.
- **Project structure** — V7 and V8 are single large files, intentionally co-located.

## What we worked on this session
Three focused improvements to V8 (keyboard-flow variant) and a nav reorder in App.jsx. V8 is the primary prototype and received all the meaningful changes.

## Completed
- **V8 empty-canvas keyboard activation** — pressing `Enter`, `↑`, or `↓` on an empty canvas (no steps yet, no input focused) now creates the trigger step and immediately opens the module dropdown, so the user never has to touch the mouse to start a workflow.
- **V8 AddDot hover info card** — hovering over an option in the `+` step menu now shows a `NodeInfoCard` to the right, matching V7's behaviour exactly. Uses an 80ms grace timer so the mouse can cross the gap without the card vanishing.
- **Nav reorder + V3 removed** — `App.jsx` VARIANTS array reordered to V8 → V7 → V5 → V4 → V6 → V2 → V1; V3 (dark theme) removed from the nav and its import dropped; default active tab changed from V1 to V8.

## In progress
Nothing mid-flight — all three changes are complete and the build passes cleanly.

## Next steps
- Continue refining V8 interactions — possible areas: step-to-step keyboard navigation (Tab/arrow between steps, not just fields within a step), view-mode polish, or the "what-if simulation" feature noted in the competitive analysis as a gap no competitor fills.
- Consider whether V7 should also get the empty-canvas keyboard shortcut for consistency.
- V3 is still present as a source file (`src/variants/v3-minimal-dark/`) — decide whether to delete it entirely or keep it archived.

## Decisions made
- **V8 empty-canvas listener guards against focused inputs** — checks `document.activeElement.tagName` before firing, so typing in the workflow name field doesn't accidentally create a step.
- **Removed V3 from nav (not from disk)** — user specified the exact variant list; V3 was simply excluded. The file is still on disk in case it's needed later.
- **Default tab is now V8** — changed `useState('v1')` → `useState('v8')` in App.jsx to open on the primary prototype.

## Gotchas & notes
- V7 and V8 are intentionally single large files — do not split into sub-components without a deliberate reason.
- All data lives in `src/data/mockData.js` — never add data logic inside component files.
- Rail lines use `bottom: -Npx` (not `height: calc(100% + N)`) — percentage height on absolutely-positioned elements inside auto-height containers is unpredictable. Do not change this.
- `lastRailIdxByLevel` is computed via an IIFE in render (not state) to avoid stale closure issues — keep it that way.
