---
title: SQLite 本地查看器 - 在线打开 db 文件并导出 CSV | 多元工具箱
description: 免费在线 SQLite 查看器，无需安装客户端即可在浏览器本地打开 .db / .sqlite 文件，浏览表数据、执行只读 SELECT 查询并导出 CSV，数据库不上传。
keywords:
  - SQLite查看器
  - 在线打开db文件
  - sqlite转csv
  - sqlite浏览器
  - 数据库查看
h1: SQLite 本地查看器
intro: SQLite 本地查看器基于浏览器内的 SQLite WASM 引擎，直接打开 .db / .sqlite / .sqlite3 文件，列出全部数据表、预览前 500 行、执行只读 SELECT / WITH / PRAGMA 查询，并把结果导出为带 BOM 的 CSV。
steps:
  - 点击或拖入 SQLite 数据库文件，首次使用会自动加载本地 WASM 引擎。
  - 在左侧选择数据表查看内容，或在查询框输入单条只读 SQL 后按回车执行。
  - 点击「导出 CSV」把当前表或查询结果保存为 Excel 可直接打开的 CSV 文件。
faq:
  - q: 支持修改数据库内容吗？
    a: 不支持。出于安全考虑只允许单条只读查询（SELECT / WITH / PRAGMA / EXPLAIN），不会执行任何写入语句。
  - q: 大表会全部加载吗？
    a: 为保证流畅，结果最多显示前 500 行；需要筛选具体范围时可在 SQL 中加 WHERE 与 LIMIT。
  - q: 导出的 CSV 在 Excel 里会乱码吗？
    a: 不会，导出时自动写入 UTF-8 BOM，中文内容可直接用 Excel 打开。
  - q: 数据库文件会上传吗？
    a: 不会。解析和查询全部在浏览器本地的 WASM 引擎中完成。
related:
  - csv-chart
  - table-converter
  - encoding-converter
updated: 2026-12-28
---

## 使用场景

临时查看 App 导出的本地数据库、核对爬虫抓取结果、把某个表导出成 CSV 做进一步分析，不必再安装桌面客户端或配置环境。由于数据库只在内存中打开，涉及业务隐私或生产备份的文件也能安全预览。
