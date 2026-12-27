---
title: Case Converter - Convert camelCase, snake_case and kebab-case Online | Multi-Tools
description: Free online case converter. Switch between camelCase, PascalCase, snake_case, kebab-case, CONSTANT_CASE and nine naming styles in real time, with multi-line batch support.
keywords:
  - case converter
  - camelCase to snake_case
  - naming convention
  - kebab-case
  - text case tool
h1: Case Converter
intro: Case Converter splits any naming style into words and instantly outputs nine common formats including camelCase, PascalCase, snake_case, kebab-case, CONSTANT_CASE, and Title Case. Multi-line input is converted line by line, which makes it handy for cleaning up variable names, database fields, file names, and constants.
steps:
  - Enter one name per line on the left, mixing camelCase, underscores, hyphens, or spaces freely.
  - Nine results appear instantly on the right, with the detected word count shown at the top.
  - Click any result card to copy that format, or use Copy all to export everything at once.
  - Each line is converted independently, so the original line structure is preserved.
faq:
  - q: How are camel-case and acronym boundaries detected?
    a: Separators are inserted where lowercase meets uppercase and where a run of capitals meets a lowercase letter, then the text is split on non-alphanumeric characters, so both userName and XMLHttpRequest split correctly.
  - q: What happens to Chinese text?
    a: Chinese has no letter case, so consecutive Chinese characters are kept as one word. They join as a single segment in underscore and hyphen formats and stay unchanged in the others.
  - q: Is my text uploaded?
    a: No, splitting and joining happen locally in your browser with no network requests.
  - q: Can I convert in bulk?
    a: Yes. Each line is a separate entry converted independently, and results keep the same line order, which suits whole field lists.
related:
  - text-line-tool
  - text-formatter
  - word-counter
updated: 2026-12-27
---

## Use cases

When an API returns snake_case fields, frontend code expects camelCase, and database constants require CONSTANT_CASE, paste the whole field list once instead of editing every name by hand and risking typos. Multi-line mode keeps the original order, so the output lines up with the source file during migrations or style cleanups.

The splitter handles acronym boundaries too, so names like HTTPResponseCode are not broken into single letters. To also remove blank lines, deduplicate, or sort the list, follow up with the text line tools.
