---
title: Flip Tracker
order: 7
tier: back
pitch: A local web app for flipping used PC parts that shows the real profit after bundle splits, expenses and your time.
blurb: Real profit on used PC parts, down to the centavo
role: Solo project. I designed it and wrote the code, from the SQL to the HTMX pages.
hardPart: Splitting a bundle's price across its parts so the shares always add up to exactly what was paid, using integer centavos instead of floats.
stack: [Python, FastAPI, HTMX, SQLite, Jinja2, pytest]
status: In active development
updated: 2026-12-07
privateNote: Code private
---

## What it does

Flip Tracker is for people who flip used PC parts: buy on FB Marketplace, clean, test and resell. It follows every part from purchase to sale, shows the **real** profit once bundle splits, expenses and your time are counted, and helps you decide what to pay for the next part. Everything runs on your own computer, and your data is one SQLite file you can back up anywhere.

- **Purchases and bundles:** log a single part or a bundle. The price is split across the items in proportion to their expected resale price, with a live preview and hand overrides.
- **Product catalog:** "RTX 3060 12GB" stays one product whichever brand's card it is, and autocomplete stops a second spelling of it.
- **Item lifecycle:** Bought → Testing/Cleaning → Listed → Reserved → Sold, plus Kept, Defective and Returned, each change with an editable timestamp.
- **Expenses and time:** gas, shipping, repairs and marketplace boosts attach to an item, a purchase or a sale and are split automatically. There's an optional ₱/hour rate for your time.
- **Price check:** typical asking price from your market notes, your own sold prices and a suggested maximum buy price, with the number of data points behind each figure.
- **Dashboard:** profit per month (an SVG chart drawn on the server, no JavaScript chart library), money tied up in stock, average ROI and days to sell, stale listings, and the best and worst product types.

## How it works

The app is split into layers, and each one only uses the layer below it:

- **Web** (`web/`): FastAPI routes with Jinja2 templates and HTMX. Routes stay thin, so a second front end, such as a planned Telegram bot, only has to call the same services.
- **Services** (`services/`): validation, business logic and writes, each workflow in one database transaction.
- **Domain** (`domain/`): pure functions on plain values for the cost split, profit and pricing. No SQL and no web, which makes them fast and easy to test.
- **Repository** (`repository/`): every SQL query, hand-written, over the standard-library `sqlite3`, with numbered migrations applied on startup.

HTMX, Pico CSS and the chart code are vendored, so the app works offline. Tests run with pytest on a fresh in-memory database each, and CI runs pytest, ruff and mypy (strict on the business logic) on Windows and Ubuntu.

## Challenges

**Money that adds up.** A bundle split has to add up to exactly what was paid, but floating point can't represent most decimal amounts (`0.1 + 0.2 != 0.3`). All money is stored as integer centavos, and converted only at the edges: input is parsed with `Decimal` (accepting `12,345.50`, `₱12,345` and Marketplace-style `12k`) and output is formatted as pesos. A split multiplies first, floor-divides, and gives the leftover centavos to the highest-weight item, so the shares always sum to the total and tests can compare with `==`.

## Design decisions

Each choice is written up as an architecture decision record in the repo: raw SQL instead of an ORM, money as integer centavos, Asia/Manila local timestamps, and HTMX instead of a JavaScript framework.

## What I learned

<p class="placeholder">Placeholder: add 2–3 lines on what Flip Tracker taught you.</p>
