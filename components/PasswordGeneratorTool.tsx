import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

interface CharsetOption {
    key: 'upper' | 'lower' | 'number' | 'symbol';
    label: string;
    chars: string;
}

const CHARSETS: CharsetOption[] = [
    { key: 'upper', label: '大写字母 (A-Z)', chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' },
    { key: 'lower', label: '小写字母 (a-z)', chars: 'abcdefghijklmnopqrstuvwxyz' },
    { key: 'number', label: '数字 (0-9)', chars: '0123456789' },
    { key: 'symbol', label: '符号 (!@#$...)', chars: '!@#$%^&*()-_=+[]{};:,.<>?/~' },
];

const AMBIGUOUS_CHARS = '0O1lI|';

interface StrengthLevel {
    label: string;
    color: string;
    width: string;
}

/** 基于熵估算强度：熵 = 长度 × log2(字符集大小) */
const getStrength = (entropy: number, tr: (zh: string) => string): StrengthLevel => {
    if (entropy < 40) return { label: tr('弱'), color: 'bg-red-500', width: '25%' };
    if (entropy < 60) return { label: tr('一般'), color: 'bg-amber-500', width: '50%' };
    if (entropy < 100) return { label: tr('强'), color: 'bg-green-500', width: '75%' };
    return { label: tr('极强'), color: 'bg-emerald-600', width: '100%' };
};

const randomUint32 = (buffer: Uint32Array<ArrayBuffer>): number => {
    crypto.getRandomValues(buffer);
    return buffer[0] as number;
};

/** 拒绝采样，避免取模造成的随机性偏差 */
const randomIndex = (max: number): number => {
    const buffer = new Uint32Array(new ArrayBuffer(4));
    const limit = Math.floor(0x100000000 / max) * max;
    let value = randomUint32(buffer);
    while (value >= limit) {
        value = randomUint32(buffer);
    }
    return value % max;
};

const generatePassword = (length: number, pool: string, ensureEachGroup: string[]): string => {
    const chars: string[] = [];
    // 先保证每个已选字符组至少出现一次，再打乱顺序
    for (const group of ensureEachGroup) {
        chars.push(group[randomIndex(group.length)] as string);
    }
    while (chars.length < length) {
        chars.push(pool[randomIndex(pool.length)] as string);
    }
    for (let i = chars.length - 1; i > 0; i--) {
        const j = randomIndex(i + 1);
        [chars[i], chars[j]] = [chars[j] as string, chars[i] as string];
    }
    return chars.slice(0, length).join('');
};

const PasswordGeneratorTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, show, copy } = useToast();

    const [length, setLength] = useState<number>(16);
    const [count, setCount] = useState<number>(5);
    const [enabled, setEnabled] = useState<Record<CharsetOption['key'], boolean>>({
        upper: true,
        lower: true,
        number: true,
        symbol: false,
    });
    const [excludeAmbiguous, setExcludeAmbiguous] = useState<boolean>(false);
    const [passwords, setPasswords] = useState<string[]>([]);

    const selectedGroups = useMemo(
        () => CHARSETS.filter((item) => enabled[item.key]).map((item) => item.chars.replace(excludeAmbiguous ? `[${AMBIGUOUS_CHARS}]` : '', '')),
        [enabled, excludeAmbiguous],
    );

    const pool = useMemo(() => Array.from(new Set(selectedGroups.join(''))).join(''), [selectedGroups]);
    const entropy = length > 0 && pool ? length * Math.log2(pool.length) : 0;
    const strength = getStrength(entropy, tr);

    const handleGenerate = useCallback(() => {
        if (!pool) {
            show(tr('请至少选择一种字符类型'), 'error');
            return;
        }
        const result = Array.from({ length: count }, () => generatePassword(length, pool, selectedGroups));
        setPasswords(result);
    }, [pool, count, length, selectedGroups, show, tr]);

    // 首次进入与参数变化后自动生成，保证页面始终有结果
    useEffect(() => {
        handleGenerate();
    }, [length, count, enabled, excludeAmbiguous]);

    const handleCopyAll = useCallback(() => {
        if (passwords.length) copy(passwords.join('\n'), tr('已复制到剪贴板!'), tr('复制失败'));
    }, [passwords, copy, tr]);

    const checkboxClass = 'h-4 w-4 rounded border-gray-300 accent-primary';
    const labelClass = 'text-xs font-medium text-gray-500 dark:text-gray-400';

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('随机密码生成器')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('自定义长度与字符组合，使用浏览器加密随机数在本地生成高强度密码。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="grid grid-cols-1 lg:grid-cols-2">
                    {/* 左侧：参数 */}
                    <div className="flex flex-col gap-5 p-4 sm:p-6 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between">
                                <label className={labelClass}>{tr('密码长度')}</label>
                                <span className="text-sm font-semibold text-primary">{length}</span>
                            </div>
                            <input
                                type="range"
                                min={4}
                                max={64}
                                step={1}
                                value={length}
                                onChange={(e) => setLength(Number(e.target.value))}
                                className="w-full accent-primary"
                            />
                        </div>

                        <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between">
                                <label className={labelClass}>{tr('生成数量')}</label>
                                <span className="text-sm font-semibold text-primary">{count}</span>
                            </div>
                            <input
                                type="range"
                                min={1}
                                max={20}
                                step={1}
                                value={count}
                                onChange={(e) => setCount(Number(e.target.value))}
                                className="w-full accent-primary"
                            />
                        </div>

                        <div className="flex flex-col gap-2">
                            <label className={labelClass}>{tr('字符类型')}</label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {CHARSETS.map((item) => (
                                    <label
                                        key={item.key}
                                        className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={enabled[item.key]}
                                            onChange={(e) => setEnabled((prev) => ({ ...prev, [item.key]: e.target.checked }))}
                                            className={checkboxClass}
                                        />
                                        <span>{tr(item.label)}</span>
                                    </label>
                                ))}
                            </div>
                            <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                                <input
                                    type="checkbox"
                                    checked={excludeAmbiguous}
                                    onChange={(e) => setExcludeAmbiguous(e.target.checked)}
                                    className={checkboxClass}
                                />
                                <span>{tr('排除易混淆字符 (0 O 1 l I |)')}</span>
                            </label>
                        </div>

                        <button
                            type="button"
                            onClick={handleGenerate}
                            className="flex w-full items-center justify-center gap-2 px-4 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
                        >
                            <span className="material-symbols-outlined text-base">refresh</span>
                            <span>{tr('重新生成')}</span>
                        </button>

                        {/* 强度指示 */}
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between text-xs">
                                <span className={labelClass}>{tr('密码强度')}</span>
                                <span className="text-gray-600 dark:text-gray-300">{tr('约 {n} 位熵', { n: Math.round(entropy) })}</span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                                <div className={`h-full rounded-full transition-all duration-300 ${strength.color}`} style={{ width: pool ? strength.width : '0%' }}></div>
                            </div>
                            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                {pool ? strength.label : tr('请至少选择一种字符类型')}
                            </p>
                        </div>
                    </div>

                    {/* 右侧：结果 */}
                    <div className="flex flex-col p-4 sm:p-6 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex justify-between items-start mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">password</span>
                                {tr('生成结果')}
                            </h3>
                            <button
                                type="button"
                                onClick={handleCopyAll}
                                disabled={!passwords.length}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary rounded-lg text-xs font-medium hover:bg-primary/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                            >
                                <span className="material-symbols-outlined text-base">content_copy</span>
                                <span>{tr('复制全部')}</span>
                            </button>
                        </div>
                        <div className="relative bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 min-h-[400px] p-2">
                            {passwords.length ? (
                                <ul className="flex flex-col gap-1.5">
                                    {passwords.map((password, index) => (
                                        <li key={`${index}-${password}`} className="group flex items-center justify-between gap-2 rounded-lg px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors">
                                            <span className="font-mono text-sm text-gray-900 dark:text-gray-100 break-all">{password}</span>
                                            <button
                                                type="button"
                                                onClick={() => copy(password, tr('已复制到剪贴板!'), tr('复制失败'))}
                                                className="shrink-0 flex items-center justify-center h-8 w-8 rounded-lg text-gray-400 opacity-0 group-hover:opacity-100 hover:text-primary hover:bg-primary/10 transition-all"
                                                aria-label={tr('复制')}
                                                title={tr('复制')}
                                            >
                                                <span className="material-symbols-outlined text-base">content_copy</span>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <div className="flex h-full min-h-[384px] items-center justify-center text-gray-400 dark:text-gray-500">
                                    <div className="text-center">
                                        <span className="material-symbols-outlined text-5xl mb-2 block opacity-50">password</span>
                                        <p className="text-sm">{tr('点击「重新生成」按钮，密码将显示在此处')}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                        <p className="mt-3 text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1">
                            <span className="material-symbols-outlined text-sm">shield_lock</span>
                            {tr('密码仅在您的浏览器中生成，不会被上传或保存。')}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PasswordGeneratorTool;
