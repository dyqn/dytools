import React, { useCallback, useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

const SAMPLE = '多元工具箱提供纯前端的在线小工具，全部在浏览器本地运行，数据不会上传。\n\nWord Counter counts characters, words, lines and paragraphs in real time. 支持中英文混排统计。';

const CJK_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/g;
const LATIN_WORD_RE = /[A-Za-z0-9]+(?:['\u2019-][A-Za-z0-9]+)*/g;

interface Stats {
    chars: number;
    charsNoSpace: number;
    cjk: number;
    words: number;
    latinWords: number;
    lines: number;
    nonEmptyLines: number;
    paragraphs: number;
    bytes: number;
    sentences: number;
    minutes: number;
    frequency: { char: string; count: number }[];
}

const computeStats = (text: string): Stats => {
    const chars = Array.from(text).length;
    const charsNoSpace = Array.from(text.replace(/\s/g, '')).length;
    const cjk = (text.match(CJK_RE) || []).length;
    const latinWords = (text.match(LATIN_WORD_RE) || []).length;
    const words = cjk + latinWords;
    const lineList = text.split(/\r\n|\r|\n/);
    const lines = text === '' ? 0 : lineList.length;
    const nonEmptyLines = lineList.filter((line) => line.trim() !== '').length;
    const paragraphs = text === '' ? 0 : text.split(/\n\s*\n|\r\n\s*\r\n/).filter((p) => p.trim() !== '').length;
    const bytes = new TextEncoder().encode(text).length;
    const sentences = (text.match(/[^.!?。！？\n]+[.!?。！？]+/g) || []).length;
    // 中文按 300 字/分钟，英文按 200 词/分钟估算
    const minutes = Math.ceil(cjk / 300 + latinWords / 200);
    const freq = new Map<string, number>();
    for (const ch of Array.from(text.replace(/\s/g, ''))) {
        freq.set(ch, (freq.get(ch) ?? 0) + 1);
    }
    const frequency = Array.from(freq, ([char, count]) => ({ char, count }))
        .sort((a, b) => b.count - a.count || a.char.localeCompare(b.char))
        .slice(0, 10);
    return { chars, charsNoSpace, cjk, words, latinWords, lines, nonEmptyLines, paragraphs, bytes, sentences, minutes, frequency };
};

const WordCounterTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();
    const [text, setText] = useState<string>('');
    const [countSpaces, setCountSpaces] = useState<boolean>(true);

    const stats = useMemo(() => computeStats(text), [text]);

    const cards = useMemo(() => [
        { icon: 'text_fields', label: tr('字符数'), value: countSpaces ? stats.chars : stats.charsNoSpace },
        { icon: 'translate', label: tr('中文字符'), value: stats.cjk },
        { icon: 'abc', label: tr('词数'), value: stats.words },
        { icon: 'format_list_numbered', label: tr('行数'), value: stats.lines },
        { icon: 'notes', label: tr('段落数'), value: stats.paragraphs },
        { icon: 'schedule', label: tr('阅读时长'), value: stats.minutes === 0 ? tr('不足 1 分钟') : tr('约 {n} 分钟', { n: stats.minutes }) },
        { icon: 'storage', label: tr('字节数'), value: stats.bytes },
        { icon: 'short_text', label: tr('句子数'), value: stats.sentences },
    ], [countSpaces, stats, tr]);

    const handleCopyStats = useCallback(() => {
        const lines = [
            `${tr('字符数')}: ${countSpaces ? stats.chars : stats.charsNoSpace}`,
            `${tr('中文字符')}: ${stats.cjk}`,
            `${tr('词数')}: ${stats.words}`,
            `${tr('行数')}: ${stats.lines}`,
            `${tr('段落数')}: ${stats.paragraphs}`,
            `${tr('阅读时长')}: ${stats.minutes === 0 ? tr('不足 1 分钟') : tr('约 {n} 分钟', { n: stats.minutes })}`,
        ];
        void copy(lines.join('\n'), tr('已复制到剪贴板!'), tr('复制失败'));
    }, [copy, countSpaces, stats, tr]);

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('字数统计器')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('实时统计中英文字符、词数、行数、段落与阅读时长。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setText(SAMPLE)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                        >
                            <span className="material-symbols-outlined text-base">lightbulb</span>
                            {tr('填入示例')}
                        </button>
                        <button
                            type="button"
                            onClick={() => setText('')}
                            disabled={!text}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            <span className="material-symbols-outlined text-base">delete</span>
                            {tr('清空')}
                        </button>
                    </div>
                    <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={countSpaces}
                            onChange={(e) => setCountSpaces(e.target.checked)}
                            className="w-4 h-4 accent-primary"
                        />
                        {tr('字符数计入空格')}
                    </label>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2">
                    <div className="flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2 mb-3 min-h-[36px]">
                            <span className="material-symbols-outlined text-xl">edit_note</span>
                            {tr('输入文本')}
                        </h3>
                        <textarea
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            className="flex-1 resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[340px] placeholder:text-gray-400 dark:placeholder:text-gray-500 p-4 text-sm leading-relaxed"
                            placeholder={tr('在此粘贴或输入需要统计的文本...')}
                            spellCheck={false}
                        ></textarea>
                        <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">{tr('统计在浏览器本地实时完成，文本不会上传。')}</p>
                    </div>

                    <div className="flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">analytics</span>
                                {tr('统计结果')}
                            </h3>
                            <button
                                type="button"
                                onClick={handleCopyStats}
                                disabled={!text}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <span className="material-symbols-outlined text-base">content_copy</span>
                                {tr('复制统计')}
                            </button>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {cards.map((card) => (
                                <div key={card.label} className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3">
                                    <div className="flex items-center gap-1.5 text-gray-400 dark:text-gray-500 mb-1">
                                        <span className="material-symbols-outlined text-base">{card.icon}</span>
                                        <span className="text-xs truncate">{card.label}</span>
                                    </div>
                                    <p className="text-lg font-bold text-primary break-all">{card.value}</p>
                                </div>
                            ))}
                        </div>
                        <div className="mt-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3">
                            <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5 mb-2">
                                <span className="material-symbols-outlined text-base">bar_chart</span>
                                {tr('高频字符')}
                                <span className="font-normal text-gray-400">{tr('前 10 位')}</span>
                            </h4>
                            {stats.frequency.length === 0 ? (
                                <p className="text-xs text-gray-400 dark:text-gray-500">{tr('输入文本后显示字符频率。')}</p>
                            ) : (
                                <div className="space-y-1.5">
                                    {stats.frequency.map((item) => (
                                        <button
                                            key={item.char}
                                            type="button"
                                            onClick={() => { void copy(item.char, tr('已复制到剪贴板!'), tr('复制失败')); }}
                                            className="w-full flex items-center gap-2 group text-left"
                                        >
                                            <code className="w-7 shrink-0 font-mono text-xs text-gray-700 dark:text-gray-300 text-center">{item.char}</code>
                                            <div className="flex-1 h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                                                <div className="h-full bg-primary/70 rounded-full" style={{ width: `${(item.count / stats.frequency[0].count) * 100}%` }}></div>
                                            </div>
                                            <span className="w-10 shrink-0 text-right font-mono text-xs text-gray-400 dark:text-gray-500 group-hover:text-primary">{item.count}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">{tr('词数按中文每字计一词、英文按单词计；阅读时长按中文 300 字/分钟、英文 200 词/分钟估算。')}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default WordCounterTool;
