import React, { useCallback, useMemo, useState } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

const SAMPLE_MD = `# 欢迎使用 Markdown 预览

在左侧输入 **Markdown**，右侧会实时渲染。所有内容都在浏览器本地处理。

## 支持的语法

- 标题、段落与 *强调*、**加粗**
- 列表、引用与分割线
- [链接](https://tools.dyqn.com) 与图片
- \`行内代码\` 和代码块
- 表格与任务列表

> 提示：可切换到「HTML 源码」查看或复制生成的 HTML。

| 功能 | 状态 |
| --- | --- |
| 实时预览 | 支持 |
| 导出 | 支持 |

\`\`\`js
const greeting = 'Hello, Markdown!';
console.log(greeting);
\`\`\`
`;

const PREVIEW_CSS = `
.md-preview { color: #374151; font-size: 0.9rem; line-height: 1.75; }
.dark .md-preview { color: #d1d5db; }
.md-preview > *:first-child { margin-top: 0; }
.md-preview h1, .md-preview h2, .md-preview h3, .md-preview h4 { margin: 1.4rem 0 0.6rem; font-weight: 700; color: #111827; line-height: 1.3; }
.dark .md-preview h1, .dark .md-preview h2, .dark .md-preview h3, .dark .md-preview h4 { color: #f9fafb; }
.md-preview h1 { font-size: 1.75rem; }
.md-preview h2 { font-size: 1.4rem; border-bottom: 1px solid #e5e7eb; padding-bottom: 0.3rem; }
.dark .md-preview h2 { border-bottom-color: #374151; }
.md-preview h3 { font-size: 1.15rem; }
.md-preview h4 { font-size: 1rem; }
.md-preview p, .md-preview ul, .md-preview ol, .md-preview blockquote, .md-preview pre, .md-preview table { margin: 0.75rem 0; }
.md-preview ul, .md-preview ol { padding-left: 1.5rem; }
.md-preview ul { list-style: disc; }
.md-preview ol { list-style: decimal; }
.md-preview li { margin: 0.25rem 0; }
.md-preview a { color: #607afb; text-decoration: underline; }
.md-preview code { background: #f3f4f6; color: #db2777; padding: 0.1rem 0.35rem; border-radius: 0.25rem; font-size: 0.85em; font-family: ui-monospace, monospace; }
.dark .md-preview code { background: #1f2937; color: #f9a8d4; }
.md-preview pre { background: #f3f4f6; border-radius: 0.5rem; padding: 1rem; overflow-x: auto; }
.dark .md-preview pre { background: #111827; }
.md-preview pre code { background: transparent; color: inherit; padding: 0; }
.md-preview blockquote { border-left: 3px solid #607afb; padding: 0.25rem 0 0.25rem 1rem; color: #6b7280; }
.md-preview table { border-collapse: collapse; width: 100%; }
.md-preview th, .md-preview td { border: 1px solid #e5e7eb; padding: 0.4rem 0.7rem; text-align: left; }
.dark .md-preview th, .dark .md-preview td { border-color: #374151; }
.md-preview th { background: #f9fafb; }
.dark .md-preview th { background: #1f2937; }
.md-preview img { max-width: 100%; border-radius: 0.5rem; }
.md-preview hr { border: 0; border-top: 1px solid #e5e7eb; margin: 1.5rem 0; }
.dark .md-preview hr { border-top-color: #374151; }
.md-preview input[type="checkbox"] { accent-color: #607afb; margin-right: 0.35rem; }
`;

const MarkdownPreviewTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy, show } = useToast();

    const [source, setSource] = useState<string>('');
    const [view, setView] = useState<'preview' | 'html'>('preview');

    const html = useMemo(() => {
        if (!source) return '';
        const raw = marked.parse(source, { async: false, gfm: true, breaks: true });
        return DOMPurify.sanitize(raw);
    }, [source]);

    const download = useCallback((content: string, filename: string, mime: string) => {
        const url = URL.createObjectURL(new Blob([content], { type: mime }));
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
        show(tr('已开始下载'));
    }, [show, tr]);

    const handleExportHtml = useCallback(() => {
        if (!html) return;
        const document = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Markdown Export</title>
<style>body{max-width:800px;margin:2rem auto;padding:0 1rem;font-family:system-ui,sans-serif;}${PREVIEW_CSS}</style>
</head><body><div class="md-preview">${html}</div></body></html>`;
        download(document, 'markdown.html', 'text/html;charset=utf-8');
    }, [html, download]);

    const baseButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap';
    const ghostButtonClass = `${baseButtonClass} border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800`;

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <style>{PREVIEW_CSS}</style>
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('Markdown 实时预览')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('左侧书写 Markdown，右侧即时渲染，支持导出 HTML 或查看源码。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
                        <button
                            type="button"
                            onClick={() => setView('preview')}
                            className={`${baseButtonClass} ${view === 'preview' ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                        >
                            <span className="material-symbols-outlined text-base">visibility</span>
                            <span>{tr('预览')}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setView('html')}
                            className={`${baseButtonClass} ${view === 'html' ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                        >
                            <span className="material-symbols-outlined text-base">code</span>
                            <span>{tr('HTML 源码')}</span>
                        </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => setSource(SAMPLE_MD)} className={ghostButtonClass}>
                            <span className="material-symbols-outlined text-base">description</span>
                            <span>{tr('插入示例')}</span>
                        </button>
                        <button type="button" onClick={() => copy(html, tr('已复制到剪贴板!'), tr('复制失败'))} disabled={!html} className={ghostButtonClass}>
                            <span className="material-symbols-outlined text-base">content_copy</span>
                            <span>{tr('复制 HTML')}</span>
                        </button>
                        <button type="button" onClick={handleExportHtml} disabled={!html} className={ghostButtonClass}>
                            <span className="material-symbols-outlined text-base">download</span>
                            <span>{tr('导出 HTML')}</span>
                        </button>
                        <button type="button" onClick={() => download(source, 'markdown.md', 'text/markdown;charset=utf-8')} disabled={!source} className={ghostButtonClass}>
                            <span className="material-symbols-outlined text-base">download</span>
                            <span>{tr('下载 MD')}</span>
                        </button>
                        <button type="button" onClick={() => setSource('')} disabled={!source} className={ghostButtonClass}>
                            <span className="material-symbols-outlined text-base">delete</span>
                            <span>{tr('清空')}</span>
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2">
                    <div className="relative flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">edit_note</span>
                                {tr('Markdown 输入')}
                            </h3>
                            <span className="text-xs text-gray-400 dark:text-gray-500">{tr('{n} 字符', { n: source.length })}</span>
                        </div>
                        <textarea
                            value={source}
                            onChange={(e) => setSource(e.target.value)}
                            className="flex-1 resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[460px] placeholder:text-gray-400 dark:placeholder:text-gray-500 p-4 text-sm leading-relaxed font-mono"
                            placeholder={tr('# 在这里输入 Markdown...')}
                            spellCheck={false}
                        ></textarea>
                    </div>

                    <div className="relative flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30">
                        <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2 mb-3 min-h-[36px]">
                            <span className="material-symbols-outlined text-xl">{view === 'preview' ? 'visibility' : 'code'}</span>
                            {view === 'preview' ? tr('实时预览') : tr('HTML 源码')}
                        </h3>
                        {view === 'preview' ? (
                            <div className="flex-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 min-h-[460px] p-5 overflow-x-auto">
                                {html ? (
                                    <div className="md-preview" dangerouslySetInnerHTML={{ __html: html }} />
                                ) : (
                                    <div className="flex h-full items-center justify-center text-gray-400 dark:text-gray-500">
                                        <div className="text-center">
                                            <span className="material-symbols-outlined text-5xl mb-2 block opacity-50">article</span>
                                            <p className="text-sm">{tr('预览效果将显示在此处')}</p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <textarea
                                value={html}
                                readOnly
                                className="flex-1 resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 min-h-[460px] p-4 text-sm leading-relaxed font-mono focus:outline-0"
                                placeholder={tr('生成的 HTML 将显示在此处')}
                            ></textarea>
                        )}
                    </div>
                </div>
            </div>
            <p className="mt-3 text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">shield_lock</span>
                {tr('预览内容已做安全过滤，输入的 HTML 脚本不会执行。')}
            </p>
        </div>
    );
};

export default MarkdownPreviewTool;
