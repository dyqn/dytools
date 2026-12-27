---
title: Base Converter - Convert Binary, Octal, Decimal and Hex Online | Multi-Tools
description: Free online base converter supporting any base from 2 to 36 with custom targets. Shows binary, octal, decimal, and hex at once, uses BigInt for arbitrary precision, and runs locally in your browser.
keywords:
  - base converter
  - binary to decimal
  - hexadecimal conversion
  - arbitrary base
  - BigInt
h1: Base Converter
intro: The Base Converter handles input and output in any base from 2 to 36, showing common bases plus a custom target all at once. It uses BigInt internally, so it is not limited by JavaScript number precision.
steps:
  - Enter a value on the left and choose the source base.
  - Binary, octal, decimal, and hex results appear instantly on the right.
  - Pick a custom target base at the top right to add another result row.
  - Click any result to copy it.
faq:
  - q: Why can it handle very long numbers?
    a: It uses BigInt integer arithmetic, avoiding the precision loss that ordinary Numbers suffer beyond 2 to the power of 53.
  - q: Which characters are used for base 36?
    a: The digits 0 to 9 represent 0 to 9, and A to Z represent 10 to 35. Letters are case-insensitive.
  - q: Will spaces or prefixes cause errors?
    a: Spaces, underscores, and commas are ignored as separators, and a leading sign is supported. Prefixes such as 0x are not detected automatically, so choose the source base manually.
  - q: What does an invalid character error mean?
    a: The character is outside the range allowed by the selected source base, such as a 2 in binary or an 8 in octal. Check the input or switch the source base.
related:
  - unit-converter
  - timestamp-converter
  - math-formula
updated: 2026-12-27
---

## When to use it

Debugging bitwise operations, reading color values or permission masks, and inspecting hex fields in protocols all require jumping between bases. Select the source base once and every common result is listed together, with no need to search one conversion at a time.

The input is first parsed into a decimal BigInt and then expanded into each target base, so results always stay consistent and never fall back to scientific notation for large values.
