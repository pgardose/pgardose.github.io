---
title: SnapNote
order: 4
tier: back
pitch: A mobile notes app where you photograph your notes, Gemini transcribes them, and math comes back as rendered LaTeX.
role: Main developer; a classmate also contributed.
hardPart: Keeping math intact from a photo to the screen, transcribed as LaTeX and rendered in the app, while everything stays on the phone.
stack: [Flutter, Dart, sqflite, Gemini]
repo: https://github.com/UIC-CCS-MOBILE-DEVELOPMENT-2026-2027/Snapnote
---

## What it does

SnapNote is a local-only study notes app. You organize notes into **subjects**, each holding many **entries**. An entry can be typed, or captured as a photo and transcribed by the Gemini API. Math is kept as LaTeX (`$...$` inline, `$$...$$` block) and rendered in the app.

There's no APK to download on purpose: the app reads its Gemini key from a bundled file, so a public build would expose it. The demo video shows it running instead.

## Design choices

- **No login and no cloud sync.** All data lives in a local SQLite database (sqflite) on the phone.
- **Gemini only for transcription.** Photo to text, nothing else.
- **Math as LaTeX,** rendered with `flutter_math_fork`.

## How it works

The flow is Home (subjects) → Subject (its entries) → Capture (camera or gallery, preview, retake) → Entry editor. Capture is the only way to add a photo, and the editor transcribes it automatically when it opens. Typed entries skip straight to the editor, which has a preview toggle for the rendered LaTeX.

- **Data:** `Subject` and `Entry` models, a `DatabaseHelper` for the schema and repositories that the screens use. Entries belong to a subject with `ON DELETE CASCADE`, and deleting an entry also deletes its copied photo, so the database row and the file are cleaned up together.
- **Errors:** failed saves and deletes show a SnackBar instead of failing silently, and a failed save keeps your typed text on screen. A free-tier rate limit gets its own message telling you to wait and try again.

## What I learned

<p class="placeholder">Placeholder: add 2–3 lines on what SnapNote taught you.</p>
