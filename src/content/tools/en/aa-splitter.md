---
title: AA Splitter & Minimum Transfers - Group Bill Calculator | Multi-Tools
description: Split a group bill equally or by weight down to the cent, then compute the minimum number of transfers needed to settle up. Ideal for trips, dinners, and shared rent.
keywords:
  - split bill calculator
  - aa splitter
  - minimum transfers
  - group expense calculator
  - settle debts
h1: AA Splitter & Minimum Transfers
intro: Split a total amount equally or by custom weight with exact cent-level precision using the largest remainder method. Enter who already paid, and the tool computes the settlement with the fewest transfers so nobody pays someone back twice.
steps:
  - Enter one participant per line (default weight 1), or include a weight like ZhangSan:2.
  - Enter the total amount to see each person's share.
  - Optionally enter how much each person paid (like ZhangSan:400) to get a minimal transfer plan you can copy into your group chat.
faq:
  - q: Can shares be off by a few cents from the total?
    a: No. Calculations use integer cents and distribute the remainder to the largest fractional parts, so shares always add up exactly.
  - q: What does minimum transfers mean?
    a: Each person's net balance (paid minus owed) is computed, then debtors are greedily matched with the largest creditors to settle with the fewest payments.
  - q: Can I split by weight?
    a: Yes. Add a colon and weight after a name, like ZhangSan:2 and LiSi:1, for unequal shares.
  - q: Is my data uploaded?
    a: No. All calculations happen locally in your browser.
related:
  - date-calculator
  - loan-calculator
  - csv-chart
updated: 2026-12-28
---

## Use cases

On a group trip one person often fronts the hotel and tickets, or at dinner some people cover a whole round. Enter actual payments and get a short list of who should transfer how much to whom, ready to paste into the group chat and settle in one pass.
