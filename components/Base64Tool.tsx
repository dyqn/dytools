import React, { useCallback, useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type Mode = 'encode' | 'decode';

const textToBytes = (text: string): Uint8Array => new TextEncoder().encode(text);

const bytesToText = (bytes: Uint8Array): string => new TextDecoder('utf-8', { fatal: true }).decode(bytes);

/** 分块转换，避免 String.fromCharCode 一次性传入过多参数 */
const bytesToBase64 = (bytes: Uint8Array, urlSafe: boolean): string => {
    const CHUNK_SIZE = 0x8000;
    let binary = '';
    for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
        binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK_SIZE));
    }
    let result = btoa(binary);
    if (urlSafe) {
        result = result.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    return result;
};

/** 同时兼容标准 Base64 与 URL 安全（Base64url），并自动忽略空白与缺失的填充 */
const base64ToBytes = (input: string): Uint8Array => {
    let normalized = input.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
    if (!normalized) return new Uint8Array();
    if (normalized.length % 4 === 1) {
        throw new Error('invalid-length');
    }
    normalized += '='.repeat((4 - (normalized.length % 4)) % 4);
    const binary = atob(normalized);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
};

const Base64Tool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();

    const [mode, setMode] = useState<Mode>('encode');
    const [inputText, setInputText] = useState<string>('');
    const [urlSafe, setUrlSafe] = useState<boolean>(false);

    const result = useMemo<{ text: string; error: string }>(() => {
        if (!inputText) return { text: '', error: '' };
        try {
            if (mode === 'encode') {
                return { text: bytesToBase64(textToBytes(inputText), urlSafe), error: '' };
            }
            return { text: bytesToText(base64ToBytes(inputText)), error: '' };
        } catch {
            return {
                text: '',
                error: mode === 'encode' ? tr('无法编码该内容') : tr('不是有效的 Base64 文本'),
            };
        }
    }, [inputText, mode, urlSafe, tr]);

    const handleCopy = useCallback(() => {
        if (result.text) copy(result.text, tr('已复制到剪贴板!'), tr('复制失败'));
    }, [result.text, copy, tr]);

    const handleSwap = useCallback(() => {
        if (!result.text || result.error) return;
        setInputText(result.text);
        setMode(mode === 'encode' ? 'decode' : 'encode');
    }, [result.text, result.error, mode]);

    const handleClear = useCallback(() => {
        setInputText('');
    }, []);

    const baseButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap';
    const ghostButtonClass = `${baseButtonClass} border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800`;

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('Base64 编解码')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('在文本与 Base64 之间互转，完整支持中文与 Emoji，全部在本地完成。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                {/* 顶部：模式切换与选项 */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
                        <button
                            type="button"
                            onClick={() => setMode('encode')}
                            className={`${baseButtonClass} ${mode === 'encode' ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                        >
                            <span className="material-symbols-outlined text-base">lock</span>
                            <span>{tr('编码')}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode('decode')}
                            className={`${baseButtonClass} ${mode === 'decode' ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                        >
                            <span className="material-symbols-outlined text-base">lock_open</span>
                            <span>{tr('解码')}</span>
                        </button>
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <input
                            type="checkbox"
                            checked={urlSafe}
                            onChange={(e) => setUrlSafe(e.target.checked)}
                            className="h-4 w-4 rounded border-gray-300 accent-primary"
                        />
                        <span>{tr('URL 安全模式（Base64url）')}</span>
                    </label>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2">
                    {/* 左侧：输入 */}
                    <div className="relative flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">input</span>
                                {mode === 'encode' ? tr('原始文本') : tr('Base64 文本')}
                            </h3>
                            <span className="text-xs text-gray-400 dark:text-gray-500">{tr('{n} 字符', { n: inputText.length })}</span>
                        </div>
                        <textarea
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            className="flex-1 resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[360px] placeholder:text-gray-400 dark:placeholder:text-gray-500 p-4 text-sm leading-relaxed font-mono"
                            placeholder={mode === 'encode' ? tr('在此处输入需要编码的文本...') : tr('在此处粘贴 Base64 文本...')}
                            spellCheck={false}
                        ></textarea>
                    </div>

                    {/* 右侧：输出 */}
                    <div className="relative flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex justify-between items-start mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">output</span>
                                {mode === 'encode' ? tr('Base64 结果') : tr('解码后的文本')}
                            </h3>
                            <button
                                onClick={handleCopy}
                                disabled={!result.text}
                                className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 text-primary rounded-lg text-xs font-medium hover:bg-primary/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                            >
                                <span className="material-symbols-outlined text-base">content_copy</span>
                                <span>{tr('复制')}</span>
                            </button>
                        </div>
                        <div className="relative bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 min-h-[360px] overflow-hidden">
                            {result.error ? (
                                <div className="flex h-full min-h-[360px] items-center justify-center p-6 text-center">
                                    <div>
                                        <span className="material-symbols-outlined text-5xl mb-2 block text-red-400">error</span>
                                        <p className="text-sm text-red-500 dark:text-red-400">{result.error}</p>
                                    </div>
                                </div>
                            ) : (
                                <textarea
                                    value={result.text}
                                    readOnly
                                    className="w-full h-full min-h-[360px] resize-none bg-transparent p-4 text-sm leading-relaxed text-gray-900 dark:text-gray-100 focus:outline-0 font-mono"
                                    placeholder={tr('结果将显示在此处')}
                                ></textarea>
                            )}
                        </div>
                    </div>
                </div>

                {/* 底部：操作 */}
                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-gray-200 dark:border-gray-700/50 p-4">
                    <button type="button" onClick={handleSwap} disabled={!result.text || !!result.error} className={ghostButtonClass}>
                        <span className="material-symbols-outlined text-base">swap_horiz</span>
                        <span>{tr('交换输入与结果')}</span>
                    </button>
                    <button type="button" onClick={handleClear} disabled={!inputText} className={ghostButtonClass}>
                        <span className="material-symbols-outlined text-base">delete</span>
                        <span>{tr('清空')}</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Base64Tool;
