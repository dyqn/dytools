---
title: Encoding Converter - GBK to UTF-8 & Mojibake Fix | Multi-Tools
description: Free local encoding detector and converter. Detect GBK, GB18030, Big5, and UTF-16 text files, convert CSV, TXT, and JSON to UTF-8, or repair pasted Chinese mojibake. No uploads.
keywords:
  - gbk to utf-8
  - detect text encoding
  - fix chinese mojibake
  - gb18030 converter
  - encoding converter
h1: Encoding Converter
intro: Detect a text file's original encoding using BOM and strict decode checks, then convert it to UTF-8 locally. The paste mode also repairs Chinese mojibake caused by reading GBK text as UTF-8.
steps:
  - Choose File Conversion and click or drop a CSV, TXT, JSON, or log file.
  - Check the detected encoding; switch the source encoding manually if needed.
  - Review the UTF-8 output and click Copy or Download UTF-8 (optionally with a BOM for Excel).
faq:
  - q: Why does a CSV exported from Excel show garbled Chinese?
    a: Windows Excel usually saves CSV as GBK / ANSI while web tools assume UTF-8. Convert it to UTF-8 with this tool first.
  - q: Should I add a UTF-8 BOM when downloading?
    a: Add it if you will open the file in Windows Excel, which otherwise may still interpret it as GBK. Leave it off for programs and web use.
  - q: How does the mojibake repair mode work?
    a: Paste the garbled text, choose the real source encoding (usually GB18030), and the tool restores the original bytes before decoding them properly.
  - q: Are my files uploaded?
    a: No. Byte reading, detection, and decoding all happen locally in your browser.
related:
  - table-converter
  - text-formatter
  - base64
updated: 2026-12-28
---

## When to use it

Reports and logs exported from domestic systems frequently mix GBK and UTF-8. The page shows the detection basis (BOM, strict UTF-8 check, strict GB18030 check, etc.) so you can judge whether to trust the result or pick another encoding manually.
