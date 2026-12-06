---
title: NoteMaster AI
order: 3
tier: front
pitch: A study assistant that summarizes your notes and PDFs, answers questions about them and quizzes you.
blurb: Summarizes your notes and PDFs, then quizzes you
role: Front-end and back-end programmer in a team of four.
hardPart: Getting a usable quiz out of Gemini by stripping code fences, extracting the JSON and validating every question before it reaches the page.
stack: [Laravel 12, PHP, Blade, Tailwind, Gemini API]
team: Team of 4
repo: https://github.com/pgardose/Notemaster-Laravel-Version
screenshots:
  - src: ../../assets/projects/notemaster-ai/summarize.png
    alt: NoteMaster's summarize screen with a text area for notes and an upload area for PDF or TXT files.
    caption: Paste notes or upload a PDF/TXT file to get an AI summary.
  - src: ../../assets/projects/notemaster-ai/side-by-side.png
    alt: The original text and the AI summary shown side by side.
    caption: The original and the summary side by side.
  - src: ../../assets/projects/notemaster-ai/chat-drawer.png
    alt: A slide-in chat drawer answering a question about a note.
    caption: Ask follow-up questions about any note.
  - src: ../../assets/projects/notemaster-ai/quiz.png
    alt: A generated multiple-choice quiz with correct and wrong answers marked in green and red.
    caption: A five-question quiz generated from a saved note.
  - src: ../../assets/projects/notemaster-ai/notes-grid.png
    alt: The notes library as a grid of cards with search and tag filters.
    caption: The notes library with search and tag filters.
---

## What it does

NoteMaster AI is a web study assistant built with Laravel and the Google Gemini API, made as a final project with a team of four.

- **AI summaries:** paste notes or upload a PDF/TXT file and get a clean, structured summary.
- **Chat about a note:** a slide-in drawer for context-aware follow-up questions.
- **Quiz generator:** a five-question multiple-choice quiz from any saved note, with instant right/wrong feedback.
- **Tags:** colour-coded tags to organize and filter notes.
- **Guest mode:** try summarizing and chatting without an account.
- **Accounts:** register, log in and log out with Laravel's built-in auth.

## How it works

- **Back end:** Laravel 12 on PHP 8.2. Controllers for auth, notes, chat, tags and quizzes; an `AiService` that talks to Gemini for summaries and chat; a `FileParserService` that extracts text from PDF and TXT uploads.
- **Data:** users have many notes, notes have many chat messages, and notes and tags are many-to-many through a pivot table. MySQL in production, SQLite locally.
- **Front end:** Blade templates, Tailwind and plain JavaScript calling a small JSON API (summarize, notes, chat, tags, quiz). The guest chat endpoint is stateless and saves nothing.

## My role

I was the front-end and back-end programmer. My teammates handled quality assurance, project management and documentation.

## Challenges

Language models answer in free text, but a quiz needs questions with options and one right answer. The quiz endpoint strips Markdown code fences from Gemini's reply, pulls out the JSON, decodes it and checks each question (options present, answer normalised) before anything is shown. If too few questions survive, the user gets a clear "try again" message instead of a broken quiz.

## What I learned

<p class="placeholder">Placeholder: add 2–3 lines on what NoteMaster AI taught you.</p>
