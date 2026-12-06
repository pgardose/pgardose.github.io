---
title: RetroBoard
order: 2
tier: front
pitch: A real-time retro board where a whole team moves sticky notes, votes and sees each other's cursors live.
blurb: "A live retro board: shared notes, votes and cursors"
role: Solo project. I built the canvas, the notes and the real-time sync.
hardPart: Real-time sync with Yjs, so notes, votes, cursors and reveal mode stay identical for everyone at once.
stack: [React, TypeScript, Yjs, Tailwind]
repo: https://github.com/pgardose/Retro_board
screenshots:
  - src: ../../assets/projects/retroboard/board.png
    alt: RetroBoard with two sticky notes in the Needs Improvement column, an upvote on one, and the Reveal Notes button.
    caption: Notes from other people stay blurred until the facilitator reveals them.
---

## What it does

RetroBoard is a collaborative retrospective board for agile teams. Everyone in the room adds, drags and votes on sticky notes across the classic columns (Went Well, Needs Improvement, Action Items), and every change shows up for everyone instantly.

- **Live collaboration:** cursors, notes and votes stay in sync for every participant, with presence showing who is online.
- **Infinite canvas:** pan by dragging empty space, zoom with Ctrl/Cmd + scroll anchored to the cursor.
- **Sticky notes:** drag from anywhere on the note, press Escape to cancel a drag, and new notes focus their text box straight away.
- **Columns:** a note snaps to a column based on where you drop it.
- **Voting and reveal mode:** upvote what matters; reveal mode hides everyone else's notes until the facilitator shows them.
- **PNG export:** the whole board at full resolution.

## How it works

- `useMultiplayerRoom` is a custom hook that wraps Yjs. Every mutation (add, move, edit, delete, upvote) writes straight to the shared Yjs document, and presence (cursors, colours, names) goes through Yjs awareness.
- The canvas is a fixed 4000×3000 surface moved with CSS `translate` and `scale`. Pointer events are converted to canvas space with `(clientX - translate) / scale`, so note positions mean the same thing on every screen.
- Zooming recalculates the translation so the point under the cursor stays put.
- Bringing a note to the front sets its `zIndex` to the current maximum plus one, which keeps stacking consistent for everyone.

## Challenges

The hard part was real-time sync. Two people can drag, edit and vote on the same note at the same moment, and the board has to agree afterwards without a server deciding who wins. Yjs handles the merging, but the app's state has to be shaped so every action is a clean change to the shared document, and local-only state (like a drag in progress) has to stay out of it.

## What I learned

<p class="placeholder">Placeholder: add 2–3 lines on what RetroBoard taught you.</p>
