import React, { useCallback, useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type Mode = 'draw' | 'shuffle' | 'group';
interface Result {
    mode: Mode;
    items: string[];
    groups?: string[][];
}

const SAMPLE = '张三\n李四\n王五\n赵六\n钱七\n孙八\n周九\n吴十';

/** 拒绝采样，避免取模造成的随机性偏差 */
const randomBelow = (max: number): number => {
    if (max <= 1) return 0;
    const limit = Math.floor(0x100000000 / max) * max;
    const buffer = new Uint32Array(1);
    let value = 0;
    do {
        crypto.getRandomValues(buffer);
        value = buffer[0] as number;
    } while (value >= limit);
    return value % max;
};

const shuffle = (source: string[]): string[] => {
    const result = [...source];
    for (let i = result.length - 1; i > 0; i -= 1) {
        const j = randomBelow(i + 1);
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
};

const RandomPickerTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();
    const [names, setNames] = useState<string>('');
    const [mode, setMode] = useState<Mode>('draw');
    const [drawCount, setDrawCount] = useState<number>(3);
    const [allowRepeat, setAllowRepeat] = useState<boolean>(false);
    const [groupSize, setGroupSize] = useState<number>(3);
    const [result, setResult] = useState<Result | null>(null);
    const [error, setError] = useState<string>('');

    const items = useMemo(() => names.split(/\r?\n/).map((line) => line.trim()).filter(Boolean), [names]);

    const handleRun = useCallback(() => {
        setError('');
        setResult(null);
        if (items.length === 0) { setError(tr('请至少输入一项名单。')); return; }
        if (mode === 'draw') {
            if (drawCount < 1 || drawCount > 500) { setError(tr('抽取人数需在 1 到 500 之间。')); return; }
            if (!allowRepeat && drawCount > items.length) { setError(tr('不允许重复时，抽取人数不能超过名单人数。')); return; }
            const picked = allowRepeat
                ? Array.from({ length: drawCount }, () => items[randomBelow(items.length)])
                : shuffle(items).slice(0, drawCount);
            setResult({ mode, items: picked });
        } else if (mode === 'shuffle') {
            setResult({ mode, items: shuffle(items) });
        } else {
            const size = Math.max(1, Math.min(groupSize, items.length));
            const mixed = shuffle(items);
            const groups: string[][] = [];
            for (let i = 0; i < mixed.length; i += size) groups.push(mixed.slice(i, i + size));
            setResult({ mode, items: mixed, groups });
        }
    }, [items, mode, drawCount, allowRepeat, groupSize, tr]);

    const resultText = useMemo(() => {
        if (!result) return '';
        if (result.mode === 'group' && result.groups) {
            return result.groups.map((group, index) => `${tr('第 {n} 组', { n: index + 1 })}: ${group.join(', ')}`).join('\n');
        }
        return result.items.map((value, index) => `${index + 1}. ${value}`).join('\n');
    }, [result, tr]);

    const inputClass = 'w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary px-3 py-2 text-sm';
    const ghostButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors';

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('随机抽签分组')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('输入名单即可随机抽取、洗牌或分组，结果完全在本地产生。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="grid grid-cols-1 lg:grid-cols-2">
                    <div className="flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">groups</span>
                                {tr('名单与设置')}
                            </h3>
                            <div className="flex gap-2">
                                <button type="button" onClick={() => setNames(SAMPLE)} className={ghostButtonClass}>
                                    <span className="material-symbols-outlined text-base">lightbulb</span>
                                    {tr('填入示例')}
                                </button>
                                <button type="button" onClick={() => { setNames(''); setResult(null); setError(''); }} className={ghostButtonClass}>
                                    <span className="material-symbols-outlined text-base">delete</span>
                                    {tr('清空')}
                                </button>
                            </div>
                        </div>
                        <textarea
                            value={names}
                            onChange={(e) => setNames(e.target.value)}
                            className="w-full resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[220px] placeholder:text-gray-400 dark:placeholder:text-gray-500 p-4 text-sm leading-relaxed"
                            placeholder={tr('每行输入一个名字或编号...')}
                            spellCheck={false}
                        ></textarea>
                        <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">{tr('当前名单共 {n} 项', { n: items.length })}</p>

                        <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-1 mt-4 self-start">
                            {(['draw', 'shuffle', 'group'] as const).map((item) => (
                                <button
                                    key={item}
                                    type="button"
                                    onClick={() => { setMode(item); setResult(null); setError(''); }}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${mode === item ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                                >
                                    <span className="material-symbols-outlined text-base">{item === 'draw' ? 'how_to_reg' : item === 'shuffle' ? 'shuffle' : 'group_work'}</span>
                                    {item === 'draw' ? tr('随机抽取') : item === 'shuffle' ? tr('洗牌排序') : tr('随机分组')}
                                </button>
                            ))}
                        </div>

                        {mode === 'draw' && (
                            <div className="mt-3 grid grid-cols-2 gap-3">
                                <label className="flex flex-col gap-1.5">
                                    <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{tr('抽取人数')}</span>
                                    <input type="number" min={1} max={500} value={drawCount} onChange={(e) => setDrawCount(Number(e.target.value))} className={inputClass} />
                                </label>
                                <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 cursor-pointer select-none pt-5">
                                    <input type="checkbox" checked={allowRepeat} onChange={(e) => setAllowRepeat(e.target.checked)} className="w-4 h-4 accent-primary" />
                                    {tr('允许重复')}
                                </label>
                            </div>
                        )}
                        {mode === 'group' && (
                            <label className="flex flex-col gap-1.5 mt-3">
                                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{tr('每组人数')}</span>
                                <input type="number" min={1} max={100} value={groupSize} onChange={(e) => setGroupSize(Number(e.target.value))} className={inputClass} />
                            </label>
                        )}

                        <button
                            type="button"
                            onClick={handleRun}
                            className="mt-4 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-medium bg-primary text-white hover:opacity-90 transition-opacity"
                        >
                            <span className="material-symbols-outlined text-base">casino</span>
                            {tr('开始抽取')}
                        </button>
                        {error && (
                            <div className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 p-3 mt-3">
                                <span className="material-symbols-outlined text-lg text-red-500">error</span>
                                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">emoji_events</span>
                                {tr('抽取结果')}
                            </h3>
                            <button type="button" onClick={() => { void copy(resultText, tr('已复制到剪贴板!'), tr('复制失败')); }} disabled={!result} className={ghostButtonClass}>
                                <span className="material-symbols-outlined text-base">content_copy</span>
                                {tr('复制全部')}
                            </button>
                        </div>
                        {!result ? (
                            <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 min-h-[320px] p-6 text-center">
                                <span className="material-symbols-outlined text-5xl text-gray-300 dark:text-gray-600">emoji_events</span>
                                <p className="text-sm text-gray-400 dark:text-gray-500">{tr('输入名单并点击开始抽取。')}</p>
                            </div>
                        ) : result.mode === 'group' && result.groups ? (
                            <div className="space-y-2 max-h-[420px] overflow-y-auto">
                                {result.groups.map((group, index) => (
                                    <div key={index} className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3">
                                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2">{tr('第 {n} 组', { n: index + 1 })} <span className="font-normal text-gray-400">({tr('{n} 人', { n: group.length })})</span></p>
                                        <div className="flex flex-wrap gap-1.5">
                                            {group.map((member, i) => (
                                                <span key={`${member}-${i}`} className="px-2.5 py-1 rounded-md bg-primary/10 text-primary text-sm">{member}</span>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[420px] overflow-y-auto">
                                {result.items.map((value, index) => (
                                    <div key={index} className="flex items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2">
                                        <span className="text-xs text-gray-400 w-5">{index + 1}</span>
                                        <span className="text-sm text-gray-800 dark:text-gray-200 break-all">{value}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                        <p className="mt-3 text-xs text-gray-400 dark:text-gray-500">{tr('使用 crypto.getRandomValues 与 Fisher-Yates 洗牌，名单不会被上传或保存。')}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RandomPickerTool;
