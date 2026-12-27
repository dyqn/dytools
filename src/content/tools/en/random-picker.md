---
title: Random Picker - Draw, Shuffle and Group a List Online | Multi-Tools
description: Free online random picker. Enter a list to draw names, shuffle the order, or split into groups, using crypto secure randomness and Fisher-Yates shuffling. The list is never uploaded.
keywords:
  - random picker
  - random name draw
  - random group maker
  - raffle tool
  - shuffle list
h1: Random Picker
intro: Random Picker turns a list with one name or number per line into a draw result, a shuffled order, or several groups. Draws let you set the count and whether duplicates are allowed, groups let you set the size, and randomness comes from crypto.getRandomValues with Fisher-Yates shuffling.
steps:
  - Enter one name or number per line on the left, or click Use sample to try it quickly.
  - Choose Draw, Shuffle, or Group and set the count or people per group as needed.
  - Click Draw; the right panel shows numbered results or group cards.
  - Click Copy all to export the results as plain text.
faq:
  - q: Can the same entry be drawn twice?
    a: Duplicates are disabled by default, so the draw count cannot exceed the number of entries. Turn on Allow duplicates to let one entry be picked multiple times.
  - q: What if the group sizes are uneven?
    a: The whole list is shuffled first, then split by the chosen group size, so the last group may be smaller. Everyone is assigned and the order stays random.
  - q: Is my list uploaded or saved?
    a: No, the list is only held in the current page memory, is not written to local storage, and makes no network requests. Refreshing the page clears it.
  - q: Is the randomness reliable?
    a: "The source is crypto.getRandomValues, a cryptographically secure generator, combined with rejection sampling and Fisher-Yates shuffling to avoid modulo bias and positional bias."
related:
  - random-number
  - uuid-generator
  - password-generator
updated: 2026-12-27
---

## Use cases

For a raffle, classroom roll call, or event grouping, paste the participant list one per line and pick a count or group size to get the result in one click, without uploading names to a third-party service. Allow duplicates suits independent rounds where each draw starts fresh; turning it off guarantees nobody is picked twice.

If your entries are a numeric range rather than explicit names, generate the numbers with the random number generator first and match them against the list. For unguessable identifiers or credentials, use the UUID generator or the password generator.
