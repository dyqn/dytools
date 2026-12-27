import React, { useCallback, useEffect, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type BraceStyle = 'none' | 'urn' | 'braces';

/** 手动构造 UUID v4，不依赖 crypto.randomUUID，避免非安全上下文下不可用 */
const makeUuid = (): string => {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

const BRACE_OPTIONS: { value: BraceStyle; label: string }[] = [
    { value: 'none', label: '无前缀' },
    { value: 'urn', label: 'URN 格式' },
    { value: 'braces', label: '大括号包裹' },
];

const UuidGeneratorTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy, show } = useToast();

    const [count, setCount] = useState<number>(5);
    const [uppercase, setUppercase] = useState<boolean>(false);
    const [hyphens, setHyphens] = useState<boolean>(true);
    const [braceStyle, setBraceStyle] = useState<BraceStyle>('none');
    const [uuids, setUuids] = useState<string[]>([]);

    const formatUuid = useCallback((raw: string): string => {
        let value = hyphens ? raw : raw.replace(/-/g, '');
        if (uppercase) value = value.toUpperCase();
        if (braceStyle === 'urn') value = `urn:uuid:${value}`;
        if (braceStyle === 'braces') value = `{${value}}`;
        return value;
    }, [hyphens, uppercase, braceStyle]);

    const generate = useCallback(() => {
        setUuids(Array.from({ length: count }, () => formatUuid(makeUuid())));
    }, [count, formatUuid]);

    useEffect(() => {
        generate();
    }, [generate]);

    const handleDownload = () => {
        const blob = new Blob([uuids.join('\n')], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'uuids.txt';
        link.click();
        URL.revokeObjectURL(url);
        show(tr('已开始下载'));
    };

    const baseButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap';
    const ghostButtonClass = `${baseButtonClass} border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800`;
    const primaryButtonClass = `${baseButtonClass} bg-primary text-white hover:bg-primary/90`;

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('UUID 生成器')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('批量生成 UUID v4，基于浏览器安全随机数，本地生成不上传。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="flex flex-wrap items-center gap-4 border-b border-gray-200 dark:border-gray-700/50 p-4">
                    <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <span>{tr('数量')}</span>
                        <input
                            type="number"
                            min={1}
                            max={50}
                            value={count}
                            onChange={(e) => setCount(Math.min(50, Math.max(1, Number(e.target.value) || 1)))}
                            className="w-20 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary px-3 py-2 text-sm font-mono"
                        />
                    </label>
                    <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <span>{tr('格式')}</span>
                        <select
                            value={braceStyle}
                            onChange={(e) => setBraceStyle(e.target.value as BraceStyle)}
                            className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary px-3 py-2 text-sm"
                        >
                            {BRACE_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>{tr(option.label)}</option>
                            ))}
                        </select>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <input type="checkbox" checked={hyphens} onChange={(e) => setHyphens(e.target.checked)} className="h-4 w-4 rounded border-gray-300 accent-primary" />
                        <span>{tr('保留连字符')}</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} className="h-4 w-4 rounded border-gray-300 accent-primary" />
                        <span>{tr('大写')}</span>
                    </label>
                </div>

                <div className="p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                        <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                            <span className="material-symbols-outlined text-xl">output</span>
                            {tr('生成结果')}
                            <span className="text-xs font-normal text-gray-400 dark:text-gray-500">{tr('{n} 个', { n: uuids.length })}</span>
                        </h3>
                        <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={() => copy(uuids.join('\n'), tr('已复制到剪贴板!'), tr('复制失败'))} disabled={!uuids.length} className={`${primaryButtonClass} disabled:opacity-50 disabled:cursor-not-allowed`}>
                                <span className="material-symbols-outlined text-base">content_copy</span>
                                <span>{tr('复制全部')}</span>
                            </button>
                            <button type="button" onClick={generate} className={ghostButtonClass}>
                                <span className="material-symbols-outlined text-base">refresh</span>
                                <span>{tr('重新生成')}</span>
                            </button>
                            <button type="button" onClick={handleDownload} disabled={!uuids.length} className={`${ghostButtonClass} disabled:opacity-50 disabled:cursor-not-allowed`}>
                                <span className="material-symbols-outlined text-base">download</span>
                                <span>{tr('下载 TXT')}</span>
                            </button>
                        </div>
                    </div>

                    <div className="space-y-2">
                        {uuids.map((uuid, index) => (
                            <button
                                key={`${index}-${uuid}`}
                                type="button"
                                onClick={() => copy(uuid, tr('已复制到剪贴板!'), tr('复制失败'))}
                                className="w-full flex items-center gap-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-4 py-3 text-left hover:border-primary/50 transition-colors group"
                            >
                                <span className="text-xs text-gray-400 dark:text-gray-500 w-8 shrink-0 font-mono">{index + 1}</span>
                                <code className="flex-1 font-mono text-sm text-gray-900 dark:text-gray-100 break-all">{uuid}</code>
                                <span className="material-symbols-outlined text-base text-gray-300 dark:text-gray-600 group-hover:text-primary shrink-0">content_copy</span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex items-start gap-1.5 border-t border-gray-200 dark:border-gray-700/50 p-4 text-xs text-gray-500 dark:text-gray-400">
                    <span className="material-symbols-outlined text-base shrink-0">info</span>
                    <span>{tr('UUID v4 使用 crypto.getRandomValues 生成 122 位随机数，理论重复概率极低，适合作为数据库主键、会话标识与测试数据的唯一标识。')}</span>
                </div>
            </div>
        </div>
    );
};

export default UuidGeneratorTool;
