import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

const pad = (value: number): string => String(value).padStart(2, '0');

/** 把本地时间格式化成 datetime-local 输入框需要的 YYYY-MM-DDTHH:mm:ss */
const toLocalInputValue = (date: Date): string =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;

const formatLocal = (date: Date): string =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;

const TimestampConverterTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();

    const [now, setNow] = useState<Date>(() => new Date());
    const [timestampInput, setTimestampInput] = useState<string>('');
    const [dateTimeInput, setDateTimeInput] = useState<string>(() => toLocalInputValue(new Date()));

    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const timeZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);

    // 时间戳 -> 日期
    const timestampResult = useMemo(() => {
        const raw = timestampInput.trim();
        if (!raw) return null;
        if (!/^-?\d+$/.test(raw)) return { error: tr('请输入纯数字时间戳') } as const;
        const value = Number(raw);
        const isMilliseconds = Math.abs(value) >= 1e11;
        const date = new Date(isMilliseconds ? value : value * 1000);
        if (Number.isNaN(date.getTime())) return { error: tr('时间戳超出可转换范围') } as const;
        return {
            unit: isMilliseconds ? 'ms' : 's',
            local: formatLocal(date),
            iso: date.toISOString(),
            utc: date.toUTCString(),
            weekday: new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(date),
        };
    }, [timestampInput, tr]);

    // 日期 -> 时间戳（datetime-local 按本地时区解释）
    const dateResult = useMemo(() => {
        const date = new Date(dateTimeInput);
        if (Number.isNaN(date.getTime())) return null;
        return { seconds: Math.floor(date.getTime() / 1000), milliseconds: date.getTime(), iso: date.toISOString() };
    }, [dateTimeInput]);

    const handleUseNow = useCallback(() => {
        const current = new Date();
        setTimestampInput(String(Math.floor(current.getTime() / 1000)));
        setDateTimeInput(toLocalInputValue(current));
    }, []);

    const labelClass = 'text-xs font-medium text-gray-500 dark:text-gray-400';
    const valueClass = 'font-mono text-sm text-gray-900 dark:text-gray-100 break-all';

    const ResultRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2">
            <div className="min-w-0">
                <p className="text-[10px] font-semibold tracking-wider text-gray-400 uppercase">{label}</p>
                <p className={valueClass}>{value}</p>
            </div>
            <button
                type="button"
                onClick={() => copy(value, tr('已复制到剪贴板!'), tr('复制失败'))}
                className="flex shrink-0 items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-lg text-xs font-medium hover:bg-primary/20 transition-colors"
            >
                <span className="material-symbols-outlined text-base">content_copy</span>
                <span>{tr('复制')}</span>
            </button>
        </div>
    );

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('时间戳转换')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('Unix 时间戳与日期时间互转，自动识别秒与毫秒，显示本地与 UTC 时间。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            {/* 当前时间 */}
            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm mb-6">
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-6">
                    <div>
                        <p className={labelClass}>{tr('当前时间')}</p>
                        <p className="text-2xl font-semibold text-gray-900 dark:text-white font-mono mt-1">{formatLocal(now)}</p>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{tr('时区：{zone}', { zone: timeZone })}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => copy(String(Math.floor(now.getTime() / 1000)), tr('已复制到剪贴板!'), tr('复制失败'))}
                            className="flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
                        >
                            <span className="material-symbols-outlined text-base">schedule</span>
                            <span>{Math.floor(now.getTime() / 1000)}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => copy(String(now.getTime()), tr('已复制到剪贴板!'), tr('复制失败'))}
                            className="flex items-center gap-1.5 px-4 py-2 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                        >
                            <span className="material-symbols-outlined text-base">timer</span>
                            <span>{now.getTime()}</span>
                        </button>
                        <button
                            type="button"
                            onClick={handleUseNow}
                            className="flex items-center gap-1.5 px-4 py-2 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                        >
                            <span className="material-symbols-outlined text-base">my_location</span>
                            <span>{tr('填入当前时间')}</span>
                        </button>
                    </div>
                </div>
            </div>

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="grid grid-cols-1 lg:grid-cols-2">
                    {/* 时间戳 -> 日期 */}
                    <div className="flex flex-col gap-3 p-4 sm:p-6 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                            <span className="material-symbols-outlined text-xl">arrow_forward</span>
                            {tr('时间戳 → 日期')}
                        </h3>
                        <input
                            type="text"
                            inputMode="numeric"
                            value={timestampInput}
                            onChange={(e) => setTimestampInput(e.target.value)}
                            className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary px-4 py-2 text-sm font-mono"
                            placeholder={tr('输入 Unix 时间戳，如 1735286400')}
                        />
                        {timestampResult && 'error' in timestampResult ? (
                            <p className="text-xs text-red-500 dark:text-red-400 flex items-center gap-1">
                                <span className="material-symbols-outlined text-sm">error</span>
                                {timestampResult.error}
                            </p>
                        ) : timestampResult ? (
                            <div className="flex flex-col gap-2">
                                <p className="text-xs text-gray-400 dark:text-gray-500">{tr('已识别为{n}时间戳', { n: timestampResult.unit === 'ms' ? tr('毫秒') : tr('秒') })}</p>
                                <ResultRow label={tr('本地时间')} value={`${timestampResult.local} · ${timestampResult.weekday}`} />
                                <ResultRow label="ISO 8601" value={timestampResult.iso} />
                                <ResultRow label="UTC" value={timestampResult.utc} />
                            </div>
                        ) : (
                            <div className="flex h-40 items-center justify-center text-sm text-gray-400 dark:text-gray-500">
                                {tr('输入时间戳后日期将显示在此处')}
                            </div>
                        )}
                    </div>

                    {/* 日期 -> 时间戳 */}
                    <div className="flex flex-col gap-3 p-4 sm:p-6 bg-gray-50/50 dark:bg-gray-800/30">
                        <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                            <span className="material-symbols-outlined text-xl">arrow_back</span>
                            {tr('日期 → 时间戳')}
                        </h3>
                        <input
                            type="datetime-local"
                            step={1}
                            value={dateTimeInput}
                            onChange={(e) => setDateTimeInput(e.target.value)}
                            className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary px-4 py-2 text-sm font-mono"
                        />
                        <p className="text-xs text-gray-400 dark:text-gray-500">{tr('按本地时区 {zone} 解析', { zone: timeZone })}</p>
                        {dateResult ? (
                            <div className="flex flex-col gap-2">
                                <ResultRow label={tr('秒级时间戳')} value={String(dateResult.seconds)} />
                                <ResultRow label={tr('毫秒时间戳')} value={String(dateResult.milliseconds)} />
                                <ResultRow label="ISO 8601" value={dateResult.iso} />
                            </div>
                        ) : (
                            <div className="flex h-40 items-center justify-center text-sm text-gray-400 dark:text-gray-500">
                                {tr('选择日期后时间戳将显示在此处')}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TimestampConverterTool;
