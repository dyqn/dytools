---
title: Random Number Generator - Generate Random Numbers in a Custom Range | Multi-Tools
description: Free online random number generator. Set minimum, maximum, quantity, and decimal places, choose integers or decimals, control duplicates, with crypto.getRandomValues as a secure source and built-in statistics.
keywords:
  - random number generator
  - random draw
  - unique random numbers
  - bulk random numbers
  - secure random
h1: Random Number Generator
intro: Random Number Generator produces batches of random numbers in a custom range. Choose integers or decimals with 1 to 6 decimal places, allow or forbid duplicates, and get minimum, maximum, sum, and average statistics. Values come from crypto.getRandomValues with rejection sampling to remove modulo bias.
steps:
  - Set the minimum, maximum, and quantity between 1 and 100.
  - Choose Integer or Decimal; decimal mode lets you set 1 to 6 decimal places.
  - Toggle Allow duplicates as needed; when disabled the tool verifies the range holds enough distinct values.
  - Click Generate, click any result to copy it, or use Copy all to export the whole batch.
faq:
  - q: Are the numbers truly random?
    a: "The source is crypto.getRandomValues, a cryptographically secure pseudo-random generator, and integer mode adds rejection sampling to avoid the distribution bias of a plain modulo operation."
  - q: Can I use it for draws or raffles?
    a: Yes. Turn off Allow duplicates to get distinct results, which suits raffle numbers, sampling, and name draws without uploading any list data.
  - q: Why does it error when duplicates are disabled?
    a: "Generation stops when the range contains fewer distinct values than the requested quantity. Widen the range, add decimal places, or lower the quantity."
  - q: Is there a limit on integer ranges?
    a: To keep sampling efficient, the integer span is capped at 1 billion. Decimal mode has no span cap, though a very small range without duplicates may not yield enough values.
related:
  - uuid-generator
  - password-generator
  - hash-generator
updated: 2026-12-27
---

## Use cases

For a raffle, classroom roll call, or A/B test assignment, set the range from 1 to the number of participants, disable duplicates, and generate the winning numbers in one click. Results are produced locally and no list data leaves the browser. When building test fixtures, decimal mode with custom precision quickly yields values inside a target interval, and the statistics below help verify the bounds.

If you need unguessable identifiers or credentials rather than numeric ranges, use the UUID generator or the password generator instead.
