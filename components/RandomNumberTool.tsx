import React, { useCallback, useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

/** 拒绝采样，避免取模造成的随机性偏差 */
const randomUint32 = (): number => {
    const buffer = new Uint32Array(1);
    crypto.getRandomValues(buffer);
    return buffer[0] as number;
};

const randomBelow = (max: number): number => {
    if (max <= 1) return 0;
    const limit = Math.floor(0x100000000 / max) * max;
    let value = randomUint32();
    while (value >= limit) value = randomUint32();
    return value % max;
};

const randomUnit = (): number => randomUint32() / 0x100000000;

const RandomNumberTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();
    const [minInput, setMinInput] = useState<string>('1');
    const [maxInput, setMaxInput] = useState<string>('100');
    const [count, setCount] = useState<number>(10);
    const [kind, setKind] = useState<'integer' | 'decimal'>('integer');
    const [digits, setDigits] = useState<number>(2);
    const [allowRepeat, setAllowRepeat] = useState<boolean>(true);
    const [results, setResults] = useState<number[] | null>(null);
    const [error, setError] = useState<string>('');

    const handleGenerate = useCallback(() => {
        const lo = Number(minInput);
        const hi = Number(maxInput);
        setResults(null);
        if (minInput.trim() === '' || maxInput.trim() === '' || !Number.isFinite(lo) || !Number.isFinite(hi)) {
            setError(tr('请输入有效的最小值与最大值。'));
            return;
        }
        if (lo > hi) { setError(tr('最小值不能大于最大值。')); return; }
        if (count < 1 || count > 100) { setError(tr('数量需在 1 到 100 之间。')); return; }

        const output: number[] = [];
        if (kind === 'integer') {
            const start = Math.ceil(lo);
            const end = Math.floor(hi);
            const span = end - start + 1;
            if (span < 1) { setError(tr('该范围内没有整数。')); return; }
            if (span > 1e9) { setError(tr('整数范围过大，请缩小到 10 亿以内。')); return; }
            if (!allowRepeat && span < count) { setError(tr('不允许重复时，可选数值数量不足。')); return; }
            const used = new Set<number>();
            while (output.length < count) {
                const value = start + randomBelow(span);
                if (allowRepeat || !used.has(value)) {
                    used.add(value);
                    output.push(value);
                }
            }
        } else {
            const factor = 10 ** digits;
            const used = new Set<number>();
            let attempts = 0;
            const maxAttempts = count * 200;
            while (output.length < count && attempts < maxAttempts) {
                attempts += 1;
                const value = Math.round((lo + (hi - lo) * randomUnit()) * factor) / factor;
                if (allowRepeat || !used.has(value)) {
                    used.add(value);
                    output.push(value);
                }
            }
            if (output.length < count) {
                setError(tr('数值范围过小，无法生成足够的不重复结果。'));
                return;
            }
        }
        setResults(output);
        setError('');
    }, [minInput, maxInput, count, kind, digits, allowRepeat, tr]);

    const resultText = useMemo(() => (results ?? []).map((n) => (kind === 'decimal' ? n.toFixed(digits) : String(n))), [results, kind, digits]);

    const stats = useMemo(() => {
        if (!results || results.length === 0) return null;
        const sum = results.reduce((a, b) => a + b, 0);
        const fixed = kind === 'decimal' ? digits : 2;
        return {
            min: Math.min(...results).toFixed(fixed),
            max: Math.max(...results).toFixed(fixed),
            sum: sum.toFixed(fixed),
            avg: (sum / results.length).toFixed(fixed),
        };
    }, [results, kind, digits]);

    const baseButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap';
    const ghostButtonClass = `${baseButtonClass} border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800`;
    const inputClass = 'w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary px-3 py-2 text-sm';

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('随机数生成器')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('按指定范围与数量生成随机数，基于浏览器安全随机源。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="grid grid-cols-1 lg:grid-cols-2">
                    <div className="flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2 mb-4">
                            <span className="material-symbols-outlined text-xl">tune</span>
                            {tr('生成设置')}
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                            <label className="flex flex-col gap-1.5">
                                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{tr('最小值')}</span>
                                <input type="number" value={minInput} onChange={(e) => setMinInput(e.target.value)} className={inputClass} />
                            </label>
                            <label className="flex flex-col gap-1.5">
                                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{tr('最大值')}</span>
                                <input type="number" value={maxInput} onChange={(e) => setMaxInput(e.target.value)} className={inputClass} />
                            </label>
                        </div>
                        <label className="flex flex-col gap-1.5 mt-3">
                            <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{tr('数量')} <span className="font-normal text-gray-400">({tr('1 到 100')})</span></span>
                            <input
                                type="number"
                                min={1}
                                max={100}
                                value={count}
                                onChange={(e) => setCount(Number(e.target.value))}
                                className={inputClass}
                            />
                        </label>
                        <div className="mt-3">
                            <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{tr('数值类型')}</span>
                            <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-1 mt-1.5">
                                {(['integer', 'decimal'] as const).map((item) => (
                                    <button
                                        key={item}
                                        type="button"
                                        onClick={() => { setKind(item); setResults(null); setError(''); }}
                                        className={`${baseButtonClass} ${kind === item ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                                    >
                                        {item === 'integer' ? tr('整数') : tr('小数')}
                                    </button>
                                ))}
                            </div>
                        </div>
                        {kind === 'decimal' && (
                            <label className="flex flex-col gap-1.5 mt-3">
                                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{tr('小数位数')}</span>
                                <select value={digits} onChange={(e) => { setDigits(Number(e.target.value)); setResults(null); }} className={inputClass}>
                                    {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
                                </select>
                            </label>
                        )}
                        <label className="flex items-center gap-2 mt-4 text-sm text-gray-600 dark:text-gray-400 cursor-pointer select-none">
                            <input type="checkbox" checked={allowRepeat} onChange={(e) => { setAllowRepeat(e.target.checked); setResults(null); }} className="w-4 h-4 accent-primary" />
                            {tr('允许重复')}
                        </label>
                        <button
                            type="button"
                            onClick={handleGenerate}
                            className="mt-5 flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-medium bg-primary text-white hover:opacity-90 transition-opacity"
                        >
                            <span className="material-symbols-outlined text-base">casino</span>
                            {tr('生成随机数')}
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
                                <span className="material-symbols-outlined text-xl">output</span>
                                {tr('生成结果')}
                            </h3>
                            <button
                                type="button"
                                onClick={() => { void copy(resultText.join('\n'), tr('已复制到剪贴板!'), tr('复制失败')); }}
                                disabled={!results}
                                className={`${ghostButtonClass} disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                                <span className="material-symbols-outlined text-base">content_copy</span>
                                {tr('复制全部')}
                            </button>
                        </div>
                        {!results ? (
                            <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 min-h-[240px] p-6 text-center">
                                <span className="material-symbols-outlined text-5xl text-gray-300 dark:text-gray-600">casino</span>
                                <p className="text-sm text-gray-400 dark:text-gray-500">{tr('设置参数后点击生成按钮。')}</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[300px] overflow-y-auto">
                                {resultText.map((value, index) => (
                                    <button
                                        key={`${value}-${index}`}
                                        type="button"
                                        onClick={() => { void copy(value, tr('已复制到剪贴板!'), tr('复制失败')); }}
                                        className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-2 py-2 font-mono text-sm text-primary hover:border-primary/60 transition-colors text-center"
                                    >
                                        {value}
                                    </button>
                                ))}
                            </div>
                        )}
                        {stats && (
                            <div className="grid grid-cols-4 gap-2 mt-3">
                                {[
                                    { label: tr('最小值'), value: stats.min },
                                    { label: tr('最大值'), value: stats.max },
                                    { label: tr('总和'), value: stats.sum },
                                    { label: tr('平均值'), value: stats.avg },
                                ].map((item) => (
                                    <div key={item.label} className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-2 text-center">
                                        <p className="text-[11px] text-gray-400 dark:text-gray-500 mb-0.5">{item.label}</p>
                                        <p className="font-mono text-xs font-semibold text-gray-700 dark:text-gray-300 break-all">{item.value}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                        <p className="mt-3 text-xs text-gray-400 dark:text-gray-500">{tr('使用 crypto.getRandomValues 作为随机源，并通过拒绝采样消除取模偏差，适合抽奖、抽样与测试数据。')}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RandomNumberTool;
