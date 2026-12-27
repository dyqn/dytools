import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type HashAlgorithm = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';

const ALGORITHMS: { value: HashAlgorithm; bits: number }[] = [
    { value: 'SHA-1', bits: 160 },
    { value: 'SHA-256', bits: 256 },
    { value: 'SHA-384', bits: 384 },
    { value: 'SHA-512', bits: 512 },
];

const toHex = (buffer: ArrayBuffer): string =>
    Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('');

const digestAll = async (data: Uint8Array): Promise<Record<HashAlgorithm, string>> => {
    if (!crypto.subtle) throw new Error('SubtleCrypto unavailable');
    // 复制为明确的 ArrayBuffer，兼容 TS 7 中 Uint8Array<ArrayBufferLike> 与 BufferSource 的差异
    const buffer = new ArrayBuffer(data.byteLength);
    new Uint8Array(buffer).set(data);
    const results = await Promise.all(
        ALGORITHMS.map(async ({ value }) => [value, toHex(await crypto.subtle.digest(value, buffer))] as const),
    );
    return Object.fromEntries(results) as Record<HashAlgorithm, string>;
};

const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
};

const HashGeneratorTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();

    const [mode, setMode] = useState<'text' | 'file'>('text');
    const [text, setText] = useState<string>('Hello, dytools!');
    const [fileInfo, setFileInfo] = useState<{ name: string; size: number } | null>(null);
    const [hashes, setHashes] = useState<Record<HashAlgorithm, string> | null>(null);
    const [error, setError] = useState<string>('');
    const [computing, setComputing] = useState<boolean>(false);
    const [checksum, setChecksum] = useState<string>('');

    useEffect(() => {
        if (mode !== 'text') return;
        let cancelled = false;
        setComputing(true);
        digestAll(new TextEncoder().encode(text))
            .then((result) => {
                if (!cancelled) {
                    setHashes(result);
                    setError('');
                }
            })
            .catch((e: Error) => {
                if (!cancelled) {
                    setHashes(null);
                    setError(tr('无法计算哈希：{msg}', { msg: e.message }));
                }
            })
            .finally(() => {
                if (!cancelled) setComputing(false);
            });
        return () => { cancelled = true; };
    }, [mode, text, tr]);

    const handleFile = useCallback(async (file: File) => {
        setComputing(true);
        setFileInfo({ name: file.name, size: file.size });
        try {
            const buffer = await file.arrayBuffer();
            const result = await digestAll(new Uint8Array(buffer));
            setHashes(result);
            setError('');
        } catch (e) {
            setHashes(null);
            setError(tr('无法计算哈希：{msg}', { msg: (e as Error).message }));
        } finally {
            setComputing(false);
        }
    }, [tr]);

    const checkState = useMemo<'idle' | 'match' | 'mismatch'>(() => {
        const expected = checksum.trim().replace(/\s/g, '').toLowerCase();
        if (!expected || !hashes) return 'idle';
        return expected === hashes['SHA-256'].toLowerCase() ? 'match' : 'mismatch';
    }, [checksum, hashes]);

    const baseButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap';
    const ghostButtonClass = `${baseButtonClass} border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800`;

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('哈希生成器')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('为文本或文件生成 SHA 系列摘要，用于校验数据完整性。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
                        {(['text', 'file'] as const).map((item) => (
                            <button
                                key={item}
                                type="button"
                                onClick={() => { setMode(item); setHashes(null); setError(''); setFileInfo(null); }}
                                className={`${baseButtonClass} ${mode === item ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                            >
                                <span className="material-symbols-outlined text-base">{item === 'text' ? 'text_fields' : 'upload_file'}</span>
                                <span>{item === 'text' ? tr('文本') : tr('文件')}</span>
                            </button>
                        ))}
                    </div>
                    <span className="text-xs text-gray-400 dark:text-gray-500">{computing ? tr('计算中...') : tr('基于 Web Crypto API，本地计算不上传')}</span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2">
                    <div className="flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">input</span>
                                {mode === 'text' ? tr('输入文本') : tr('选择文件')}
                            </h3>
                            {mode === 'text' && (
                                <button type="button" onClick={() => setText('')} disabled={!text} className={`${ghostButtonClass} disabled:opacity-50 disabled:cursor-not-allowed`}>
                                    <span className="material-symbols-outlined text-base">delete</span>
                                    <span>{tr('清空')}</span>
                                </button>
                            )}
                        </div>
                        {mode === 'text' ? (
                            <textarea
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                                className="flex-1 resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[320px] placeholder:text-gray-400 dark:placeholder:text-gray-500 p-4 text-sm leading-relaxed font-mono"
                                placeholder={tr('在此输入需要计算哈希的文本...')}
                                spellCheck={false}
                            ></textarea>
                        ) : (
                            <label
                                className="flex-1 flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900/50 min-h-[320px] p-6 cursor-pointer hover:border-primary transition-colors"
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => { e.preventDefault(); const file = e.dataTransfer.files?.[0]; if (file) void handleFile(file); }}
                            >
                                <span className="material-symbols-outlined text-5xl text-gray-400 dark:text-gray-500">upload_file</span>
                                <span className="text-sm text-gray-600 dark:text-gray-300 text-center break-all">{fileInfo ? `${fileInfo.name} (${formatSize(fileInfo.size)})` : tr('点击选择文件，或拖拽文件到此处')}</span>
                                <span className="text-xs text-gray-400 dark:text-gray-500">{tr('文件仅在本地读取，不会上传')}</span>
                                <input
                                    type="file"
                                    className="hidden"
                                    onChange={(e) => { const file = e.target.files?.[0]; if (file) void handleFile(file); }}
                                />
                            </label>
                        )}
                    </div>

                    <div className="flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">tag</span>
                                {tr('哈希结果')}
                            </h3>
                            <span className="text-xs text-gray-400 dark:text-gray-500">{tr('{n} 种算法', { n: ALGORITHMS.length })}</span>
                        </div>
                        {error ? (
                            <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 min-h-[320px] p-6 text-center">
                                <span className="material-symbols-outlined text-5xl text-red-400">error</span>
                                <p className="text-sm text-red-500 dark:text-red-400 break-all">{error}</p>
                                <p className="text-xs text-gray-400 dark:text-gray-500">{tr('Web Crypto 需要 HTTPS 或 localhost 环境。')}</p>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {ALGORITHMS.map((algo) => (
                                    <button
                                        key={algo.value}
                                        type="button"
                                        onClick={() => hashes && copy(hashes[algo.value], tr('已复制到剪贴板!'), tr('复制失败'))}
                                        disabled={!hashes}
                                        className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3 text-left hover:border-primary/50 transition-colors disabled:opacity-60 group"
                                    >
                                        <div className="flex items-center justify-between gap-2 mb-1">
                                            <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{algo.value} <span className="font-normal text-gray-400">/ {algo.bits} bit</span></span>
                                            <span className="material-symbols-outlined text-base text-gray-300 dark:text-gray-600 group-hover:text-primary">content_copy</span>
                                        </div>
                                        <code className="block font-mono text-xs text-primary break-all leading-relaxed">{hashes?.[algo.value] || tr('计算中...')}</code>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="border-t border-gray-200 dark:border-gray-700/50 p-4">
                    <h3 className="text-gray-900 dark:text-white text-sm font-semibold flex items-center gap-2 mb-3">
                        <span className="material-symbols-outlined text-lg">verified</span>
                        {tr('校验值对比')}
                    </h3>
                    <div className="flex flex-col sm:flex-row gap-3">
                        <input
                            value={checksum}
                            onChange={(e) => setChecksum(e.target.value)}
                            className="flex-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary px-3 py-2.5 text-sm font-mono"
                            placeholder={tr('粘贴已知的 SHA-256 值进行比对...')}
                            spellCheck={false}
                        />
                        <div className={`flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-sm font-medium ${checkState === 'match' ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' : checkState === 'mismatch' ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'}`}>
                            <span className="material-symbols-outlined text-base">{checkState === 'match' ? 'check_circle' : checkState === 'mismatch' ? 'cancel' : 'help'}</span>
                            <span>{checkState === 'match' ? tr('校验一致') : checkState === 'mismatch' ? tr('校验不一致') : tr('等待输入')}</span>
                        </div>
                    </div>
                    <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">{tr('校验值对比使用 SHA-256 结果，忽略大小写与空白字符。')}</p>
                </div>
            </div>
        </div>
    );
};

export default HashGeneratorTool;
