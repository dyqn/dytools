import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

interface Swatch {
    hex: string;
    ratio: number;
}

const toHex = (r: number, g: number, b: number): string =>
    `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

const distance = (a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }): number =>
    Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2);

/** 把颜色量化到 5bit/通道的桶，按频次取主色，并跳过过于接近的颜色 */
const extractColors = (imageData: ImageData, count: number): Swatch[] => {
    const data = imageData.data;
    const buckets = new Map<number, { r: number; g: number; b: number; n: number }>();
    let total = 0;
    for (let i = 0; i < data.length; i += 16) {
        if (data[i + 3] < 128) continue;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
        const entry = buckets.get(key) ?? { r: 0, g: 0, b: 0, n: 0 };
        entry.r += r;
        entry.g += g;
        entry.b += b;
        entry.n += 1;
        buckets.set(key, entry);
        total += 1;
    }
    if (total === 0) return [];
    const sorted = Array.from(buckets.values())
        .sort((a, b) => b.n - a.n)
        .map((e) => ({ r: e.r / e.n, g: e.g / e.n, b: e.b / e.n, n: e.n }));
    const selected: typeof sorted = [];
    for (const entry of sorted) {
        if (selected.every((s) => distance(s, entry) > 45)) selected.push(entry);
        if (selected.length >= count) break;
    }
    if (selected.length < count) {
        for (const entry of sorted) {
            if (selected.includes(entry)) continue;
            selected.push(entry);
            if (selected.length >= count) break;
        }
    }
    return selected.map((e) => ({ hex: toHex(e.r, e.g, e.b), ratio: e.n / total }));
};

const ImageColorPickerTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const imageDataRef = useRef<ImageData | null>(null);
    const [colorCount, setColorCount] = useState<number>(6);
    const [palette, setPalette] = useState<Swatch[]>([]);
    const [info, setInfo] = useState<{ name: string; width: number; height: number } | null>(null);
    const [picked, setPicked] = useState<string>('');
    const [error, setError] = useState<string>('');

    useEffect(() => {
        if (imageDataRef.current) setPalette(extractColors(imageDataRef.current, colorCount));
    }, [colorCount]);

    const handleFile = useCallback((file: File) => {
        if (!file.type.startsWith('image/')) { setError(tr('请选择图片文件。')); return; }
        setError('');
        setPicked('');
        const url = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
            const canvas = canvasRef.current;
            if (!canvas) { URL.revokeObjectURL(url); return; }
            const maxSide = 480;
            const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
            const width = Math.max(1, Math.round(image.width * scale));
            const height = Math.max(1, Math.round(image.height * scale));
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (!ctx) { setError(tr('图片读取失败。')); URL.revokeObjectURL(url); return; }
            ctx.drawImage(image, 0, 0, width, height);
            const data = ctx.getImageData(0, 0, width, height);
            imageDataRef.current = data;
            setPalette(extractColors(data, colorCount));
            setInfo({ name: file.name, width: image.width, height: image.height });
            URL.revokeObjectURL(url);
        };
        image.onerror = () => { setError(tr('图片加载失败。')); URL.revokeObjectURL(url); };
        image.src = url;
    }, [colorCount, tr]);

    const handleCanvasClick = useCallback((event: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const x = Math.floor(((event.clientX - rect.left) / rect.width) * canvas.width);
        const y = Math.floor(((event.clientY - rect.top) / rect.height) * canvas.height);
        if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        const pixel = ctx.getImageData(x, y, 1, 1).data;
        setPicked(toHex(pixel[0], pixel[1], pixel[2]));
    }, []);

    const cssVariables = useMemo(() => [
        ':root {',
        ...palette.map((item, index) => `  --palette-${index + 1}: ${item.hex};`),
        '}',
    ].join('\n'), [palette]);

    const ghostButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors';

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('图片取色器')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('从图片中提取主色调色板，或点击画面取任意位置的颜色。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
                    <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors">
                        <span className="material-symbols-outlined text-base">upload_file</span>
                        {tr('选择图片')}
                        <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => { const file = e.target.files?.[0]; if (file) handleFile(file); }}
                        />
                    </label>
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-500 dark:text-gray-400">{tr('提取颜色数量')}</span>
                        <select
                            value={colorCount}
                            onChange={(e) => setColorCount(Number(e.target.value))}
                            className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 px-2 py-1.5 text-xs"
                        >
                            {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2">
                    <div className="flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2 mb-3 min-h-[36px]">
                            <span className="material-symbols-outlined text-xl">image</span>
                            {tr('图片预览')}
                        </h3>
                        <div
                            className="flex-1 flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-900/50 min-h-[340px] p-4"
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => { e.preventDefault(); const file = e.dataTransfer.files?.[0]; if (file) handleFile(file); }}
                        >
                            {!info && (
                                <>
                                    <span className="material-symbols-outlined text-5xl text-gray-400 dark:text-gray-500">add_photo_alternate</span>
                                    <p className="text-sm text-gray-600 dark:text-gray-300 text-center">{tr('点击选择图片，或拖拽图片到此处')}</p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500">{tr('图片仅在本地通过 Canvas 处理，不会上传')}</p>
                                </>
                            )}
                            <canvas
                                ref={canvasRef}
                                onClick={handleCanvasClick}
                                className={info ? 'rounded-lg shadow-sm cursor-crosshair' : 'hidden'}
                                style={{ maxWidth: '100%', height: 'auto' }}
                            />
                            {info && (
                                <>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 text-center break-all">{info.name} · {info.width} × {info.height}</p>
                                    <p className="text-xs text-gray-400 dark:text-gray-500">{tr('点击图片任意位置可吸取该点颜色')}</p>
                                </>
                            )}
                        </div>
                        {error && (
                            <div className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 p-3 mt-3">
                                <span className="material-symbols-outlined text-lg text-red-500">error</span>
                                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                            </div>
                        )}
                        {picked && (
                            <button
                                type="button"
                                onClick={() => { void copy(picked, tr('已复制到剪贴板!'), tr('复制失败')); }}
                                className="flex items-center gap-2 mt-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-2 hover:border-primary/60 transition-colors"
                            >
                                <span className="w-8 h-8 rounded-md border border-gray-200 dark:border-gray-700" style={{ backgroundColor: picked }}></span>
                                <span className="font-mono text-sm text-primary">{picked}</span>
                                <span className="material-symbols-outlined text-base text-gray-400 ml-auto">content_copy</span>
                            </button>
                        )}
                    </div>

                    <div className="flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">palette</span>
                                {tr('主色调色板')}
                            </h3>
                            <span className="text-xs text-gray-400 dark:text-gray-500">{tr('按出现频率排序')}</span>
                        </div>
                        {palette.length === 0 ? (
                            <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 min-h-[340px] p-6 text-center">
                                <span className="material-symbols-outlined text-5xl text-gray-300 dark:text-gray-600">palette</span>
                                <p className="text-sm text-gray-400 dark:text-gray-500">{tr('上传图片后显示提取结果。')}</p>
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                    {palette.map((item) => (
                                        <button
                                            key={item.hex}
                                            type="button"
                                            onClick={() => { void copy(item.hex, tr('已复制到剪贴板!'), tr('复制失败')); }}
                                            className="group rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-left hover:border-primary/60 transition-colors"
                                        >
                                            <div className="h-16" style={{ backgroundColor: item.hex }}></div>
                                            <div className="flex items-center justify-between px-2 py-1.5 bg-white dark:bg-gray-900">
                                                <code className="font-mono text-xs text-gray-700 dark:text-gray-300">{item.hex}</code>
                                                <span className="text-[10px] text-gray-400">{(item.ratio * 100).toFixed(1)}%</span>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                                <div className="flex flex-wrap gap-2 mt-3">
                                    <button type="button" onClick={() => { void copy(palette.map((p) => p.hex).join(', '), tr('已复制到剪贴板!'), tr('复制失败')); }} className={ghostButtonClass}>
                                        <span className="material-symbols-outlined text-base">content_copy</span>
                                        {tr('复制全部色值')}
                                    </button>
                                    <button type="button" onClick={() => { void copy(cssVariables, tr('已复制到剪贴板!'), tr('复制失败')); }} className={ghostButtonClass}>
                                        <span className="material-symbols-outlined text-base">code</span>
                                        {tr('导出 CSS 变量')}
                                    </button>
                                </div>
                            </>
                        )}
                        <p className="mt-3 text-xs text-gray-400 dark:text-gray-500">{tr('采用颜色量化与频次统计提取主色，并自动跳过视觉上过于接近的颜色；占比为该色在采样像素中的比例。')}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ImageColorPickerTool;
