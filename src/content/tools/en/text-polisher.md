---
title: Text Polisher & Style Normalizer - CJK Spacing and Punctuation | Multi-Tools
description: Clean up text with deterministic local rules. Remove invisible characters, normalize CJK and Latin spacing, punctuation, whitespace, and common typos with live preview and no upload.
keywords:
  - text polisher
  - chinese english spacing
  - punctuation normalizer
  - remove zero width characters
  - text cleanup
h1: Text Polisher & Style Normalizer
intro: Normalize drafts using predictable, rule-based cleanup. Remove zero-width characters and BOM, add spacing between CJK and Latin or numeric text, unify punctuation, collapse duplicate marks and excess whitespace, and optionally fix a small set of common typos. Every rule is toggleable with a live preview.
steps:
  - Paste your text or load the sample, then toggle any of the five rules.
  - Review the live output along with the changed line count and character delta.
  - Copy the result or download it as a TXT file.
faq:
  - q: How is this different from AI rewriting?
    a: It applies explicit, predictable formatting rules instead of rewriting your meaning. It needs no network call and never uploads text, making it ideal for pre-submission cleanup.
  - q: Will CJK/Latin spacing damage code or URLs?
    a: The rule only inserts a single space between CJK characters and Latin letters or digits, leaving existing spaces and punctuation untouched. Turn it off when handling code or URLs.
  - q: Is typo correction enabled by default?
    a: No, to avoid altering proper nouns. Enable it when needed; it covers only a short list of frequent Chinese typos and duplicated characters.
  - q: Is my text stored or uploaded?
    a: No. All rules run locally in your browser and the text clears on refresh.
related:
  - text-formatter
  - text-line-tool
  - text-masker
updated: 2026-12-28
---

## Use cases

Articles, specs, commit messages, and long chat replies often mix CJK and English without spacing, combine half-width and full-width punctuation, or carry invisible characters copied from other apps. Deterministic rules handle these reliably without inventing changes, and the result is ready to paste straight into your publisher.
