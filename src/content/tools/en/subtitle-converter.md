---
title: Subtitle Converter & Timing Offset - SRT to WebVTT | Multi-Tools
description: Convert between SRT and WebVTT subtitles and shift the entire timeline by milliseconds. Keep or renumber cues, then copy or download locally.
keywords:
  - srt to vtt
  - vtt to srt
  - shift subtitle timing
  - subtitle converter
  - subtitle delay
h1: Subtitle Converter & Timing Offset
intro: Convert subtitles between SRT and WebVTT and shift the entire timeline forward or backward with millisecond precision. The input format is detected automatically, cue numbering can be kept or renumbered, and results are previewed live.
steps:
  - Paste subtitle text or upload an .srt or .vtt file. The current format is detected automatically.
  - Choose SRT or WebVTT as the target format and decide whether to keep the original cue numbers.
  - Enter a timing offset in seconds (negative values move cues earlier, e.g. -1.5 for 1.5 seconds), then copy or download the result.
faq:
  - q: What is a timing offset for?
    a: When subtitles have a constant delay relative to audio, shifting every cue at once realigns them without editing timestamps one by one.
  - q: Which timestamp formats are accepted?
    a: Both comma and dot millisecond separators used by SRT and WebVTT, as well as MM:SS.mmm without hours. Output uses the standard format for the target type.
  - q: Are WebVTT NOTE blocks and styling tags preserved?
    a: Cues are rebuilt from timing lines into a clean standard file, so comments and style tags are dropped while subtitle text and line breaks stay intact.
  - q: Are my subtitles uploaded?
    a: No. Parsing and export happen entirely in your browser.
related:
  - text-formatter
  - encoding-converter
  - text-masker
updated: 2026-12-28
---

## Use cases

Downloaded captions often arrive as WebVTT while an editor or player expects SRT, and re-timed voiceovers usually need a fixed shift of a few hundred milliseconds. This tool handles both in one pass without opening a full subtitle editor or sending unpublished dialogue to a third-party site.
