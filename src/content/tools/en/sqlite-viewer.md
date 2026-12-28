---
title: SQLite Viewer - Open .db Files & Export CSV Locally | Multi-Tools
description: Free local SQLite viewer. Open .db / .sqlite files in your browser, browse tables, run read-only SELECT queries, and export results to CSV without installing software or uploading data.
keywords:
  - sqlite viewer
  - open db file online
  - sqlite to csv
  - browser sqlite
  - database viewer
h1: SQLite Viewer
intro: Powered by an in-browser SQLite WASM engine, this tool opens .db, .sqlite, and .sqlite3 files locally, lists all tables, previews up to 500 rows, runs read-only SELECT / WITH / PRAGMA queries, and exports results as UTF-8 CSV with BOM.
steps:
  - Click or drop a SQLite database file; the local WASM engine loads on first use.
  - Pick a table on the left to preview rows, or type a single read-only SQL query and press Enter.
  - Click Export CSV to save the current table or query result in an Excel-friendly format.
faq:
  - q: Can I edit the database?
    a: No. Only single read-only statements are allowed (SELECT, WITH, PRAGMA, EXPLAIN), so no write queries are ever executed.
  - q: Will large tables load completely?
    a: For responsiveness the preview shows up to 500 rows. Add WHERE and LIMIT in SQL to inspect specific ranges.
  - q: Will Chinese text in CSV look garbled in Excel?
    a: No. Exports include a UTF-8 BOM so Excel detects the encoding automatically.
  - q: Is my database uploaded?
    a: No. Parsing and querying run entirely inside the local WASM engine in your browser.
related:
  - csv-chart
  - table-converter
  - encoding-converter
updated: 2026-12-28
---

## Use cases

Inspect a local app database, verify scraped records, or export one table to CSV for further analysis without installing a desktop client. Because the file is opened in memory inside your browser, production backups or sensitive datasets never leave your machine.
