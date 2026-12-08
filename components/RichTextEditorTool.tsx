import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../src/i18n/react';

const STORAGE_KEY = 'freetool-rich-text-editor-content';
const SAVED_AT_KEY = 'freetool-rich-text-editor-saved-at';
const SAVE_DELAY = 600;

type SaveState = 'idle' | 'saving' | 'saved' | 'error';
type EditorMode = 'visual' | 'source';

interface FormatState {
    bold: boolean;
    italic: boolean;
    underline: boolean;
    strikeThrough: boolean;
    unordered: boolean;
    ordered: boolean;
    align: 'left' | 'center' | 'right' | 'justify';
    block: string;
}

const EMPTY_FORMAT: FormatState = {
    bold: false,
    italic: false,
    underline: false,
    strikeThrough: false,
    unordered: false,
    ordered: false,
    align: 'left',
    block: 'p',
};

// 读取本地保存的内容
const loadDraft = (): string => {
    try {
        return localStorage.getItem(STORAGE_KEY) ?? '';
    } catch (e) {
        console.error('Failed to load rich text editor draft:', e);
        return '';
    }
};

// 读取上次保存时间
const loadSavedAt = (): Date | null => {
    try {
        const saved = localStorage.getItem(SAVED_AT_KEY);
        if (!saved) return null;
        const date = new Date(saved);
        return Number.isNaN(date.getTime()) ? null : date;
    } catch (e) {
        console.error('Failed to load rich text editor saved time:', e);
        return null;
    }
};

