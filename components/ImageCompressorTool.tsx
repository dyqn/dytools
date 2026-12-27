import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type OutputFormat = 'auto' | 'image/jpeg' | 'image/png' | 'image/webp';

interface OriginalInfo {
    name: string;
    size: number;
    type: string;
    width: number;
    height: number;
    url: string;
}

interface ResultInfo {
    blob: Blob;
    url: string;
    size: number;
    width: number;
    height: number;
    mime: string;
}

const formatBytes = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
};

const extensionOf = (mime: string): string => {
    if (mime === 'image/png') return 'png';
    if (mime === 'image/webp') return 'webp';
    return 'jpg';
};

const ImageCompressorTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, show } = useToast();

    const [original, setOriginal] = useState<OriginalInfo | null>(null);
    const [result, setResult] = useState<ResultInfo | null>(null);
    const [format, setFormat] = useState<OutputFormat>('auto');
    const [quality, setQuality] = useState<number>(0.8);
    const [maxEdge, setMaxEdge] = useState<number>(0);
    const [busy, setBusy] = useState<boolean>(false);
    const [error, setError] = useState<string>('');
    const [dragging, setDragging] = useState<boolean>(false);

    const inputRef = useRef<HTMLInputElement | null>(null);
    const originalUrlRef = useRef<string | null>(null);
    const resultUrlRef = useRef<string | null>(null);

    useEffect(() => () => {
        if (originalUrlRef.current) URL.revokeObjectURL(originalUrlRef.current);
        if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    }, []);

    const handleFile = useCallback((file: File) => {
        if (!file.type.startsWith('image/')) {
            show(tr('请选择图片文件'), 'error');
            return;
        }
        if (originalUrlRef.current) URL.revokeObjectURL(originalUrlRef.current);
        const url = URL.createObjectURL(file);
        originalUrlRef.current = url;
        const image = new Image();
        image.onload = () => {
            setOriginal({
                name: file.name,
                size: file.size,
                type: file.type,
                width: image.naturalWidth,
                height: image.naturalHeight,
                url,
            });
            setError('');
        };
        image.onerror = () => {
            URL.revokeObjectURL(url);
            originalUrlRef.current = null;
            show(tr('图片读取失败，请换一张图片试试。'), 'error');
        };
        image.src = url;
    }, [show, tr]);

    const compress = useCallback(async () => {
        if (!original) return;
        setBusy(true);
        try {
            const image = new Image();
            image.src = original.url;
            await image.decode();
            const scale = maxEdge > 0 ? Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight)) : 1;
            const width = Math.max(1, Math.round(image.naturalWidth * scale));
            const height = Math.max(1, Math.round(image.naturalHeight * scale));
            const mime = format === 'auto'
                ? (original.type === 'image/png' || original.type === 'image/webp' || original.type === 'image/jpeg' ? original.type : 'image/jpeg')
                : format;
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const context = canvas.getContext('2d');
            if (!context) throw new Error('no context');
            // JPEG 不支持透明，先铺白底避免透明区域变黑
            if (mime === 'image/jpeg') {
                context.fillStyle = '#ffffff';
                context.fillRect(0, 0, width, height);
            }
            context.drawImage(image, 0, 0, width, height);
            const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));
            if (!blob) throw new Error('toBlob failed');
            if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
            const url = URL.createObjectURL(blob);
            resultUrlRef.current = url;
            setResult({ blob, url, size: blob.size, width, height, mime });
            setError('');
        } catch {
            setError(tr('图片处理失败，请尝试其他格式或更小的图片。'));
        } finally {
            setBusy(false);
        }
    }, [original, format, quality, maxEdge, tr]);

    useEffect(() => {
        if (!original) {
            setResult(null);
            return;
        }
        const timer = window.setTimeout(() => { void compress(); }, 250);
        return () => clearTimeout(timer);
    }, [original, format, quality, maxEdge]);

    const handleDownload = useCallback(() => {
        if (!result) return;
        const url = URL.createObjectURL(result.blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `compressed.${extensionOf(result.mime)}`;
        link.click();
        URL.revokeObjectURL(url);
        show(tr('已开始下载'));
    }, [result, show, tr]);

    const saving = original && result ? Math.round((1 - result.size / original.size) * 100) : 0;
    const labelClass = 'text-xs font-medium text-gray-500 dark:text-gray-400';

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('图片压缩')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('在浏览器本地压缩 JPG、PNG、WebP 图片，可调质量、尺寸与输出格式。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                {/* 上传区 */}
                <div className="p-4 sm:p-6 border-b border-gray-200 dark:border-gray-700/50">
                    <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={(e) => {
                            e.preventDefault();
                            setDragging(false);
                            const file = e.dataTransfer.files[0];
                            if (file) handleFile(file);
                        }}
                        className={`flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 transition-colors ${
                            dragging ? 'border-primary bg-primary/5' : 'border-gray-200 dark:border-gray-700 hover:border-primary/60 hover:bg-gray-50 dark:hover:bg-gray-800/40'
                        }`}
                    >
                        <span className="material-symbols-outlined text-4xl text-primary">upload_file</span>
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{tr('点击选择图片，或拖拽图片到此处')}</span>
                        <span className="text-xs text-gray-400 dark:text-gray-500">{tr('支持 JPG、PNG、WebP，图片不会上传到服务器')}</span>
                    </button>
                    <input
                        ref={inputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleFile(file);
                            e.target.value = '';
                        }}
                    />
                </div>

                {/* 参数设置 */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 p-4 sm:p-6 border-b border-gray-200 dark:border-gray-700/50">
                    <div className="flex flex-col gap-2">
                        <label className={labelClass}>{tr('输出格式')}</label>
                        <select
                            value={format}
                            onChange={(e) => setFormat(e.target.value as OutputFormat)}
                            className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary px-3 py-2 text-sm"
                        >
                            <option value="auto">{tr('保留原格式')}</option>
                            <option value="image/jpeg">JPEG</option>
                            <option value="image/png">PNG</option>
                            <option value="image/webp">WebP</option>
                        </select>
                    </div>
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                            <label className={labelClass}>{tr('压缩质量')}</label>
                            <span className="text-xs text-gray-600 dark:text-gray-300">{Math.round(quality * 100)}%</span>
                        </div>
                        <input
                            type="range"
                            min={0.1}
                            max={1}
                            step={0.05}
                            value={quality}
                            onChange={(e) => setQuality(Number(e.target.value))}
                            className="w-full accent-primary"
                        />
                        <span className="text-[11px] text-gray-400 dark:text-gray-500">{tr('PNG 为无损格式，质量参数不生效')}</span>
                    </div>
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                            <label className={labelClass}>{tr('最大边长')}</label>
                            <span className="text-xs text-gray-600 dark:text-gray-300">{maxEdge === 0 ? tr('原尺寸') : `${maxEdge}px`}</span>
                        </div>
                        <input
                            type="range"
                            min={0}
                            max={4096}
                            step={160}
                            value={maxEdge}
                            onChange={(e) => setMaxEdge(Number(e.target.value))}
                            className="w-full accent-primary"
                        />
                        <span className="text-[11px] text-gray-400 dark:text-gray-500">{tr('仅缩小、不放大，按比例缩放')}</span>
                    </div>
                </div>

                {/* 对比预览 */}
                <div className="grid grid-cols-1 lg:grid-cols-2">
                    <div className="flex flex-col p-4 sm:p-6 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2 mb-3">
                            <span className="material-symbols-outlined text-xl">image</span>
                            {tr('原图')}
                        </h3>
                        <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 min-h-[300px] p-4">
                            {original ? (
                                <>
                                    <img src={original.url} alt={tr('原图')} className="max-h-[260px] max-w-full object-contain rounded-lg" />
                                    <p className="mt-3 text-xs text-gray-500 dark:text-gray-400 text-center break-all">
                                        {original.name} · {original.width}×{original.height} · {formatBytes(original.size)}
                                    </p>
                                </>
                            ) : (
                                <div className="text-center text-gray-400 dark:text-gray-500">
                                    <span className="material-symbols-outlined text-5xl mb-2 block opacity-50">imagesmode</span>
                                    <p className="text-sm">{tr('选择图片后原图将显示在此处')}</p>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-col p-4 sm:p-6 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex items-center justify-between mb-3 min-h-[24px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">compress</span>
                                {tr('压缩结果')}
                            </h3>
                            {result && !busy && (
                                <span className={`text-xs font-medium ${saving >= 0 ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400'}`}>
                                    {saving >= 0 ? tr('减小 {n}%', { n: saving }) : tr('增大 {n}%', { n: -saving })}
                                </span>
                            )}
                        </div>
                        <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 min-h-[300px] p-4">
                            {error ? (
                                <div className="text-center text-red-500 dark:text-red-400">
                                    <span className="material-symbols-outlined text-5xl mb-2 block">error</span>
                                    <p className="text-sm">{error}</p>
                                </div>
                            ) : result ? (
                                <>
                                    <img src={result.url} alt={tr('压缩结果')} className="max-h-[260px] max-w-full object-contain rounded-lg" />
                                    <p className="mt-3 text-xs text-gray-500 dark:text-gray-400 text-center">
                                        {result.width}×{result.height} · {formatBytes(result.size)} · {extensionOf(result.mime).toUpperCase()}
                                    </p>
                                </>
                            ) : (
                                <div className="text-center text-gray-400 dark:text-gray-500">
                                    <span className="material-symbols-outlined text-5xl mb-2 block opacity-50">compress</span>
                                    <p className="text-sm">{busy ? tr('处理中...') : tr('压缩结果将显示在此处')}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-gray-200 dark:border-gray-700/50 p-4">
                    <button
                        type="button"
                        onClick={handleDownload}
                        disabled={!result || busy}
                        className="flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        <span className="material-symbols-outlined text-base">download</span>
                        <span>{tr('下载压缩图')}</span>
                    </button>
                </div>
            </div>
            <p className="mt-3 text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">shield_lock</span>
                {tr('图片仅在您的浏览器中通过 Canvas 处理，不会上传到任何服务器。')}
            </p>
        </div>
    );
};

export default ImageCompressorTool;
