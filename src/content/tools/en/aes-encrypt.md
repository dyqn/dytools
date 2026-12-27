---
title: AES Text Encryption - Encrypt and Decrypt Text Online with a Password | Multi-Tools
description: Free online AES text encryption tool. Encrypt and decrypt text locally with a password using AES-GCM 256-bit from Web Crypto and PBKDF2 key derivation, with random salt and IV. Nothing is uploaded.
keywords:
  - AES encryption
  - online text encryptor
  - AES-GCM
  - password encryption
  - local decryption
h1: AES Text Encryption
intro: AES Text Encryption encrypts or decrypts text locally in your browser with a password. The password is stretched with PBKDF2-SHA256 into a 256-bit AES-GCM key, every encryption uses a fresh random salt and IV, and authenticated encryption adds integrity checks. Ciphertext is emitted as a version-prefixed Base64 string.
steps:
  - Choose Encrypt or Decrypt and enter the same password in the password field.
  - For encryption type your plaintext on the left; for decryption paste ciphertext starting with DYTOOLS-AES-V1.
  - Click Encrypt or Decrypt; the result appears on the right and can be copied with one click.
  - Click Verify with result to move the result back into the input and switch modes for an immediate round-trip check.
faq:
  - q: Can I recover the ciphertext if I forget the password?
    a: No. The tool does not store passwords and has no backdoor or recovery flow, so a lost password means the ciphertext cannot be decrypted. Keep it somewhere safe.
  - q: What is the ciphertext format?
    a: "It is the Base64 encoding of a 16-byte salt, a 12-byte IV, and the AES-GCM ciphertext concatenated together, prefixed with the DYTOOLS-AES-V1 version tag. Decryption strips the prefix and whitespace automatically."
  - q: Why does it say Web Crypto requires HTTPS or localhost?
    a: "crypto.subtle is only available in secure contexts, so accessing the site over HTTP on a LAN IP disables it. Use HTTPS or localhost instead."
  - q: Is my data uploaded?
    a: No, key derivation and encryption are handled entirely by Web Crypto in your browser, and the tool makes no network requests.
related:
  - hash-generator
  - base64
  - password-generator
updated: 2026-12-27
---

## Use cases

When you need to send sensitive text through chat, email, or cloud storage, encrypt it with a password first and share only the ciphertext; the recipient decrypts it with the same password, while the channel in between sees only an opaque Base64 string. It is also handy for keeping temporary credentials or backup phrases in local notes without storing them in plaintext.

AES-GCM provides confidentiality and integrity, but security still depends on password strength and how you store it. Use a long password from the password generator and keep it separate from the ciphertext. Note that a hash tool produces one-way digests and cannot be used for reversible encryption.
