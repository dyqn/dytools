---
title: QR Code Decoder - Scan & Check Suspicious Links | Multi-Tools
description: Free local QR code decoder. Upload images or use your camera to read QR codes, inspect decoded URLs and text, and get warnings for non-HTTPS, IP addresses, and punycode domains.
keywords:
  - qr code decoder
  - read qr code
  - scan qr code online
  - qr link safety check
  - qr scanner
h1: QR Code Decoder
intro: Decode QR codes from uploaded images or your camera. The tool uses the browser's native BarcodeDetector when available and falls back to jsQR locally. Decoded URLs are checked for suspicious patterns and never opened automatically.
steps:
  - Click or drop one or more QR images, or click Camera Scan.
  - Review decoded text, URLs, WiFi credentials, emails, or phone numbers.
  - For URLs, check the target domain and safety hints before copying or manually opening the link.
faq:
  - q: Does it open scanned links automatically?
    a: No. Results are only displayed on the page, and a manual open button appears only for http/https links without warnings.
  - q: What counts as suspicious?
    a: "Non-http/https protocols (such as javascript: or data:), direct IP addresses, credentials embedded in the URL, unusual ports, and Punycode internationalized domains."
  - q: Can it read multiple QR codes in one image?
    a: The native detector can return several results at once; the jsQR fallback reads the clearest one, so crop the image to read others.
  - q: Are images or camera frames uploaded?
    a: No. Decoding and checks run entirely in your browser.
related:
  - qr-code-generator
  - exif-cleaner
  - image-ocr
updated: 2026-12-28
---

## When to use it

Before scanning an unfamiliar poster, package sticker, or "claim a coupon" image from a chat, decode the real URL here and verify the domain and protocol first to avoid phishing redirects.
