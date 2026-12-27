---
title: Cron Expression Generator - Build and Preview Cron Expressions Online | Multi-Tools
description: Free online Cron expression generator. Configure all five fields visually with common presets, per-field breakdowns, and upcoming run time previews. Supports asterisks, ranges, lists, and steps, entirely in your browser.
keywords:
  - cron expression generator
  - crontab builder
  - cron schedule preview
  - cron syntax
  - scheduled task expression
h1: Cron Expression Generator
intro: Cron Expression Generator breaks a five-field Cron expression into editable minute, hour, day, month, and weekday fields, with common presets and quick values. Each field is decoded into its allowed values in real time, and the next five run times are previewed in your local time zone.
steps:
  - Start from a common preset at the top or edit the five fields directly.
  - Each field accepts asterisks, comma lists, ranges, and steps, or click a quick value to fill it in.
  - Review the full expression, the five-field breakdown, and the next five run times on the right, then click Copy expression.
  - Invalid values are highlighted, and the preview refreshes as soon as you fix them.
faq:
  - q: What do the five fields mean?
    a: Minute 0 to 59, hour 0 to 23, day of month 1 to 31, month 1 to 12, and day of week 0 to 6, where weekday 0 means Sunday.
  - q: What if both day fields are restricted?
    a: "Standard Cron semantics apply a union, so a match on either the day-of-month or the day-of-week condition triggers. If either field is an asterisk, only the other one is considered."
  - q: Is a question mark supported?
    a: A question mark is treated as an asterisk so fragments from Quartz-style schedulers can be pasted in, but the output is always a standard five-field expression.
  - q: How accurate is the run time preview?
    a: The preview scans minute by minute from now for up to one year ahead in your local time zone. If nothing matches within a year, such as February 30, it says so explicitly.
related:
  - timestamp-converter
  - unit-converter
  - regex-tester
updated: 2026-12-27
---

## Use cases

Before setting up a scheduled job, a CI schedule, or a server crontab, build the expression visually and check the next five run times to catch mistakes like intending weekdays but writing every day. The breakdown expands values such as */15 and 1-5 into concrete numbers, which is easier than memorizing the syntax.

One gotcha: when both day-of-month and day-of-week are restricted, standard Cron uses a union rather than an intersection, which is the opposite of what many people expect. Always confirm dual-condition schedules against the preview. The preview uses your local time zone, so verify again if the production scheduler runs on UTC.