const formatTime = (date: Date): string => {
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

// 判断 HTML 中是否存在实际内容（图片、分割线等也算内容）
const hasContent = (html: string): boolean => {
    if (!html) return false;
    const container = document.createElement('div');
    container.innerHTML = html;
    if (container.querySelector('img, hr, table, video, iframe')) return true;
    return Boolean((container.textContent ?? '').replace(/\u00a0/g, ' ').trim());
};

const escapeHtml = (value: string): string =>
    value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

interface ToolbarButtonProps {
    icon: string;
    label: string;
    onClick: () => void;
    active?: boolean;
}

const ToolbarButton: React.FC<ToolbarButtonProps> = ({ icon, label, onClick, active = false }) => (
    <button
        type="button"
        title={label}
        aria-label={label}
        aria-pressed={active}
        onMouseDown={(e) => e.preventDefault()}
        onClick={onClick}
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
            active
                ? 'bg-primary/15 text-primary'
                : 'text-gray-500 hover:bg-gray-200/70 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-700/60 dark:hover:text-gray-100'
        }`}
    >
        <span className="material-symbols-outlined text-xl">{icon}</span>
    </button>
);

const Divider: React.FC = () => (
    <span className="mx-1 h-6 w-px shrink-0 bg-gray-200 dark:bg-gray-700" aria-hidden="true" />
);

const RichTextEditorTool: React.FC = () => {
    const { lang, tr } = useI18n();
    const initialHtmlRef = useRef<string>(loadDraft());
    const [html, setHtml] = useState<string>(initialHtmlRef.current);
    const [source, setSource] = useState<string>(initialHtmlRef.current);
    const [mode, setMode] = useState<EditorMode>('visual');
    const [format, setFormat] = useState<FormatState>(EMPTY_FORMAT);
    const [textColor, setTextColor] = useState('#1f2937');
    const [highlightColor, setHighlightColor] = useState('#fef08a');
    const [saveState, setSaveState] = useState<SaveState>(() => (hasContent(initialHtmlRef.current) ? 'saved' : 'idle'));
    const [lastSavedAt, setLastSavedAt] = useState<Date | null>(() =>
        hasContent(initialHtmlRef.current) ? loadSavedAt() : null
    );
    const [notice, setNotice] = useState('');

    const editorRef = useRef<HTMLDivElement | null>(null);
    const imageInputRef = useRef<HTMLInputElement | null>(null);
    const htmlRef = useRef<string>(initialHtmlRef.current);
    const savedHtmlRef = useRef<string>(initialHtmlRef.current);
    const savedRangeRef = useRef<Range | null>(null);
    const noticeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        htmlRef.current = html;
    }, [html]);

    // 首次挂载或从源码模式切回时，将 HTML 写入可编辑区域
    useEffect(() => {
        if (mode === 'visual' && editorRef.current) {
            editorRef.current.innerHTML = htmlRef.current;
        }
    }, [mode]);

    // 内容变化后延迟保存到本地
    useEffect(() => {
        if (html === savedHtmlRef.current) return;

        if (!hasContent(html)) {
            savedHtmlRef.current = '';
            try {
                localStorage.removeItem(STORAGE_KEY);
                localStorage.removeItem(SAVED_AT_KEY);
            } catch (e) {
                console.error('Failed to clear rich text editor draft:', e);
            }
            setSaveState('idle');
            setLastSavedAt(null);
            return;
        }

        setSaveState('saving');
        const timer = setTimeout(() => {
            try {
                const now = new Date();
                localStorage.setItem(STORAGE_KEY, html);
                localStorage.setItem(SAVED_AT_KEY, now.toISOString());
                savedHtmlRef.current = html;
                setLastSavedAt(now);
                setSaveState('saved');
            } catch (e) {
                console.error('Failed to save rich text editor draft:', e);
                setSaveState('error');
            }
        }, SAVE_DELAY);

        return () => clearTimeout(timer);
    }, [html]);

    // 离开页面前立即落盘
    useEffect(() => {
        const flushDraft = () => {
            const current = htmlRef.current;
            try {
                if (hasContent(current)) {
                    localStorage.setItem(STORAGE_KEY, current);
                    localStorage.setItem(SAVED_AT_KEY, new Date().toISOString());
                } else {
                    localStorage.removeItem(STORAGE_KEY);
                    localStorage.removeItem(SAVED_AT_KEY);
                }
            } catch (e) {
                console.error('Failed to flush rich text editor draft:', e);
            }
        };
        window.addEventListener('beforeunload', flushDraft);
        return () => {
            window.removeEventListener('beforeunload', flushDraft);
            flushDraft();
            if (noticeTimeoutRef.current) {
                clearTimeout(noticeTimeoutRef.current);
            }
        };
    }, []);

    const showNotice = useCallback((message: string) => {
        setNotice(message);
        if (noticeTimeoutRef.current) {
            clearTimeout(noticeTimeoutRef.current);
        }
        noticeTimeoutRef.current = setTimeout(() => setNotice(''), 2000);
    }, []);

    // 记录编辑器内的选区，便于工具栏操作后恢复
    const saveSelection = useCallback(() => {
        const editor = editorRef.current;
        const selection = window.getSelection();
        if (!editor || !selection || selection.rangeCount === 0) return;
        const range = selection.getRangeAt(0);
        if (!editor.contains(range.commonAncestorContainer)) return;
        savedRangeRef.current = range.cloneRange();
    }, []);

    const restoreSelection = useCallback(() => {
        const editor = editorRef.current;
        if (!editor) return;
        editor.focus();
        const range = savedRangeRef.current;
        if (!range) return;
        const selection = window.getSelection();
        if (!selection) return;
        selection.removeAllRanges();
        selection.addRange(range);
    }, []);

    const syncFromEditor = useCallback(() => {
        const editor = editorRef.current;
        if (!editor) return;
        const next = editor.innerHTML;
        htmlRef.current = next;
        setHtml(next);
        saveSelection();
    }, [saveSelection]);

    // 同步工具栏选中状态
    const refreshFormat = useCallback(() => {
        if (mode !== 'visual') return;
        const editor = editorRef.current;
        const selection = window.getSelection();
        if (!editor || !selection || selection.rangeCount === 0) return;
        if (!editor.contains(selection.anchorNode)) return;

        let block = String(document.queryCommandValue('formatBlock') ?? '')
            .replace(/[<>]/g, '')
            .toLowerCase();
        if (!['h1', 'h2', 'h3', 'blockquote', 'pre'].includes(block)) {
            block = 'p';
        }

        setFormat({
            bold: document.queryCommandState('bold'),
            italic: document.queryCommandState('italic'),
            underline: document.queryCommandState('underline'),
            strikeThrough: document.queryCommandState('strikeThrough'),
            unordered: document.queryCommandState('insertUnorderedList'),
            ordered: document.queryCommandState('insertOrderedList'),
            align: document.queryCommandState('justifyCenter')
                ? 'center'
                : document.queryCommandState('justifyRight')
                    ? 'right'
                    : document.queryCommandState('justifyFull')
                        ? 'justify'
                        : 'left',
            block,
        });
    }, [mode]);

    useEffect(() => {
        const handleSelectionChange = () => {
            saveSelection();
            refreshFormat();
        };
        document.addEventListener('selectionchange', handleSelectionChange);
        return () => document.removeEventListener('selectionchange', handleSelectionChange);
    }, [saveSelection, refreshFormat]);

    const runCommand = useCallback(
        (command: string, value?: string, useStyle = false) => {
            if (mode !== 'visual') return;
            restoreSelection();
            try {
                if (useStyle) {
                    document.execCommand('styleWithCSS', false, 'true');
                }
                document.execCommand(command, false, value);
            } catch (e) {
                console.error(`Failed to execute command ${command}:`, e);
            }
            syncFromEditor();
            refreshFormat();
        },
        [mode, restoreSelection, syncFromEditor, refreshFormat]
    );

    const handleHighlight = useCallback(() => {
        if (mode !== 'visual') return;
        restoreSelection();
        try {
            document.execCommand('styleWithCSS', false, 'true');
            const applied = document.execCommand('hiliteColor', false, highlightColor);
            if (!applied) {
                document.execCommand('backColor', false, highlightColor);
            }
        } catch (e) {
            console.error('Failed to apply highlight color:', e);
        }
        syncFromEditor();
        refreshFormat();
    }, [mode, highlightColor, restoreSelection, syncFromEditor, refreshFormat]);

    const handleLink = useCallback(() => {
        if (mode !== 'visual') return;
        const selection = window.getSelection();
        const selectedText = selection ? selection.toString().trim() : '';
        const url = window.prompt(tr('请输入链接地址'), 'https://');
        if (url === null) return;
        const href = url.trim();
        if (!href) return;

        restoreSelection();
        try {
            if (selectedText) {
                document.execCommand('createLink', false, href);
            } else {
                document.execCommand(
                    'insertHTML',
                    false,
                    `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(href)}</a>`
                );
            }
        } catch (e) {
            console.error('Failed to insert link:', e);
        }
        syncFromEditor();
        refreshFormat();
    }, [mode, restoreSelection, syncFromEditor, refreshFormat]);

    const handleImageSelect = useCallback(
        (event: React.ChangeEvent<HTMLInputElement>) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (!file) return;
            if (!file.type.startsWith('image/')) {
                showNotice(tr('请选择图片文件'));
                return;
            }
            if (file.size > 2 * 1024 * 1024) {
                showNotice(tr('图片过大，请选择 2MB 以内的图片'));
                return;
            }
            const reader = new FileReader();
            reader.onload = () => {
                restoreSelection();
                try {
                    document.execCommand('insertImage', false, String(reader.result));
                } catch (e) {
                    console.error('Failed to insert image:', e);
                }
                syncFromEditor();
                refreshFormat();
            };
            reader.onerror = () => showNotice(tr('图片读取失败'));
            reader.readAsDataURL(file);
        },
        [restoreSelection, syncFromEditor, refreshFormat, showNotice]
    );

    const handleClearFormat = useCallback(() => {
        runCommand('removeFormat');
        runCommand('formatBlock', '<p>');
    }, [runCommand]);

    const handleSourceChange = useCallback((event: React.ChangeEvent<HTMLTextAreaElement>) => {
        const value = event.target.value;
        setSource(value);
        htmlRef.current = value;
        setHtml(value);
    }, []);

    const toggleMode = useCallback(() => {
        if (mode === 'visual') {
            const current = editorRef.current ? editorRef.current.innerHTML : htmlRef.current;
            htmlRef.current = current;
            setHtml(current);
            setSource(current);
            savedRangeRef.current = null;
            setMode('source');
        } else {
            htmlRef.current = source;
            setHtml(source);
            savedRangeRef.current = null;
            setMode('visual');
        }
    }, [mode, source]);

    const stats = useMemo(() => {
        if (!html) return { characters: 0, total: 0 };
        const container = document.createElement('div');
        container.innerHTML = html;
        const text = (container.textContent ?? '').replace(/\u00a0/g, ' ');
        return {
            characters: text.replace(/\s/g, '').length,
            total: text.length,
        };
    }, [html]);

    const isEmpty = !hasContent(html);

    const handleCopy = useCallback(async () => {
        if (isEmpty) return;
        const container = document.createElement('div');
        container.innerHTML = html;
        const plain = (container.textContent ?? '').replace(/\u00a0/g, ' ');
        try {
            if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
                await navigator.clipboard.write([
                    new ClipboardItem({
                        'text/html': new Blob([html], { type: 'text/html' }),
                        'text/plain': new Blob([plain], { type: 'text/plain' }),
                    }),
                ]);
            } else {
                await navigator.clipboard.writeText(plain);
            }
            showNotice(tr('已复制到剪贴板!'));
        } catch (e) {
            console.error('Failed to copy rich text:', e);
            try {
                await navigator.clipboard.writeText(plain);
                showNotice(tr('已复制为纯文本'));
            } catch (err) {
                console.error('Failed to copy text:', err);
                showNotice(tr('复制失败，请手动选择内容复制'));
            }
        }
    }, [html, isEmpty, showNotice]);

    const buildExportHtml = useCallback(
        () => `<!DOCTYPE html>
