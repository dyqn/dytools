import React, { useCallback, useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type Mode = 'encode' | 'decode';
type EncodeMode = 'component' | 'full';

const UrlEncoderTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();

    const [mode, setMode] = useState<Mode>('encode');
    const [encodeMode, setEncodeMode] = useState<EncodeMode>('component');
    const [plusAsSpace, setPlusAsSpace] = useState<boolean>(true);
    const [input, setInput] = useState<string>('');

    const result = useMemo<{ text: string; error: string }>(() => {
        if (!input) return { text: '', error: '' };
        try {
            if (mode === 'encode') {
                const encoder = encodeMode === 'component' ? encodeURIComponent : encodeURI;
                return { text: input.split('\n').map((line) => encoder(line)).join('\n'), error: '' };
            }
            const decoder = encodeMode === 'component' ? decodeURIComponent : decodeURI;
            const normalized = plusAsSpace ? input.replace(/\+/g, ' ') : input;
            return { text: normalized.split('\n').map((line) => decoder(line)).join('\n'), error: '' };
        } catch {
            return { text: '', error: tr('解码失败，请检查是否存在不完整的 % 转义序列。') };
        }
    }, [input, mode, encodeMode, plusAsSpace, tr]);

    const handleSwap = useCallback(() => {
        if (!result.text || result.error) return;
        setInput(result.text);
        setMode(mode === 'encode' ? 'decode' : 'encode');
    }, [result.text, result.error, mode]);

    const baseButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap';
    const ghostButtonClass = `${baseButtonClass} border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800`;

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('URL 编解码')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('对网址或参数进行百分号编码与解码，完整支持中文、空格与特殊字符。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
                        <button
                            type="button"
                            onClick={() => setMode('encode')}
                            className={`${baseButtonClass} ${mode === 'encode' ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                        >
                            <span className="material-symbols-outlined text-base">link</span>
                            <span>{tr('编码')}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode('decode')}
                            className={`${baseButtonClass} ${mode === 'decode' ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                        >
                            <span className="material-symbols-outlined text-base">link_off</span>
                            <span>{tr('解码')}</span>
                        </button>
                    </div>

                    <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
                        <button
                            type="button"
                            onClick={() => setEncodeMode('component')}
                            className={`${baseButtonClass} ${encodeMode === 'component' ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                        >
                            <span>{tr('仅参数')}</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setEncodeMode('full')}
                            className={`${baseButtonClass} ${encodeMode === 'full' ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                        >
                            <span>{tr('完整网址')}</span>
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2">
                    <div className="relative flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">input</span>
                                {mode === 'encode' ? tr('原始文本') : tr('编码后的文本')}
                            </h3>
                            <span className="text-xs text-gray-400 dark:text-gray-500">{tr('{n} 字符', { n: input.length })}</span>
                        </div>
                        <textarea
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            className="flex-1 resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[360px] placeholder:text-gray-400 dark:placeholder:text-gray-500 p-4 text-sm leading-relaxed font-mono"
                            placeholder={mode === 'encode' ? tr('在此处输入网址或需要编码的参数...') : tr('在此处粘贴编码后的 URL...')}
                            spellCheck={false}
                        ></textarea>
                    </div>

                    <div className="relative flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex justify-between items-start mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">output</span>
                                {mode === 'encode' ? tr('编码结果') : tr('解码结果')}
                            </h3>
                            <button
                                onClick={() => copy(result.text, tr('已复制到剪贴板!'), tr('复制失败'))}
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

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 dark:border-gray-700/50 p-4">
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                        <input
                            type="checkbox"
                            checked={plusAsSpace}
                            onChange={(e) => setPlusAsSpace(e.target.checked)}
                            className="h-4 w-4 rounded border-gray-300 accent-primary"
                        />
                        <span>{tr('解码时把 + 视为空格')}</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={handleSwap} disabled={!result.text || !!result.error} className={ghostButtonClass}>
                            <span className="material-symbols-outlined text-base">swap_horiz</span>
                            <span>{tr('交换输入与结果')}</span>
                        </button>
                        <button type="button" onClick={() => setInput('')} disabled={!input} className={ghostButtonClass}>
                            <span className="material-symbols-outlined text-base">delete</span>
                            <span>{tr('清空')}</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default UrlEncoderTool;
