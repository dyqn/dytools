# dytools 项目长期备忘

## 项目概况
- 多元工具箱：纯前端在线工具站（tools.dyqn.com），Astro 7 静态输出 + React 19 Islands + Tailwind CSS 4，基于 FreeTool 二次开发。
- 路由：中文根路径 `/tools/<slug>/`，英文 `/en/tools/<slug>/`；**实际部署平台为腾讯 EdgeOne（Pages/Makers）**，仓库内仍保留 `.github/workflows/deploy.yml`（GitHub Actions → gh-pages，可能是遗留或双轨）。
- EdgeOne 有单文件 25MiB 限制：`astro.config.mjs` 的 `stripLargeOrtWasm()` 会移除超大的 ONNX wasm，OCR wasm 改从 CDN 加载。当前 dist 约 54MB / 180 文件，最大单文件 10.82MiB，未超限。

## 新增工具的标准步骤
1. `components/<Name>Tool.tsx`：用 `useTr()`，`tr('中文原文', vars)`；样式沿用现有工具（primary 色、material-symbols-outlined、双栏卡片）。
2. `src/i18n/text.ts` 的 EN 表补中文 key 对应英文（先 grep 是否已存在，避免重复 key）。
3. `src/data/tools.ts` 用 `tool(id, icon, category, zhName, enName, zhShort, enShort, zhDesc, enDesc)` 注册；图标可用任意 Material Symbols 名称。
4. `src/components/islands/ToolIsland.tsx` 的 REGISTRY 加 lazy import；`types/tools.ts` 的 ToolType 联合类型加 slug。
5. `src/content/tools/zh` 与 `en` 各写一篇 `<slug>.md`（title/description/keywords/h1/intro/steps/faq/related/updated）。
6. 验证：curl 新页面中英文 200；类型检查用 `pnpm exec tsc --ignoreConfig --noEmit ...`（`astro check` 不支持 TS 7）。

## 用户约定
- 不自动 commit / push，所有改动仅本地，由用户明确指示后再提交。
- 沟通偏好简短、分节（用了/调整/改动），修改后提醒 hard refresh。

## 已知遗留问题
- `components/BottomNavBar.tsx`、`components/ThemeToggle.tsx` 为死代码。
- `src/i18n/text.ts` 存在 8 处历史重复 key。
- README 仍有部分历史描述未同步（如 `cd FreeTool`）。
- 后台 dev server 运行中改锁文件会触发 Vite 缓存清理被沙箱拦截，需手动重启。
- **Node 版本风险（Astro 7.5.3 起）**：`engines` 要求 Node >= 22.23.4。EdgeOne 预装版本里 22.x 最高只有 22.21.1，必须用 24.5.0 / 24.11.0；项目当前没有 `edgeone.json` 或 `.nvmrc` 固定版本，GitHub Actions 用的是 Node 24（满足）。
