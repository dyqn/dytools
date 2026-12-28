---
title: ID Photo Maker and Exact KB Compressor - Standard Sizes and Background | Multi Toolbox
description: Free online ID photo maker. Crop to standard one-inch and two-inch pixel sizes, swap solid backgrounds, and compress to the exact KB limit required by application forms without uploading your photo.
keywords:
  - ID photo maker
  - passport photo size
  - compress photo to KB
  - change photo background
  - 2 inch photo
h1: ID Photo Maker and Exact KB Compressor
intro: This tool crops a portrait to standard pixel sizes calculated at 300 DPI, replaces solid backgrounds, and uses binary search to find the highest JPEG quality that still fits a target file size. It can also lay out multiple copies on photo paper for printing, entirely in your browser.
steps:
  - Choose a front-facing photo; the original appears on the left.
  - Pick a preset size such as one-inch or two-inch, or enter custom pixel dimensions.
  - To change the background, choose white, blue, or red and adjust tolerance; use zoom and offset sliders to fine-tune the crop.
  - Enter a target size in KB (0 means no limit), then click Generate ID photo.
  - Download the single photo, the print sheet, or both together as a ZIP.
faq:
  - q: What are the pixel dimensions of one-inch and two-inch photos?
    a: One inch is about 295 by 413 pixels and two inches about 413 by 626 pixels at 300 DPI. Presets also cover small one-inch, large one-inch, small two-inch, passport, US visa, and social security card sizes.
  - q: What happens if a form requires under 20KB?
    a: A binary search over JPEG quality from 0.2 to 0.96 finds the best quality under the budget. If that still exceeds the limit, the canvas is scaled down and the search repeats.
  - q: Will background replacement damage hair or clothing edges?
    a: The algorithm samples corner pixels for the background color and applies a feathered color-distance transition. Solid-color backdrops work best; adjust tolerance for complex backgrounds.
  - q: Is my photo uploaded anywhere?
    a: No. Cropping, background replacement, compression, and layout all happen in a browser Canvas and never leave your device.
related:
  - image-compressor
  - background-remover
  - image-converter
  - heic-converter
updated: 2026-12-28
---

## When to use it

Online applications, exams, visa forms, and resume uploads often enforce three constraints at once — fixed pixel size, a specified background color, and a maximum file size. Ordinary compressors break the pixel requirement, and resizing tools break the size limit. This tool combines all three steps locally, which matters for sensitive portrait photos.

## About print sheets

Download print sheet packs as many copies as fit onto 6-inch photo paper (1200 by 1800) or A4 (2480 by 3508), with light gray cut lines, so you can print directly without manual layout work.
