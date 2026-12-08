import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../src/i18n/react';

const STORAGE_KEY = 'freetool-text-editor-content';
const SAVED_AT_KEY = 'freetool-text-editor-saved-at';
const SAVE_DELAY = 500;

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

// 读取本地保存的草稿，读取失败时返回空字符串
const loadDraft = (): string => {
    try {
        return localStorage.getItem(STORAGE_KEY) ?? '';
    } catch (e) {
        console.error('Failed to load text editor draft:', e);
        return '';
    }
};

// 读取上次保存时间，用于首次进入时展示真实的保存时间
const loadSavedAt = (): Date | null => {
    try {
        const saved = localStorage.getItem(SAVED_AT_KEY);
        if (!saved) return null;
        const date = new Date(saved);
        return Number.isNaN(date.getTime()) ? null : date;
    } catch (e) {
        console.error('Failed to load text editor saved time:', e);
        return null;
    }
};

const formatTime = (date: Date): string => {
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

const TextEditorTool: React.FC = () => {
    const { lang, tr } = useI18n();
    const [text, setText] = useState<string>(loadDraft);
    const [saveState, setSaveState] = useState<SaveState>(() => (text ? 'saved' : 'idle'));
    const [lastSavedAt, setLastSavedAt] = useState<Date | null>(() => (text ? loadSavedAt() : null));
    const [notice, setNotice] = useState<string>('');
    const noticeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    // 记录已写入本地存储的内容，避免首次挂载时误触发保存状态
    const savedTextRef = useRef<string>(text);
    const textRef = useRef<string>(text);

    useEffect(() => {
        textRef.current = text;
    }, [text]);

    // 内容变化后延迟写入本地存储，并同步展示保存中/已保存状态
    useEffect(() => {
        if (text === savedTextRef.current) return;

        if (text === '') {
            savedTextRef.current = '';
            try {
                localStorage.removeItem(STORAGE_KEY);
                localStorage.removeItem(SAVED_AT_KEY);
            } catch (e) {
                console.error('Failed to clear text editor draft:', e);
            }
            setSaveState('idle');
            setLastSavedAt(null);
            return;
        }

        setSaveState('saving');
        const timer = setTimeout(() => {
            try {
                const now = new Date();
                localStorage.setItem(STORAGE_KEY, text);
                localStorage.setItem(SAVED_AT_KEY, now.toISOString());
                savedTextRef.current = text;
                setLastSavedAt(now);
                setSaveState('saved');
            } catch (e) {
                console.error('Failed to save text editor draft:', e);
                setSaveState('error');
            }
        }, SAVE_DELAY);

        return () => clearTimeout(timer);
    }, [text]);

    // 离开页面或组件卸载前立即落盘，避免延迟窗口内丢失最后一次输入
    useEffect(() => {
        const flushDraft = () => {
            if (!textRef.current) return;
            try {
                localStorage.setItem(STORAGE_KEY, textRef.current);
                localStorage.setItem(SAVED_AT_KEY, new Date().toISOString());
            } catch (e) {
                console.error('Failed to flush text editor draft:', e);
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

    const stats = useMemo(() => {
        const characters = text.length;
        const lines = text.length === 0 ? 0 : text.split(/\r\n|\r|\n/).length;
        return { characters, lines };
    }, [text]);

    const handleCopy = useCallback(() => {
        if (!text) return;
        navigator.clipboard.writeText(text).then(() => {
            showNotice(tr('已复制到剪贴板!'));
        }).catch(err => {
            console.error('Failed to copy text: ', err);
            showNotice(tr('复制失败，请手动选择文本复制'));
        });
    }, [text, showNotice]);

    const handleDownload = useCallback(() => {
        if (!text) return;
        const now = new Date();
        const pad = (value: number) => String(value).padStart(2, '0');
        const filename = `${lang === 'en' ? 'text' : '纯文本'}-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.txt`;
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showNotice(tr('文件已开始下载'));
    }, [text, showNotice]);

    const handleClear = useCallback(() => {
        if (!text) return;
        if (!window.confirm(tr('确定要清空当前内容吗？清空后无法恢复。'))) return;
        setText('');
        showNotice(tr('内容已清空'));
    }, [text, showNotice]);

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('纯文本编辑器')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('专注于纯文本写作，内容实时保存在本地，刷新或重新进入后可继续编辑。')}</p>
            </div>

            {/* 全局通知 - 固定在顶部中央 */}
            {notice && (
                <div className="fixed top-8 left-1/2 -translate-x-1/2 z-50 animate-fade-in-down">
                    <div className="bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-2">
                        <span className="material-symbols-outlined text-xl">check_circle</span>
                        <span className="font-medium">{notice}</span>
                    </div>
                </div>
            )}

            <div className="w-full max-w-6xl overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                {/* 工具栏 */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 px-4 py-3">
                    <div className="flex items-center gap-2">
                        <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                            <span className="material-symbols-outlined text-xl">article</span>
                            {tr('纯文本内容')}
                        </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={handleCopy}
                            disabled={!text}
                            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary rounded-lg text-xs font-medium hover:bg-primary/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                        >
                            <span className="material-symbols-outlined text-base">content_copy</span>
                            {tr('复制全文')}
                        </button>
                        <button
                            type="button"
                            onClick={handleDownload}
                            disabled={!text}
                            className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 rounded-lg text-xs font-medium hover:border-primary/40 hover:text-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                        >
                            <span className="material-symbols-outlined text-base">download</span>
                            {tr('下载 TXT')}
                        </button>
                        <button
                            type="button"
                            onClick={handleClear}
                            disabled={!text}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-red-500 rounded-lg text-xs font-medium hover:bg-red-500/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                        >
                            <span className="material-symbols-outlined text-base">delete</span>
                            {tr('清空')}
                        </button>
                    </div>
                </div>

                {/* 编辑区 */}
                <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    spellCheck={false}
                    className="w-full min-h-[480px] resize-y bg-transparent p-4 font-mono text-sm leading-7 text-gray-900 dark:text-gray-100 focus:outline-none placeholder:text-gray-400 dark:placeholder:text-gray-500"
                    placeholder={tr('在此处开始输入纯文本内容...')}
                />

                {/* 行数/字符数与保存状态 */}
                <div className="flex items-center justify-between gap-4 border-t border-gray-200 dark:border-gray-700/50 px-4 py-2.5">
                    <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                        <span>{tr('行数： {n}', { n: stats.lines })}</span>
                        <span>{tr('字符数： {n}', { n: stats.characters })}</span>
                    </div>
                    <div className="flex items-center">
                        {saveState === 'saving' && (
                            <span className="inline-flex items-center gap-1 text-xs text-primary">
                                <span className="material-symbols-outlined text-base animate-spin">sync</span>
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

export default TextEditorTool;
