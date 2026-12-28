---
title: URL Parser and Query Parameter Editor - Visual URL Editing | Multi Toolbox
description: Free online URL parser that splits a link into protocol, host, path, fragment, and query parameter table. Edit, reorder, sort, and re-encode parameters, plus bulk UTM tagging for many links.
keywords:
  - URL parser
  - query parameter editor
  - URL encoding
  - UTM builder
  - query string
h1: URL Parser and Query Parameter Editor
intro: This editor breaks a link into its components and a visual parameter table. Values are decoded for editing and automatically re-encoded when rebuilding the URL, so manual string concatenation mistakes are avoided. A bulk UTM tagging section handles many links at once.
steps:
  - Paste a full URL into the top field; the components and parameters appear immediately.
  - Edit parameter keys and values, toggle them on or off, reorder, sort, or delete them.
  - Choose how spaces are encoded, optionally ignore empty values, or sort by key.
  - Copy the rebuilt URL, or click use result as input to keep editing.
  - For campaign tracking, paste one link per line at the bottom and set the three UTM values.
faq:
  - q: How are Chinese characters and spaces handled?
    a: The table shows decoded readable text. Rebuilding applies standard percent-encoding, with an option to encode spaces as plus signs or %20.
  - q: Are duplicate parameter names preserved?
    a: "Yes. Parsing iterates URLSearchParams entries, so repeated keys stay as separate rows and keep their order."
  - q: Will I be warned about credentials in the URL?
    a: "Yes. If a password appears in userinfo, a redaction reminder is shown below the components list so you do not share a link with embedded credentials."
  - q: Does parsing require network access?
    a: No. It uses the browser native URL API locally and never sends a request or uploads the link.
related:
  - url-encoder
  - base64
  - text-masker
  - list-cleaner
updated: 2026-12-28
---

## Typical uses

Debugging API calls, verifying redirect links, stripping tracking parameters before sharing, and adding campaign tags to a batch of landing pages are all error-prone by hand. Treating parameters as table rows makes each change explicit, and the rebuilt URL can be pasted straight into an address bar or API document.
