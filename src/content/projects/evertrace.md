---
title: EverTrace
order: 6
tier: back
pitch: A desktop inventory and sales app for a clothing store, from stock levels to a sales calendar.
blurb: Stock and sales for a clothing store, on the desktop
role: Solo project. I built the app end to end.
hardPart: A transaction-safe checkout, so an item can never be sold twice, even with two windows open.
stack: [JavaFX, SQLite, Maven]
repo: https://github.com/pgardose/EverTrace
---

## What it does

EverTrace is a standalone desktop app for running a small clothing store's stock and sales. It needs no server: a single SQLite file holds the inventory, the order history and the item photos.

- **Dashboard:** live totals (items, low stock, out of stock, inventory value) and a needs-attention table.
- **Inventory:** add, edit, restock and archive items by category, with photos and SKUs generated from category, colour and size.
- **Checkout:** build a cart from in-stock items and confirm a sale.
- **Sales calendar:** sales per day, week or month; click a day for its hourly chart and orders.
- **Accounts:** an owner sign-in with a one-time **recovery code** for resetting a forgotten password.

## How it works

The code is split into models, DAOs (JDBC + SQLite), services for the business rules (checkout, dashboard stats, restock) and JavaFX screens. Restocks, sales and cancellations are logged as audit rows. Removing an item that has history archives it instead of deleting it, so past sales stay intact.

## Challenges

**Transaction-safe checkout.** Every sale runs as one database transaction that re-checks live stock, deducts it and writes an audit row. If anything fails, nothing changes, and an item can't be sold twice even if two windows are open at once. Cancelling an order works the same way: it restocks the items and logs the cancellation in one transaction.

## What I learned

<p class="placeholder">Placeholder: add 2–3 lines on what EverTrace taught you.</p>
