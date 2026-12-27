import React, { useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type SortOrder = 'none' | 'asc' | 'desc';

const SAMPLE = '苹果\n香蕉\n橙子\n苹果\n\n  葡萄  \n橙子\n西瓜';

const TextLineTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();

    const [input, setInput] = useState<string>('');
    const [trimLines, setTrimLines] = useState<boolean>(true);
    const [removeEmpty, setRemoveEmpty] = useState<boolean>(true);
    const [dedupe, setDedupe] = useState<boolean>(false);
    const [sortOrder, setSortOrder] = useState<SortOrder>('none');
    const [reverse, setReverse] = useState<boolean>(false);
    const [numbering, setNumbering] = useState<boolean>(false);

    const result = useMemo(() => {
        const original = input ? input.split(/\r?\n/) : [];
        let lines = [...original];
        if (trimLines) lines = lines.map((line) => line.trim());
        if (removeEmpty) lines = lines.filter((line) => line.length > 0);
        if (dedupe) lines = Array.from(new Set(lines));
        if (sortOrder !== 'none') {
            lines.sort((a, b) => a.localeCompare(b, 'zh-CN', { numeric: true }));
            if (sortOrder === 'desc') lines.reverse();
        }
        if (reverse) lines.reverse();
        const text = lines.map((line, index) => (numbering ? `${index + 1}. ${line}` : line)).join('\n');
        return { text, total: original.length, kept: lines.length };
    }, [input, trimLines, removeEmpty, dedupe, sortOrder, reverse, numbering]);

    const baseButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap';
    const ghostButtonClass = `${baseButtonClass} border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800`;

    const checkboxes: { label: string; checked: boolean; onChange: (value: boolean) => void }[] = [
        { label: '去除行首尾空格', checked: trimLines, onChange: setTrimLines },
        { label: '删除空行', checked: removeEmpty, onChange: setRemoveEmpty },
        { label: '去重（保留首次出现）', checked: dedupe, onChange: setDedupe },
        { label: '反转行顺序', checked: reverse, onChange: setReverse },
        { label: '添加行号', checked: numbering, onChange: setNumbering },
    ];

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('文本行处理')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('逐行去重、排序、清理空行与添加序号，多种操作可自由组合。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-gray-200 dark:border-gray-700/50 p-4">
                    {checkboxes.map((item) => (
                        <label key={item.label} className="flex cursor-pointer items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300">
                            <input type="checkbox" checked={item.checked} onChange={(e) => item.onChange(e.target.checked)} className="h-4 w-4 rounded border-gray-300 accent-primary" />
                            <span>{tr(item.label)}</span>
                        </label>
                    ))}
                    <div className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300">
                        <span>{tr('排序')}</span>
                        <select
                            value={sortOrder}
                            onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                            className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 px-2 py-1.5 text-xs focus:outline-0 focus:border-primary"
                        >
                            <option value="none">{tr('不排序')}</option>
                            <option value="asc">{tr('升序')}</option>
                            <option value="desc">{tr('降序')}</option>
                        </select>
                    </div>
                    <button type="button" onClick={() => setInput(SAMPLE)} className={`${ghostButtonClass} ml-auto`}>
                        <span className="material-symbols-outlined text-base">auto_fix_high</span>
                        <span>{tr('填入示例')}</span>
                    </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2">
                    <div className="flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">input</span>
                                {tr('原始文本')}
                            </h3>
                            <span className="text-xs text-gray-400 dark:text-gray-500">{tr('{n} 行', { n: result.total })}</span>
                        </div>
                        <textarea
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            className="flex-1 resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[360px] placeholder:text-gray-400 dark:placeholder:text-gray-500 p-4 text-sm leading-relaxed font-mono"
                            placeholder={tr('每行输入一条内容...')}
                            spellCheck={false}
                        ></textarea>
                    </div>

                    <div className="flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">output</span>
                                {tr('处理结果')}
                            </h3>
                            <button
                                type="button"
                                onClick={() => copy(result.text, tr('已复制到剪贴板!'), tr('复制失败'))}
                                disabled={!result.text}
                                className={`${baseButtonClass} bg-primary/10 text-primary hover:bg-primary/20 disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                                <span className="material-symbols-outlined text-base">content_copy</span>
                                <span>{tr('复制')}</span>
                            </button>
                        </div>
                        <textarea
                            value={result.text}
                            readOnly
                            className="flex-1 w-full resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-0 min-h-[360px] p-4 text-sm leading-relaxed font-mono"
                            placeholder={tr('结果将显示在此处')}
                        ></textarea>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 dark:border-gray-700/50 p-4">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        {tr('保留 {kept} 行，移除 {removed} 行', { kept: result.kept, removed: result.total - result.kept })}
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => setInput(result.text)} disabled={!result.text} className={`${ghostButtonClass} disabled:opacity-50 disabled:cursor-not-allowed`}>
                            <span className="material-symbols-outlined text-base">swap_horiz</span>
                            <span>{tr('用结果替换输入')}</span>
                        </button>
                        <button type="button" onClick={() => setInput('')} disabled={!input} className={`${ghostButtonClass} disabled:opacity-50 disabled:cursor-not-allowed`}>
                            <span className="material-symbols-outlined text-base">delete</span>
                            <span>{tr('清空')}</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TextLineTool;
