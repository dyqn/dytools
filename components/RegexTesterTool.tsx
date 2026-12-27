import React, { useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

interface MatchItem {
    index: number;
    text: string;
    groups: string[];
    named: [string, string][];
}

interface Segment {
    text: string;
    highlight: boolean;
}

const FLAG_OPTIONS: { value: string; title: string }[] = [
    { value: 'g', title: '全局匹配' },
    { value: 'i', title: '忽略大小写' },
    { value: 'm', title: '多行模式' },
    { value: 's', title: '点号匹配换行' },
    { value: 'u', title: 'Unicode 模式' },
];

const PRESETS: { label: string; pattern: string; flags: string }[] = [
    { label: '邮箱地址', pattern: '[\\w.+-]+@[\\w-]+\\.[\\w.]+', flags: 'gi' },
    { label: '中国大陆手机号', pattern: '1[3-9]\\d{9}', flags: 'g' },
    { label: '网址链接', pattern: 'https?://[^\\s]+', flags: 'gi' },
    { label: 'IPv4 地址', pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b', flags: 'g' },
    { label: '中文字符', pattern: '[\\u4e00-\\u9fa5]+', flags: 'g' },
    { label: '日期 YYYY-MM-DD', pattern: '\\d{4}-\\d{2}-\\d{2}', flags: 'g' },
    { label: 'HTML 标签', pattern: '<([a-z][a-z0-9]*)\\b[^>]*>', flags: 'gi' },
    { label: '十六进制颜色', pattern: '#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})\\b', flags: 'g' },
    { label: '命名捕获组示例', pattern: '(?<year>\\d{4})-(?<month>\\d{2})', flags: 'g' },
];

const MAX_MATCHES = 500;

const RegexTesterTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();

    const [pattern, setPattern] = useState<string>('[\\w.+-]+@[\\w-]+\\.[\\w.]+');
    const [flags, setFlags] = useState<string[]>(['g', 'i']);
    const [testText, setTestText] = useState<string>(
        '联系邮箱：hello@example.com 或 support@dyqn.com\n电话：13800138000，网址 https://tools.dyqn.com\n日期：2026-12-27，颜色 #ff6600',
    );

    const flagString = flags.join('');

    const result = useMemo<{ matches: MatchItem[]; error: string; truncated: boolean }>(() => {
        if (!pattern) return { matches: [], error: '', truncated: false };
        let regex: RegExp;
        let scan: RegExp;
        try {
            regex = new RegExp(pattern, flagString);
            // matchAll 需要 g 或 y；未开启 g 时只取第一处匹配
            const scanFlags = /[gy]/.test(flagString) ? flagString : `${flagString}g`;
            scan = new RegExp(pattern, scanFlags);
        } catch (e) {
            return { matches: [], error: tr('正则表达式无效：{msg}', { msg: (e as Error).message }), truncated: false };
        }
        void regex;
        const found: MatchItem[] = [];
        let truncated = false;
        try {
            for (const match of testText.matchAll(scan)) {
                if (found.length >= MAX_MATCHES) {
                    truncated = true;
                    break;
                }
                found.push({
                    index: match.index ?? 0,
                    text: match[0],
                    groups: match.slice(1).map((value) => value ?? ''),
                    named: match.groups ? Object.entries(match.groups).map(([key, value]) => [key, value ?? '']) : [],
                });
                if (!/[gy]/.test(flagString)) break;
            }
        } catch (e) {
            return { matches: [], error: tr('匹配执行失败：{msg}', { msg: (e as Error).message }), truncated: false };
        }
        return { matches: found, error: '', truncated };
    }, [pattern, flagString, testText, tr]);

    const segments = useMemo<Segment[]>(() => {
        const parts: Segment[] = [];
        let cursor = 0;
        for (const match of result.matches) {
            // 跳过零宽匹配，避免高亮切片出现空片段
            if (!match.text || match.index < cursor) continue;
            if (match.index > cursor) parts.push({ text: testText.slice(cursor, match.index), highlight: false });
            parts.push({ text: match.text, highlight: true });
            cursor = match.index + match.text.length;
        }
        if (cursor < testText.length) parts.push({ text: testText.slice(cursor), highlight: false });
        return parts;
    }, [result.matches, testText]);

    const toggleFlag = (value: string) => {
        setFlags((prev) => (prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]));
    };

    const applyPreset = (preset: (typeof PRESETS)[number]) => {
        setPattern(preset.pattern);
        setFlags(preset.flags.split(''));
    };

    const baseButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap';

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('正则测试器')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('实时测试正则表达式，高亮匹配结果并查看捕获组。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="flex flex-col gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="flex flex-1 items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-3 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary">
                            <span className="font-mono text-gray-400 dark:text-gray-500 select-none">/</span>
                            <input
                                value={pattern}
                                onChange={(e) => setPattern(e.target.value)}
                                className="flex-1 bg-transparent py-2.5 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-0 placeholder:text-gray-400 dark:placeholder:text-gray-500"
                                placeholder={tr('在此输入正则表达式...')}
                                spellCheck={false}
                            />
                            <span className="font-mono text-gray-400 dark:text-gray-500 select-none">/{flagString}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => copy(pattern, tr('已复制正则表达式!'), tr('复制失败'))}
                            disabled={!pattern}
                            className={`${baseButtonClass} bg-primary/10 text-primary hover:bg-primary/20 disabled:opacity-50 disabled:cursor-not-allowed`}
                        >
                            <span className="material-symbols-outlined text-base">content_copy</span>
                            <span>{tr('复制正则')}</span>
                        </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">{tr('标志位')}</span>
                        {FLAG_OPTIONS.map((flag) => (
                            <button
                                key={flag.value}
                                type="button"
                                onClick={() => toggleFlag(flag.value)}
                                title={tr(flag.title)}
                                className={`${baseButtonClass} border ${flags.includes(flag.value) ? 'bg-primary text-white border-primary' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
                            >
                                <span className="font-mono font-bold">{flag.value}</span>
                                <span className="hidden sm:inline">{tr(flag.title)}</span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2">
                    <div className="flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">input</span>
                                {tr('测试文本')}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setTestText('')}
                                disabled={!testText}
                                className={`${baseButtonClass} border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                                <span className="material-symbols-outlined text-base">delete</span>
                                <span>{tr('清空')}</span>
                            </button>
                        </div>
                        <textarea
                            value={testText}
                            onChange={(e) => setTestText(e.target.value)}
                            className="flex-1 resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[320px] placeholder:text-gray-400 dark:placeholder:text-gray-500 p-4 text-sm leading-relaxed font-mono"
                            placeholder={tr('在此粘贴需要匹配的文本...')}
                            spellCheck={false}
                        ></textarea>
                    </div>

                    <div className="flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">highlight</span>
                                {tr('高亮结果')}
                            </h3>
                            <span className={`text-xs font-medium ${result.error ? 'text-red-500' : 'text-primary'}`}>
                                {result.error ? tr('表达式错误') : tr('{n} 处匹配', { n: result.matches.length })}
                            </span>
                        </div>
                        <div className="flex-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 min-h-[320px] overflow-auto p-4 text-sm leading-relaxed whitespace-pre-wrap break-all font-mono text-gray-900 dark:text-gray-100">
                            {result.error ? (
                                <span className="text-red-500 dark:text-red-400">{result.error}</span>
                            ) : segments.length ? (
                                segments.map((segment, index) =>
                                    segment.highlight ? (
                                        <mark key={index} className="bg-primary/25 text-primary dark:text-primary rounded px-0.5">{segment.text}</mark>
                                    ) : (
                                        <span key={index}>{segment.text}</span>
                                    ),
                                )
                            ) : (
                                <span className="text-gray-400 dark:text-gray-500">{tr('匹配结果将显示在此处')}</span>
                            )}
                        </div>
                    </div>
                </div>

                {!result.error && result.matches.length > 0 && (
                    <div className="border-t border-gray-200 dark:border-gray-700/50 p-4">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-gray-900 dark:text-white text-sm font-semibold flex items-center gap-2">
                                <span className="material-symbols-outlined text-lg">list_alt</span>
                                {tr('匹配详情')}
                            </h3>
                            <button
                                type="button"
                                onClick={() => copy(result.matches.map((m) => m.text).join('\n'), tr('已复制匹配结果!'), tr('复制失败'))}
                                className={`${baseButtonClass} bg-primary/10 text-primary hover:bg-primary/20`}
                            >
                                <span className="material-symbols-outlined text-base">content_copy</span>
                                <span>{tr('复制全部匹配')}</span>
                            </button>
                        </div>
                        {result.truncated && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 mb-3">{tr('匹配数量过多，仅显示前 {n} 条。', { n: MAX_MATCHES })}</p>
                        )}
                        <div className="max-h-64 overflow-auto space-y-2">
                            {result.matches.map((match, index) => (
                                <div key={index} className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 p-3 text-xs">
                                    <div className="flex items-start justify-between gap-3">
                                        <span className="shrink-0 font-medium text-gray-500 dark:text-gray-400">#{index + 1} @ {match.index}</span>
                                        <code className="font-mono text-gray-900 dark:text-gray-100 break-all text-right">{match.text || tr('(零宽匹配)')}</code>
                                    </div>
                                    {(match.groups.length > 0 || match.named.length > 0) && (
                                        <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700 space-y-1">
                                            {match.named.map(([key, value]) => (
                                                <div key={key} className="flex gap-2">
                                                    <span className="text-primary shrink-0">{key}:</span>
                                                    <code className="font-mono text-gray-600 dark:text-gray-300 break-all">{value || tr('(空)')}</code>
                                                </div>
                                            ))}
                                            {match.named.length === 0 && match.groups.map((value, groupIndex) => (
                                                <div key={groupIndex} className="flex gap-2">
                                                    <span className="text-gray-400 shrink-0">${groupIndex + 1}:</span>
                                                    <code className="font-mono text-gray-600 dark:text-gray-300 break-all">{value || tr('(空)')}</code>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="border-t border-gray-200 dark:border-gray-700/50 p-4">
                    <h3 className="text-gray-900 dark:text-white text-sm font-semibold flex items-center gap-2 mb-3">
                        <span className="material-symbols-outlined text-lg">bolt</span>
                        {tr('常用正则速查')}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                        {PRESETS.map((preset) => (
                            <button
                                key={preset.label}
                                type="button"
                                onClick={() => applyPreset(preset)}
                                title={preset.pattern}
                                className={`${baseButtonClass} border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-primary hover:text-primary dark:hover:bg-gray-800`}
                            >
                                <span>{tr(preset.label)}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RegexTesterTool;