<html lang="${lang === 'en' ? 'en' : 'zh-CN'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${tr('富文本内容')}</title>
<style>
  body { margin: 0; padding: 40px 24px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; color: #1f2937; line-height: 1.75; }
  article { max-width: 800px; margin: 0 auto; }
  h1 { font-size: 2rem; margin: 24px 0 12px; }
  h2 { font-size: 1.5rem; margin: 20px 0 10px; }
  h3 { font-size: 1.25rem; margin: 18px 0 8px; }
  p { margin: 10px 0; }
  ul, ol { padding-left: 24px; margin: 10px 0; }
  blockquote { margin: 16px 0; padding: 8px 16px; border-left: 4px solid #607AFB; color: #64748b; background: #f8fafc; }
  pre { padding: 16px; overflow-x: auto; background: #f1f5f9; border-radius: 8px; }
  code { font-family: "Fira Code", "JetBrains Mono", monospace; font-size: 0.9em; }
  img { max-width: 100%; height: auto; border-radius: 8px; }
  a { color: #607AFB; }
  hr { margin: 24px 0; border: none; border-top: 1px solid #e2e8f0; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; }
  th, td { border: 1px solid #e2e8f0; padding: 8px 12px; }
</style>
</head>
<body>
<article>
${html}
</article>
</body>
</html>`,
        [html]
    );

    const handleDownload = useCallback(() => {
        if (isEmpty) return;
        const now = new Date();
        const pad = (value: number) => String(value).padStart(2, '0');
        const filename = `${lang === 'en' ? 'rich-text' : '富文本'}-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.html`;
        const blob = new Blob([buildExportHtml()], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showNotice(tr('文件已开始下载'));
    }, [isEmpty, buildExportHtml, showNotice]);

    const handleClear = useCallback(() => {
        if (isEmpty) return;
        if (!window.confirm(tr('确定要清空当前内容吗？清空后无法恢复。'))) return;
        htmlRef.current = '';
        savedRangeRef.current = null;
        setHtml('');
        setSource('');
        if (editorRef.current) {
            editorRef.current.innerHTML = '';
            editorRef.current.focus();
        }
        showNotice(tr('内容已清空'));
    }, [isEmpty, showNotice]);

    const selectClass =
        'h-8 rounded-lg border border-gray-200 bg-white px-2 text-xs font-medium text-gray-600 outline-none transition-colors hover:border-primary/40 focus:border-primary dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300';

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="mb-8 flex w-full max-w-6xl flex-col items-center gap-2 text-center">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">
                    {tr('富文本编辑器')}
                </p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">
                    {tr('所见即所得地编辑内容，支持文字样式、列表、图片与链接，内容自动保存在本地。')}
                </p>
            </div>

            {/* 全局通知 */}
            {notice && (
                <div className="fixed left-1/2 top-8 z-50 -translate-x-1/2 animate-fade-in-down">
                    <div className="flex items-center gap-2 rounded-lg bg-green-500 px-6 py-3 text-white shadow-lg">
                        <span className="material-symbols-outlined text-xl">check_circle</span>
                        <span className="font-medium">{notice}</span>
                    </div>
                </div>
            )}

            <div className="w-full max-w-6xl overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700/50 dark:bg-gray-800/20">
                {/* 标题与操作区 */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-4 py-3 dark:border-gray-700/50">
                    <h3 className="flex items-center gap-2 text-base font-semibold leading-normal text-gray-900 dark:text-white">
                        <span className="material-symbols-outlined text-xl">format_color_text</span>
                        {tr('编辑内容')}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={handleCopy}
                            disabled={isEmpty}
                            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <span className="material-symbols-outlined text-base">content_copy</span>
                            {tr('复制内容')}
                        </button>
                        <button
                            type="button"
                            onClick={toggleMode}
                            className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                                mode === 'source'
                                    ? 'border-primary/40 bg-primary/10 text-primary'
                                    : 'border-gray-200 text-gray-600 hover:border-primary/40 hover:text-primary dark:border-gray-700 dark:text-gray-300'
                            }`}
                        >
                            <span className="material-symbols-outlined text-base">code</span>
                            {mode === 'visual' ? tr('查看源码') : tr('返回编辑')}
                        </button>
                        <button
                            type="button"
                            onClick={handleDownload}
                            disabled={isEmpty}
                            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-300"
                        >
                            <span className="material-symbols-outlined text-base">download</span>
                            {tr('下载 HTML')}
                        </button>
                        <button
                            type="button"
                            onClick={handleClear}
                            disabled={isEmpty}
                            className="flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium text-red-500 transition-colors hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <span className="material-symbols-outlined text-base">delete</span>
                            {tr('清空')}
                        </button>
                    </div>
                </div>

                {/* 工具栏 */}
                {mode === 'visual' && (
                    <div className="flex flex-wrap items-center gap-1 border-b border-gray-200 bg-gray-50/60 px-3 py-2 dark:border-gray-700/50 dark:bg-gray-900/20">
                        <ToolbarButton icon="undo" label={tr('撤销')} onClick={() => runCommand('undo')} />
                        <ToolbarButton icon="redo" label={tr('重做')} onClick={() => runCommand('redo')} />
                        <Divider />
                        <select
                            aria-label={tr('段落样式')}
                            value={format.block}
                            onChange={(e) => runCommand('formatBlock', `<${e.target.value}>`)}
                            className={selectClass}
                        >
                            <option value="p">{tr('正文')}</option>
                            <option value="h1">{tr('标题 1')}</option>
                            <option value="h2">{tr('标题 2')}</option>
                            <option value="h3">{tr('标题 3')}</option>
                            <option value="blockquote">{tr('引用')}</option>
                            <option value="pre">{tr('代码块')}</option>
                        </select>
                        <Divider />
                        <ToolbarButton icon="format_bold" label={tr('加粗')} active={format.bold} onClick={() => runCommand('bold')} />
                        <ToolbarButton icon="format_italic" label={tr('斜体')} active={format.italic} onClick={() => runCommand('italic')} />
                        <ToolbarButton icon="format_underlined" label={tr('下划线')} active={format.underline} onClick={() => runCommand('underline')} />
                        <ToolbarButton icon="strikethrough_s" label={tr('删除线')} active={format.strikeThrough} onClick={() => runCommand('strikeThrough')} />
                        <Divider />
                        <label
                            title={tr('文字颜色')}
                            className="relative flex h-8 w-8 shrink-0 cursor-pointer flex-col items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-200/70 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-700/60 dark:hover:text-gray-100"
                        >
                            <span className="material-symbols-outlined text-lg leading-none">format_color_text</span>
                            <span className="mt-0.5 h-[3px] w-4 rounded-full" style={{ backgroundColor: textColor }} />
                            <input
                                type="color"
                                value={textColor}
                                aria-label={tr('文字颜色')}
                                onChange={(e) => {
                                    setTextColor(e.target.value);
                                    runCommand('foreColor', e.target.value, true);
                                }}
                                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                            />
                        </label>
                        <label
                            title={tr('高亮颜色')}
                            className="relative flex h-8 w-8 shrink-0 cursor-pointer flex-col items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-200/70 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-700/60 dark:hover:text-gray-100"
                        >
                            <span className="material-symbols-outlined text-lg leading-none">border_color</span>
                            <span className="mt-0.5 h-[3px] w-4 rounded-full" style={{ backgroundColor: highlightColor }} />
                            <input
                                type="color"
                                value={highlightColor}
                                aria-label={tr('高亮颜色')}
                                onChange={(e) => {
                                    setHighlightColor(e.target.value);
                                    handleHighlight();
                                }}
                                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                            />
                        </label>
                        <Divider />
                        <ToolbarButton icon="format_align_left" label={tr('左对齐')} active={format.align === 'left'} onClick={() => runCommand('justifyLeft')} />
                        <ToolbarButton icon="format_align_center" label={tr('居中')} active={format.align === 'center'} onClick={() => runCommand('justifyCenter')} />
                        <ToolbarButton icon="format_align_right" label={tr('右对齐')} active={format.align === 'right'} onClick={() => runCommand('justifyRight')} />
                        <ToolbarButton icon="format_align_justify" label={tr('两端对齐')} active={format.align === 'justify'} onClick={() => runCommand('justifyFull')} />
                        <Divider />
                        <ToolbarButton icon="format_list_bulleted" label={tr('无序列表')} active={format.unordered} onClick={() => runCommand('insertUnorderedList')} />
                        <ToolbarButton icon="format_list_numbered" label={tr('有序列表')} active={format.ordered} onClick={() => runCommand('insertOrderedList')} />
                        <Divider />
                        <ToolbarButton icon="link" label={tr('插入链接')} onClick={handleLink} />
                        <ToolbarButton icon="image" label={tr('插入图片')} onClick={() => imageInputRef.current?.click()} />
                        <ToolbarButton icon="horizontal_rule" label={tr('插入分割线')} onClick={() => runCommand('insertHorizontalRule')} />
                        <ToolbarButton icon="format_clear" label={tr('清除格式')} onClick={handleClearFormat} />
                        <input
                            ref={imageInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleImageSelect}
                        />
                    </div>
                )}

                {/* 编辑区 */}
                {mode === 'visual' ? (
                    <div className="relative">
                        <div
                            ref={editorRef}
                            contentEditable
                            suppressContentEditableWarning
                            spellCheck={false}
                            role="textbox"
                            aria-multiline="true"
                            aria-label={tr('富文本编辑区')}
                            onInput={syncFromEditor}
                            onKeyUp={refreshFormat}
                            onMouseUp={refreshFormat}
                            className="rich-text-content min-h-[520px] w-full bg-transparent p-6 text-base leading-7 text-gray-900 outline-none dark:text-gray-100 [&_a]:text-primary [&_a]:underline [&_blockquote]:my-4 [&_blockquote]:border-l-4 [&_blockquote]:border-primary/40 [&_blockquote]:bg-gray-50 [&_blockquote]:py-2 [&_blockquote]:pl-4 [&_blockquote]:text-gray-500 dark:[&_blockquote]:bg-gray-900/30 dark:[&_blockquote]:text-gray-400 [&_code]:rounded [&_code]:bg-gray-100 [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-sm [&_code]:text-pink-600 dark:[&_code]:bg-gray-800 dark:[&_code]:text-pink-400 [&_h1]:mb-3 [&_h1]:mt-6 [&_h1]:text-3xl [&_h1]:font-bold [&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:text-xl [&_h3]:font-semibold [&_hr]:my-6 [&_hr]:border-gray-200 dark:[&_hr]:border-gray-700 [&_img]:my-3 [&_img]:max-w-full [&_img]:rounded-lg [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-2 [&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-gray-100 [&_pre]:p-4 [&_pre]:font-mono [&_pre]:text-sm dark:[&_pre]:bg-gray-900 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-inherit [&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-gray-200 [&_td]:p-2 dark:[&_td]:border-gray-700 [&_th]:border [&_th]:border-gray-200 [&_th]:p-2 dark:[&_th]:border-gray-700 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6"
                        />
                        {isEmpty && (
                            <div className="pointer-events-none absolute left-6 top-6 select-none text-base text-gray-400 dark:text-gray-500">
                                {tr('在此处开始输入内容…')}
                            </div>
                        )}
                    </div>
                ) : (
                    <textarea
                        value={source}
                        onChange={handleSourceChange}
                        spellCheck={false}
                        aria-label={tr('HTML 源码')}
                        className="min-h-[520px] w-full resize-y bg-transparent p-6 font-mono text-sm leading-7 text-gray-900 outline-none placeholder:text-gray-400 dark:text-gray-100 dark:placeholder:text-gray-500"
                        placeholder={tr('在这里编辑 HTML 源码…')}
                    />
                )}

                {/* 状态栏 */}
                <div className="flex items-center justify-between gap-4 border-t border-gray-200 px-4 py-2.5 dark:border-gray-700/50">
                    <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                        <span>{tr('字数： {n}', { n: stats.characters })}</span>
                        <span>{tr('字符数（含空格）： {n}', { n: stats.total })}</span>
                    </div>
                    <div className="flex items-center">
                        {saveState === 'saving' && (
                            <span className="inline-flex items-center gap-1 text-xs text-primary">
                                <span className="material-symbols-outlined animate-spin text-base">sync</span>
                                {tr('保存中…')}
                            </span>
                        )}
                        {saveState === 'saved' && (
                            <span className="inline-flex items-center gap-1 text-xs text-gray-400 dark:text-gray-500">
                                <span className="material-symbols-outlined text-base">cloud_done</span>
                                {lastSavedAt ? tr('已保存 {time}', { time: formatTime(lastSavedAt) }) : tr('已保存')}
                            </span>
                        )}
                        {saveState === 'error' && (
                            <span className="inline-flex items-center gap-1 text-xs text-red-500">
                                <span className="material-symbols-outlined text-base">error</span>
                                {tr('保存失败')}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RichTextEditorTool;
