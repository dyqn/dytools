---
title: URL Encoder / Decoder - Encode and Decode URLs Online | Multi-Tools
description: Free online URL encoder and decoder. Percent-encode or decode URLs and query parameters with full support for non-ASCII characters, spaces, and special symbols. Runs locally in your browser.
keywords:
  - url encoder
  - url decoder
  - encodeURIComponent
  - percent encoding
  - encode url online
h1: URL Encoder / Decoder
intro: URL Encoder / Decoder percent-encodes and decodes URLs or query parameters with full support for non-ASCII characters, spaces, and special symbols. Choose between parameter-only and full-URL modes, with line-by-line processing. Everything runs locally in your browser.
steps:
  - Choose Encode or Decode at the top, then pick the scope.
  - Type URLs, parameters, or encoded strings on the left. Multiple lines are supported.
  - The result appears on the right in real time. Click Copy to use it.
faq:
  - q: What is the difference between "Parameters only" and "Full URL"?
    a: Parameters-only mode uses encodeURIComponent and encodes reserved characters such as :, /, ?, and &. Use it for query parameter values. Full-URL mode uses encodeURI and keeps URL structure characters intact.
  - q: Why does decoding fail?
    a: The string usually contains an incomplete % escape sequence, such as a lone % or %E4. Check whether the content was truncated while copying.
  - q: When should I treat + as a space?
    a: Form data submitted as application/x-www-form-urlencoded represents spaces with +. Enable this option for those query strings to get an accurate result.
  - q: Is my content uploaded to a server?
    a: No. Encoding and decoding happen entirely in your browser.
related:
  - base64
  - text-formatter
updated: 2026-12-27
---

## When to use it

When debugging APIs, Chinese search terms, filenames with spaces, or values containing special characters must be percent-encoded before they can go into a URL. In the other direction, paste a long string such as %E4%B8%AD%E6%96%87 from an address bar or a server log to turn it back into readable text.

One caveat: query parameter values should use the parameters-only mode. Otherwise an & or = inside the value will be treated as a separator and the server will parse the request incorrectly.
