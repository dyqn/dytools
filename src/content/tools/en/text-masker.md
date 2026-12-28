---
title: Text Masker - Redact Phone, ID, Bank Card & Email | Multi-Tools
description: Free local text redaction tool. Mask phone numbers, ID cards, bank cards, emails, and IPv4 addresses in one click, with custom regex rules. Ideal before sharing logs or chat transcripts.
keywords:
  - text masker
  - redact phone number
  - mask id card
  - sensitive data redaction
  - log masking
h1: Text Masker
intro: Text Masker redacts phone numbers, ID card numbers, bank cards, emails, and IPv4 addresses locally in your browser. Add custom regex rules if needed, preview match counts, and copy or download the result.
steps:
  - Paste your text or click Load Sample.
  - Toggle the rules you want to apply and optionally add a custom regex with its replacement.
  - Review the masked output on the right and click Copy or Download.
faq:
  - q: Why is the Chinese name rule off by default?
    a: Regex cannot reliably distinguish names from ordinary words and may over-match prose, so it is opt-in.
  - q: How do custom regex rules work?
    a: Enter a JavaScript regular expression; the global flag is added automatically. The replacement field supports capture groups like $1.
  - q: Is my text uploaded?
    a: No. Matching and replacement run entirely in your browser.
related:
  - regex-tester
  - text-formatter
  - text-line-tool
updated: 2026-12-28
---

## When to use it

Support tickets, test logs, chat transcripts, and expense notes often contain phone numbers or ID cards. Selecting rules and redacting in one pass is safer and less error-prone than manual editing. Custom regex also covers order numbers and internal identifiers.
