import React, { useCallback, useEffect, useRef, useState } from 'react';
import { toCanvas, create, type QRCodeErrorCorrectionLevel } from 'qrcode';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

const LEVELS: { value: QRCodeErrorCorrectionLevel; label: string; note: string }[] = [
    { value: 'L', label: 'L', note: '7%' },
    { value: 'M', label: 'M', note: '15%' },
    { value: 'Q', label: 'Q', note: '25%' },
    { value: 'H', label: 'H', note: '30%' },
];

/** 从二维码矩阵中取出所有深色模块坐标，用于生成矢量路径 */
const buildMatrix = (text: string, level: QRCodeErrorCorrectionLevel, margin: number): { total: number; dark: [number, number][] } => {
    const qr = create(text, { errorCorrectionLevel: level });
    const size = qr.modules.size;
    const total = size + margin * 2;
    const dark: [number, number][] = [];
    for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
            if (qr.modules.get(row, col)) dark.push([col + margin, row + margin]);
        }
    }
    return { total, dark };
};

/** SVG：一个背景矩形 + 一条由所有深色方块组成的复合路径，可在设计软件中无损编辑 */
const buildSvg = (text: string, level: QRCodeErrorCorrectionLevel, margin: number, darkColor: string, lightColor: string): string => {
    const { total, dark } = buildMatrix(text, level, margin);
    const path = dark.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join('');
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="${total}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges">
  <rect width="${total}" height="${total}" fill="${lightColor}"/>
  <path fill="${darkColor}" d="${path}"/>
</svg>
`;
};

const hexToRgb = (hex: string): [number, number, number] => {
    const raw = hex.replace('#', '');
    const value = raw.length === 3 ? raw.split('').map((char) => char + char).join('') : raw;
    const num = parseInt(value.slice(0, 6), 16);
    return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
};

/** EPS（PostScript 矢量）：每个深色模块一个填充矩形，可被 Illustrator 直接打开并另存为 AI */
const buildEps = (text: string, level: QRCodeErrorCorrectionLevel, margin: number, darkColor: string, lightColor: string): string => {
    const { total, dark } = buildMatrix(text, level, margin);
    const SCALE = 10; // 每个模块 10pt，1pt = 1/72 英寸
    const points = total * SCALE;
    const light = hexToRgb(lightColor).map((v) => v.toFixed(4)).join(' ');
    const darkColorPs = hexToRgb(darkColor).map((v) => v.toFixed(4)).join(' ');
    const lines = [
        '%!PS-Adobe-3.0 EPSF-3.0',
        `%%BoundingBox: 0 0 ${points} ${points}`,
        `%%HiResBoundingBox: 0 0 ${points} ${points}`,
        '%%Creator: Multi-Tools QR Code Generator',
        '%%EndComments',
        `${SCALE} ${SCALE} scale`,
        `${light} setrgbcolor`,
        `0 0 ${total} ${total} rectfill`,
        `${darkColorPs} setrgbcolor`,
        ...dark.map(([x, y]) => `${x} ${total - y - 1} 1 1 rectfill`),
        'showpage',
        '%%EOF',
    ];
    return lines.join('\n') + '\n';
};

const downloadBlob = (blob: Blob, filename: string): void => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
};

const QrCodeGeneratorTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, show, copy } = useToast();

    const [text, setText] = useState<string>('');
    const [size, setSize] = useState<number>(512);
    const [margin, setMargin] = useState<number>(4);
    const [level, setLevel] = useState<QRCodeErrorCorrectionLevel>('M');
    const [darkColor, setDarkColor] = useState<string>('#111827');
    const [lightColor, setLightColor] = useState<string>('#ffffff');
    const [error, setError] = useState<string>('');

    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        if (!text) {
            setError('');
            const context = canvas.getContext('2d');
            context?.clearRect(0, 0, canvas.width, canvas.height);
            return;
        }
        let cancelled = false;
        toCanvas(canvas, text, {
            width: size,
            margin,
            errorCorrectionLevel: level,
            color: { dark: darkColor, light: lightColor },
        })
            .then(() => {
                if (cancelled) return;
                // qrcode 会写入固定像素的内联 width/height，覆盖 Tailwind 的铺满样式并导致画布被裁切
                canvas.style.width = '100%';
                canvas.style.height = '100%';
                setError('');
            })
            .catch(() => {
                if (!cancelled) setError(tr('内容过长，无法生成二维码，请缩短文本。'));
            });
        return () => {
            cancelled = true;
        };
    }, [text, size, margin, level, darkColor, lightColor, tr]);

    const getBlob = useCallback((): Promise<Blob | null> => {
        const canvas = canvasRef.current;
        if (!canvas || !text || error) return Promise.resolve(null);
        return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
    }, [text, error]);

    const handleDownload = useCallback(async () => {
        const blob = await getBlob();
        if (!blob) return;
        downloadBlob(blob, 'qrcode.png');
        show(tr('已开始下载'));
    }, [getBlob, show, tr]);

    const handleDownloadVector = useCallback((kind: 'svg' | 'eps') => {
        if (!text) return;
        try {
            const content = kind === 'svg'
                ? buildSvg(text, level, margin, darkColor, lightColor)
                : buildEps(text, level, margin, darkColor, lightColor);
            const mime = kind === 'svg' ? 'image/svg+xml;charset=utf-8' : 'application/postscript;charset=utf-8';
            downloadBlob(new Blob([content], { type: mime }), `qrcode.${kind}`);
            show(tr('已开始下载'));
        } catch {
            show(tr('内容过长，无法生成二维码，请缩短文本。'), 'error');
        }
    }, [text, level, margin, darkColor, lightColor, show, tr]);

    const handleCopyImage = useCallback(async () => {
        const blob = await getBlob();
        if (!blob) return;
        try {
            if (typeof ClipboardItem === 'undefined' || !navigator.clipboard.write) {
                throw new Error('unsupported');
            }
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            show(tr('已复制图片到剪贴板!'));
        } catch {
            show(tr('当前浏览器不支持复制图片，请直接下载。'), 'error');
        }
    }, [getBlob, show, tr]);

    const labelClass = 'text-xs font-medium text-gray-500 dark:text-gray-400';

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('二维码生成器')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('输入文本或链接，即时生成可自定义颜色与尺寸的二维码并下载。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="grid grid-cols-1 lg:grid-cols-2">
                    {/* 左侧：输入与参数 */}
                    <div className="flex flex-col gap-5 p-4 sm:p-6 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <div className="flex flex-col gap-2">
                            <label className={labelClass}>{tr('二维码内容')}</label>
                            <textarea
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                                className="w-full resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[120px] placeholder:text-gray-400 dark:placeholder:text-gray-500 p-4 text-sm leading-relaxed"
                                placeholder={tr('输入网址、文本或联系方式...')}
                            ></textarea>
                            <span className="text-xs text-gray-400 dark:text-gray-500 text-right">{tr('{n} 字符', { n: text.length })}</span>
                        </div>

                        <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between">
                                <label className={labelClass}>{tr('尺寸')}</label>
                                <span className="text-xs text-gray-600 dark:text-gray-300">{size}px</span>
                            </div>
                            <input
                                type="range"
                                min={256}
                                max={1024}
                                step={64}
                                value={size}
                                onChange={(e) => setSize(Number(e.target.value))}
                                className="w-full accent-primary"
                            />
                        </div>

                        <div className="flex flex-col gap-2">
                            <div className="flex items-center justify-between">
                                <label className={labelClass}>{tr('边距')}</label>
                                <span className="text-xs text-gray-600 dark:text-gray-300">{tr('{n} 格', { n: margin })}</span>
                            </div>
                            <input
                                type="range"
                                min={0}
                                max={8}
                                step={1}
                                value={margin}
                                onChange={(e) => setMargin(Number(e.target.value))}
                                className="w-full accent-primary"
                            />
                        </div>

                        <div className="flex flex-col gap-2">
                            <label className={labelClass}>{tr('纠错级别')}</label>
                            <div className="grid grid-cols-4 gap-2">
                                {LEVELS.map((item) => (
                                    <button
                                        key={item.value}
                                        type="button"
                                        onClick={() => setLevel(item.value)}
                                        className={`flex flex-col items-center rounded-lg border px-2 py-2 text-xs transition-colors ${
                                            level === item.value
                                                ? 'border-primary bg-primary/10 text-primary'
                                                : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                                        }`}
                                    >
                                        <span className="text-sm font-semibold">{item.label}</span>
                                        <span className="text-[10px] opacity-70">{tr('容错 {percent}', { percent: item.note })}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <label className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm text-gray-600 dark:text-gray-300">
                                <span>{tr('前景色')}</span>
                                <input
                                    type="color"
                                    value={darkColor}
                                    onChange={(e) => setDarkColor(e.target.value)}
                                    className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0"
                                />
                            </label>
                            <label className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm text-gray-600 dark:text-gray-300">
                                <span>{tr('背景色')}</span>
                                <input
                                    type="color"
                                    value={lightColor}
                                    onChange={(e) => setLightColor(e.target.value)}
                                    className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent p-0"
                                />
                            </label>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={handleDownload}
                                disabled={!text || !!error}
                                className="flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <span className="material-symbols-outlined text-base">download</span>
                                <span>{tr('下载 PNG')}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleDownloadVector('svg')}
                                disabled={!text || !!error}
                                className="flex items-center gap-1.5 px-4 py-2 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <span className="material-symbols-outlined text-base">download</span>
                                <span>{tr('下载 SVG')}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleDownloadVector('eps')}
                                disabled={!text || !!error}
                                className="flex items-center gap-1.5 px-4 py-2 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <span className="material-symbols-outlined text-base">download</span>
                                <span>{tr('下载 EPS')}</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleCopyImage}
                                disabled={!text || !!error}
                                className="flex items-center gap-1.5 px-4 py-2 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <span className="material-symbols-outlined text-base">content_copy</span>
                                <span>{tr('复制图片')}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => copy(text, tr('已复制到剪贴板!'), tr('复制失败'))}
                                disabled={!text}
                                className="flex items-center gap-1.5 px-4 py-2 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <span className="material-symbols-outlined text-base">content_copy</span>
                                <span>{tr('复制文本')}</span>
                            </button>
                        </div>
                        <p className="text-xs text-gray-400 dark:text-gray-500 flex items-start gap-1">
                            <span className="material-symbols-outlined text-sm">vector_shapes</span>
                            <span>{tr('SVG / EPS 为矢量格式，可无损放大并导入 Illustrator 编辑，EPS 可直接另存为 AI。')}</span>
                        </p>
                    </div>

                    {/* 右侧：预览 */}
                    <div className="flex flex-col p-4 sm:p-6 bg-gray-50/50 dark:bg-gray-800/30">
                        <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2 mb-3">
                            <span className="material-symbols-outlined text-xl">qr_code</span>
                            {tr('预览')}
                        </h3>
                        <div className="flex flex-1 items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 min-h-[440px] p-6">
                            {text && !error ? (
                                <div
                                    className="aspect-square w-full max-w-[360px] overflow-hidden rounded-lg shadow-sm"
                                    style={{ backgroundColor: lightColor }}
                                >
                                    <canvas
                                        ref={canvasRef}
                                        className="block h-full w-full"
                                    />
                                </div>
                            ) : (
                                <div className="text-center text-gray-400 dark:text-gray-500">
                                    <span className="material-symbols-outlined text-6xl mb-2 block opacity-40">qr_code_2</span>
                                    <p className="text-sm">{error || tr('输入内容后二维码将显示在此处')}</p>
                                </div>
                            )}
                        </div>
                        {!text && <canvas ref={canvasRef} className="hidden" />}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default QrCodeGeneratorTool;
