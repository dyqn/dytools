---
title: JWT Decoder - Inspect JWT Tokens and Expiry Online | Multi-Tools
description: Free online JWT decoder. Paste a token to view its header, payload, and registered claims with expiry status. Base64URL decoding happens locally in your browser.
keywords:
  - JWT decoder
  - JWT parse
  - token inspector
  - Base64URL
  - JWT expiration
h1: JWT Decoder
intro: The JWT Decoder splits a token into its parts, decodes Base64URL, and formats the header and payload. It extracts registered claims such as iss, sub, and exp, and shows expiry status with the remaining validity period. Nothing is sent over the network.
steps:
  - Paste a complete JWT token, or click Use sample to try it out.
  - The formatted header and payload appear instantly on the right.
  - Registered claims are listed below, and the badge on top shows the remaining validity or an expired state.
faq:
  - q: Does this tool verify signatures?
    a: "No. It only decodes Base64URL and displays JSON, with the signature shown as-is. Use a server-side library or dedicated key tooling to verify signatures."
  - q: What does the number in exp mean?
    a: The exp, iat, and nbf fields are Unix timestamps in seconds. The tool also converts them to local time and shows the remaining days.
  - q: Is my token uploaded?
    a: No, decoding happens entirely in your browser. Still, avoid pasting sensitive production credentials here.
  - q: Why do I get a decoding error?
    a: Usually the token is incomplete, broken by a line break, or one part is not valid Base64URL. Check that you copied the whole token.
related:
  - base64
  - timestamp-converter
  - json-formatter
updated: 2026-12-27
---

## When to use it

When debugging authentication, you often need to confirm that the subject, issuer, and expiry inside a token are what you expect. Paste the token to see decoded JSON and a clear validity hint instead of running base64 commands by hand.

Keep in mind that a JWT payload is encoded, not encrypted. Anyone holding the token can read it, so never store passwords or other sensitive data in the payload.
