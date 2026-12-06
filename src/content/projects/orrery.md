---
title: Orrery
order: 1
tier: front
pitch: A 3D galaxy map of your codebase that turns into a control surface for Claude Code.
blurb: A 3D map of your codebase that steers Claude Code
role: Personal project. I designed it and wrote the code, from the parsers to the 3D view.
hardPart: Building the map from real imports, parsed with tree-sitter across four languages, so it is precise enough to plan a change on.
stack: [TypeScript, React, three.js, react-force-graph-3d, tree-sitter, Claude Agent SDK, MCP]
status: In active development
updated: 2026-12-06
privateNote: Code private
thumb: ../../assets/projects/orrery/galaxy-run-report-crop.png
screenshots:
  - src: ../../assets/projects/orrery/galaxy-run-report.png
    alt: Orrery's galaxy view with two folder clusters joined by an import line, and the side panel showing a finished run with planned and changed files.
    caption: After a run, the side panel lists what was planned and changed, any surprises, and what was planned but left untouched.
---

## Why I built it

AI writes code fast. Keeping track of what it built, where things live and what a change will break is the hard part. Orrery maps a project from its real imports and turns that map into a control surface for Claude Code.

The idea comes from the holographic workshop in the Iron Man films: you **see** the whole system, **point at** a part, **say** what you want, and the system **does it** and shows you the result. The map is something you act on, not just a picture.

## The loop

1. **See.** The project opens as a 3D galaxy. Clusters are folders and lines are real imports.
2. **Select.** Click any cluster or file. The side panel shows exactly what it uses, what uses it and what could break.
3. **Draft.** Describe the change in a sentence. Orrery drafts a prompt with the right structural context: the selected files, what they depend on, what depends on them and what is at risk.
4. **Review.** Edit the prompt. Nothing is sent until you click send. At send, Orrery records the current git `HEAD`.
5. **Run.** Claude Code makes the change. Files it touches pulse orange live on the map. Commands that need approval show up as Approve/Deny cards.
6. **Check.** A planned-vs-actual report: what changed as expected, what changed by surprise, which files were created or deleted, and how imports changed. Each changed file has a diff against the `HEAD` recorded at send.

Orrery never commits or reverts anything. You keep or discard the changes with git.

## Architecture

Orrery is a local app that runs in the browser. A Node server on your machine parses and watches the repo, drives Claude Code through the Claude Agent SDK, serves the web UI and exposes the map over MCP. I picked this over a VS Code extension because a cramped webview fights a full-screen 3D view, and the same UI can later be wrapped as a desktop app.

- **Parsing:** tree-sitter reads the source and resolves imports. Structure comes from real parsing only; AI is used for file summaries and prompt drafting, never to invent graph edges.
- **Languages:** TypeScript/JavaScript (including `tsconfig` path aliases), Python (including `src/` layouts and relative imports), HTML/CSS (`<script>`, `<link>`, `@import`, JS-to-CSS imports) and PHP/Laravel (PSR-4 `use`, routes to controllers, `view()` to Blade, Blade `@extends`/`@include`/components).
- **3D view:** React with react-force-graph-3d on three.js. Detail stays hidden until you fly in, so the default view never turns into a hairball.
- **Live updates:** the map updates as files change on disk, whether Claude or you changed them.
- **MCP server:** Claude Code can query the same map from the terminal with `overview`, `get_dependencies`, `get_dependents` and `impact`.

## Safety by design

- Orrery never changes the repo on its own. Code changes only happen in runs you start, from a prompt you reviewed.
- File edits are allowed only inside the open project, and never under `.git/`, `.claude/` or `.orrery/`. Anything outside those bounds becomes an Approve/Deny card.
- Shell commands and every other tool need your approval in the Orrery UI, whatever your Claude settings say.
- The server listens only on `127.0.0.1` and rejects requests from other origins.

## Challenges

- **A map you can plan on.** If you can't tell exactly what depends on what, the galaxy has failed. Every language needs its own resolver: path aliases, PSR-4 autoloading, Laravel routes and Blade views all hide the real dependency behind a convention.
- **Crediting changes correctly.** For approved shell commands, Orrery compares mapped files before and after the command (modification time, size, disappeared files, new untracked files) to say which files the command changed.
- **Keeping the user in charge.** Live orange pulses, the Approve/Deny cards and the planned-vs-actual report all exist so a run is never a black box.

## What I learned

<p class="placeholder">Placeholder: add 2–3 lines on what building Orrery taught you.</p>
