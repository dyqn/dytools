---
title: Hash Generator - Compute SHA-256 Digests for Text and Files | Multi-Tools
description: Free online hash generator. Compute SHA-1, SHA-256, SHA-384, and SHA-512 digests for text or files, with checksum comparison. Powered by Web Crypto and fully local.
keywords:
  - hash generator
  - SHA256 online
  - file checksum
  - digest comparison
  - Web Crypto
h1: Hash Generator
intro: The Hash Generator uses the browser Web Crypto API to output SHA-1, SHA-256, SHA-384, and SHA-512 digests at once. It accepts text or local files and can compare against a known checksum. Nothing is sent over the network.
steps:
  - Choose Text or File mode.
  - Type text, or click to choose a file or drop one in.
  - All four digests appear instantly on the right. Click any result to copy it.
  - Paste a known SHA-256 value at the bottom to check whether it matches.
faq:
  - q: Is MD5 supported?
    a: "No. The Web Crypto standard does not provide MD5, and MD5 is no longer suitable for security purposes, so only SHA-1 and SHA-2 algorithms are offered."
  - q: Are my files uploaded?
    a: No. Files are read locally as an ArrayBuffer through the browser File API and hashed in place, with no network requests involved.
  - q: Why do I get a hashing error?
    a: "The subtle interface of Web Crypto is only available in secure contexts, meaning HTTPS sites or localhost. If you access the site over a LAN IP with HTTP, switch to HTTPS or a local address."
  - q: Can hashes be used for encryption?
    a: No. A hash is a one-way digest that cannot be reversed. It is meant for integrity checks, fingerprints, and deduplication, not for encryption.
related:
  - base64
  - uuid-generator
  - password-generator
updated: 2026-12-27
---

## When to use it

After downloading an installer, firmware image, or backup, comparing its SHA-256 digest against the published value confirms that nothing was corrupted or tampered with in transit. Drop the file in, then paste the expected digest into the comparison box.

Note that SHA-1 is no longer recommended for digital signatures and similar security uses, though it is still common for ordinary deduplication and non-adversarial checks. Prefer SHA-256 or stronger when security matters.
