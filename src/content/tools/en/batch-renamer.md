---
title: Batch Renamer and ZIP Download - Rename Files Online | Multi Toolbox
description: Free online batch renamer with template variables, sequence numbers, dates, and find-and-replace rules. See a live before-and-after preview with duplicate detection, then download a ZIP without uploading files.
keywords:
  - batch renamer
  - filename template
  - bulk rename files
  - ZIP download
  - sequential numbering
h1: Batch Renamer and ZIP Download
intro: This tool renames a batch of files using composable template variables and cleanup rules. The right pane shows a live before-and-after comparison and flags duplicate names; once confirmed, the original files are packed into a ZIP under their new names. Useful for organizing assets, reports, and archived attachments.
steps:
  - Select multiple files; you can add more in several batches.
  - Combine variables in the filename template, or click a variable chip to insert it.
  - Set start index, digit padding, date format, find-and-replace, case, and whitespace rules.
  - Check the comparison table and adjust the template if any duplicate rows are highlighted in red.
  - Click Download ZIP, or copy the new filename list first for your records.
faq:
  - q: Which template variables are supported?
    a: "{name} is the original name without extension, {index} the zero-padded sequence, {date} the date, {ext} the extension without the dot, and {orig} the full original name. Plain text can be mixed in freely."
  - q: Are original extensions kept?
    a: "Yes, by default. Uncheck keep extension to output only the template result when you want to change the extension as well."
  - q: Why is downloading blocked when there are duplicates?
    a: Files with the same name would overwrite each other inside a ZIP and cause data loss. Conflicts are detected case-insensitively and highlighted before packing.
  - q: Are files uploaded?
    a: No. Renaming only computes new names, and packing writes the original files into a ZIP generated in the browser, entirely locally.
related:
  - list-cleaner
  - sqlite-viewer
  - csv-chart
  - text-polisher
updated: 2026-12-28
---

## Common templates

`{index}_{name}` produces 001_productshot, while `{date}_{index}` produces 20261228_001, and `{name}_{ext}` lets you restyle only the stem. Combined with find-and-replace and whitespace-to-underscore, messy filenames exported from chat apps, cameras, and different systems become consistent.

Characters that Windows forbids, such as slash, backslash, colon, asterisk, question mark, quotes, angle brackets, and pipe, are replaced with underscores, and leading dots are stripped so the result is always savable.
