import React, { useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const BASES = Array.from({ length: 35 }, (_, index) => index + 2);

const BASE_LABELS: Record<number, string> = {
    2: '二进制',
    8: '八进制',
    10: '十进制',
    16: '十六进制',
};

const parseInBase = (raw: string, base: number): bigint => {
    const cleaned = raw.replace(/[\s,_]/g, '');
    if (!cleaned) throw new Error('empty');
    let negative = false;
    let body = cleaned;
    if (body[0] === '-') { negative = true; body = body.slice(1); }
    else if (body[0] === '+') { body = body.slice(1); }
    if (!body) throw new Error('empty');
    if (body.length > 2000) throw new Error('too-long');
    let value = 0n;
    const bigBase = BigInt(base);
    for (const char of body.toUpperCase()) {
        const digit = DIGITS.indexOf(char);
        if (digit < 0 || digit >= base) throw new Error(`invalid:${char}`);
        value = value * bigBase + BigInt(digit);
    }
    return negative ? -value : value;
};

const toBaseString = (value: bigint, base: number): string => {
    if (value === 0n) return '0';
    const bigBase = BigInt(base);
    let remaining = value < 0n ? -value : value;
    let output = '';
    while (remaining > 0n) {
        output = DIGITS[Number(remaining % bigBase)] + output;
        remaining /= bigBase;
    }
    return value < 0n ? `-${output}` : output;
};

const BaseConverterTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();

    const [input, setInput] = useState<string>('2026');
    const [fromBase, setFromBase] = useState<number>(10);
    const [customBase, setCustomBase] = useState<number>(36);

    const result = useMemo<{ value: bigint | null; error: string }>(() => {
        try {
            return { value: parseInBase(input, fromBase), error: '' };
        } catch (e) {
            const message = (e as Error).message;
            if (message === 'empty') return { value: null, error: '' };
            if (message === 'too-long') return { value: null, error: tr('输入过长，最多支持 2000 个字符。') };
            if (message.startsWith('invalid:')) {
                return { value: null, error: tr('字符 {ch} 不属于 {base} 进制。', { ch: message.slice(8), base: fromBase }) };
            }
            return { value: null, error: message };
        }
    }, [input, fromBase, tr]);

    const targets = useMemo(() => Array.from(new Set([2, 8, 10, 16, customBase])), [customBase]);

    const baseButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap';
    const ghostButtonClass = `${baseButtonClass} border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800`;

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('进制转换器')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('在 2 到 36 进制之间互转，支持任意长度的大整数。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="grid grid-cols-1 lg:grid-cols-2">
                    <div className="flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">input</span>
                                {tr('输入数值')}
                            </h3>
                            <button type="button" onClick={() => setInput('')} disabled={!input} className={`${ghostButtonClass} disabled:opacity-50 disabled:cursor-not-allowed`}>
                                <span className="material-symbols-outlined text-base">delete</span>
                                <span>{tr('清空')}</span>
                            </button>
                        </div>
                        <textarea
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            className="w-full resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[140px] p-4 text-base font-mono break-all"
                            placeholder={tr('输入要转换的数值...')}
                            spellCheck={false}
                        ></textarea>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                            <span className="text-xs text-gray-500 dark:text-gray-400">{tr('源进制')}</span>
                            <select
                                value={fromBase}
                                onChange={(e) => setFromBase(Number(e.target.value))}
                                className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary px-3 py-2 text-sm"
                            >
                                {BASES.map((base) => (
                                    <option key={base} value={base}>{tr('{base} 进制', { base })}{BASE_LABELS[base] ? ` — ${tr(BASE_LABELS[base])}` : ''}</option>
                                ))}
                            </select>
                        </div>
                        {result.error ? (
                            <p className="mt-3 text-sm text-red-500 dark:text-red-400 flex items-start gap-1.5">
                                <span className="material-symbols-outlined text-base shrink-0">error</span>
                                <span>{result.error}</span>
                            </p>
                        ) : (
                            <div className="mt-4 rounded-lg bg-primary/5 border border-primary/20 p-4">
                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{tr('解析为十进制')}</p>
                                <p className="font-mono text-lg font-bold text-primary break-all">{result.value === null ? '—' : result.value.toString()}</p>
                            </div>
                        )}
                        <div className="mt-auto pt-5 space-y-1.5 text-xs text-gray-400 dark:text-gray-500">
                            <p>{tr('支持负号、空格、下划线与逗号作为分隔符，字母不区分大小写。')}</p>
                            <p>{tr('使用 BigInt 计算，不受 JavaScript 数字精度限制。')}</p>
                        </div>
                    </div>

                    <div className="flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">output</span>
                                {tr('转换结果')}
                            </h3>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-500 dark:text-gray-400 hidden sm:inline">{tr('自定义')}</span>
                                <select
                                    value={customBase}
                                    onChange={(e) => setCustomBase(Number(e.target.value))}
                                    className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 px-2 py-1.5 text-xs focus:outline-0 focus:border-primary"
                                >
                                    {BASES.map((base) => <option key={base} value={base}>{base}</option>)}
                                </select>
                            </div>
                        </div>
                        {result.value === null ? (
                            <div className="flex flex-1 items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 min-h-[320px] text-gray-400 dark:text-gray-500 text-sm">
                                {tr('请输入有效的数值')}
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {targets.map((base) => {
                                    const value = toBaseString(result.value!, base);
                                    return (
                                        <button
                                            key={base}
                                            type="button"
                                            onClick={() => copy(value, tr('已复制到剪贴板!'), tr('复制失败'))}
                                            className="w-full flex items-center justify-between gap-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3 text-left hover:border-primary/50 transition-colors group"
                                        >
                                            <span className="shrink-0 text-xs font-semibold text-gray-600 dark:text-gray-300 min-w-[110px]">
                                                {tr('{base} 进制', { base })}{BASE_LABELS[base] ? <span className="block font-normal text-gray-400">{tr(BASE_LABELS[base])}</span> : null}
                                            </span>
                                            <span className="flex items-center gap-2 min-w-0">
                                                <code className="font-mono text-sm text-primary break-all text-right">{value}</code>
                                                <span className="material-symbols-outlined text-base text-gray-300 dark:text-gray-600 group-hover:text-primary shrink-0">content_copy</span>
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BaseConverterTool;
