import React, { useCallback, useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type CaseId = 'camel' | 'pascal' | 'snake' | 'kebab' | 'constant' | 'title' | 'sentence' | 'lower' | 'upper';

const FORMATS: { id: CaseId; label: string }[] = [
    { id: 'camel', label: 'camelCase' },
    { id: 'pascal', label: 'PascalCase' },
    { id: 'snake', label: 'snake_case' },
    { id: 'kebab', label: 'kebab-case' },
    { id: 'constant', label: 'CONSTANT_CASE' },
    { id: 'title', label: 'Title Case' },
    { id: 'sentence', label: 'Sentence case' },
    { id: 'lower', label: 'lower case' },
    { id: 'upper', label: 'UPPER CASE' },
];

const SAMPLE = 'userName\nuser_name\nuser-name\nUserName';

/** 按驼峰边界、缩写边界与非字母数字字符切分成词，中文连续字符视为一个词 */
const splitWords = (line: string): string[] => line
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^A-Za-z0-9\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]+/)
    .filter(Boolean);

const capitalize = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1);

const convert = (words: string[], id: CaseId): string => {
    const lower = words.map((word) => word.toLowerCase());
    switch (id) {
        case 'camel': return lower.map((w, i) => (i === 0 ? w : capitalize(w))).join('');
        case 'pascal': return lower.map(capitalize).join('');
        case 'snake': return lower.join('_');
        case 'kebab': return lower.join('-');
        case 'constant': return lower.map((w) => w.toUpperCase()).join('_');
        case 'title': return lower.map(capitalize).join(' ');
        case 'sentence': return lower.map((w, i) => (i === 0 ? capitalize(w) : w)).join(' ');
        case 'lower': return lower.join(' ');
        case 'upper': return lower.map((w) => w.toUpperCase()).join(' ');
    }
};

/** 逐行独立转换，保留原有换行结构 */
const convertText = (text: string, id: CaseId): string => text
    .split(/\r?\n/)
    .map((line) => (line.trim() ? convert(splitWords(line), id) : ''))
    .join('\n');

const CaseConverterTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();
    const [text, setText] = useState<string>('');

    const results = useMemo(() => FORMATS.map(({ id, label }) => ({ label, value: text ? convertText(text, id) : '' })), [text]);
    const wordCount = useMemo(() => text.split(/\r?\n/).reduce((sum, line) => sum + splitWords(line).length, 0), [text]);

    const handleCopyAll = useCallback(() => {
        const body = results.map((item) => `${item.label}: ${item.value}`).join('\n');
        void copy(body, tr('已复制到剪贴板!'), tr('复制失败'));
    }, [copy, results, tr]);

    const ghostButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors';

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('命名格式转换器')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('在驼峰、下划线、连字符等命名格式之间实时转换，支持多行文本。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="flex items-center gap-2">
                        <button type="button" onClick={() => setText(SAMPLE)} className={ghostButtonClass}>
                            <span className="material-symbols-outlined text-base">lightbulb</span>
                            {tr('填入示例')}
                        </button>
                        <button type="button" onClick={() => setText('')} disabled={!text} className={ghostButtonClass}>
                            <span className="material-symbols-outlined text-base">delete</span>
                            {tr('清空')}
                        </button>
                    </div>
                    <span className="text-xs text-gray-400 dark:text-gray-500">{tr('识别到 {n} 个单词', { n: wordCount })}</span>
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
                            className="flex-1 resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[420px] placeholder:text-gray-400 dark:placeholder:text-gray-500 p-4 text-sm leading-relaxed font-mono"
                            placeholder={tr('每行输入一个名称，例如 userName 或 user_name...')}
                            spellCheck={false}
                        ></textarea>
                        <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">{tr('支持驼峰边界、缩写边界，以及空格、下划线、连字符等常见分隔符；中文连续字符会作为一个词保留。')}</p>
                    </div>

                    <div className="flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">output</span>
                                {tr('转换结果')}
                            </h3>
                            <button type="button" onClick={handleCopyAll} disabled={!text} className={ghostButtonClass}>
                                <span className="material-symbols-outlined text-base">content_copy</span>
                                {tr('复制全部')}
                            </button>
                        </div>
                        <div className="space-y-2">
                            {results.map((item) => (
                                <button
                                    key={item.label}
                                    type="button"
                                    onClick={() => { if (item.value) void copy(item.value, tr('已复制到剪贴板!'), tr('复制失败')); }}
                                    disabled={!item.value}
                                    className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-2.5 text-left hover:border-primary/60 transition-colors disabled:opacity-60 group"
                                >
                                    <div className="flex items-center justify-between gap-2 mb-1">
                                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 font-mono">{item.label}</span>
                                        <span className="material-symbols-outlined text-base text-gray-300 dark:text-gray-600 group-hover:text-primary">content_copy</span>
                                    </div>
                                    <code className="block font-mono text-xs text-primary whitespace-pre-wrap break-all leading-relaxed">{item.value || tr('结果将显示在此处')}</code>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CaseConverterTool;
