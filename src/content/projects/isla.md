---
title: Isla
order: 5
tier: back
pitch: A GBA-style island adventure in Java where you fix real Java bugs to repair a glitching world.
blurb: An island adventure where you fix real Java bugs
role: Coding, architecture and debugging in a team of four.
hardPart: Keeping the whole game testable without a window, by drawing everything through a small Renderer interface.
stack: [Java, JavaFX]
team: Team of 4
repo: https://github.com/pgardose/Isla
screenshots:
  - src: ../../assets/projects/isla/explore.png
    alt: Top-down pixel-art island with the player, palm trees and a gold objective strip at the top.
    caption: Exploring, with the objective strip showing the next story step.
  - src: ../../assets/projects/isla/puzzle.png
    alt: A debug puzzle showing a broken line of Java and four possible fixes.
    caption: A cursed code stone. A wrong fix explains why it is wrong.
  - src: ../../assets/projects/isla/dialogue.png
    alt: A story dialogue box with an islander speaking.
    caption: Story dialogue.
  - src: ../../assets/projects/isla/glitch-bridge.png
    alt: A bridge drawn as glitched tiles that cannot be crossed yet.
    caption: The glitched east bridge, before its stone is fixed.
  - src: ../../assets/projects/isla/village.png
    alt: A village of huts where the villagers are stuck in a loop.
    caption: The looping village.
  - src: ../../assets/projects/isla/journal.png
    alt: The journal panel listing the chapter, goal, shards and clues.
    caption: The journal tracks chapters, shards and clues.
  - src: ../../assets/projects/isla/accusation.png
    alt: A screen asking who broke the Idol, with four suspects to choose from.
    caption: Name the culprit from your clues.
  - src: ../../assets/projects/isla/menu.png
    alt: The main menu over an animated sunset with a pixel-letter ISLA logo.
    caption: The main menu.
---

## What it is

Isla is a 2D top-down island adventure in the style of a Game Boy Advance game, built as a Java OOP course project. You walk a tile-based island, buy items on a limited budget, manage a small inventory, help islanders with quests and fix broken code to earn money.

The story campaign, **The Broken Source**, has three chapters across three islands. Someone cut the island's Golden Idol into three shards and the world started to glitch: a bridge won't draw, a village repeats "Lovely day!" forever and a jungle grows without end. Each **cursed code stone** is a real Java bug (a loop that never runs, a `while` that never ends, `equals` vs `equalsIgnoreCase`, recursion with no base case, integer division). Fixing one changes the map on the spot, and the clues lead to a culprit you have to name.

## My role

Team of four. I did the coding, the architecture and the debugging. My teammates handled the manuscript and testing, the art style, and the diagrams.

## Architecture

- **Model** (`isla`): entities, players, NPCs, vendors and quest givers, items, inventory, shops, quests (fetch, debug puzzles, gather-the-shards and the final accusation) and the story's chapters.
- **World** (`isla.world`): the tile map loaded from a plain-text file, movement, collision and interaction.
- **Game** (`isla.game`): the app flow (menu, settings, playing), the game session as a small state machine of screens, and the seed data for the whole story.
- **Data** (`isla.dao`): a `Repository<T>` with in-memory and JDBC implementations that pass the same contract tests. Saves go to a built-in H2 database with no setup, or to MySQL if configured.
- **UI** (`isla.ui`): the only package that imports JavaFX.

Everything else draws through a small `Renderer` interface, so the whole game is unit-tested without opening a window. All the art is drawn in code: 16×16 sprites written as letter grids over a 16-colour palette, rendered at 480×272 and scaled up 2× with no smoothing.

## Challenges

Testing a game is hard when the logic is tangled with drawing. Splitting rendering behind an interface made it possible to test every screen with plain key inputs and a recording renderer, including a test that plays the whole story by walking the island tile by tile, fixing every stone and reaching the ending.

## What I learned

<p class="placeholder">Placeholder: add 2–3 lines on what Isla taught you.</p>
