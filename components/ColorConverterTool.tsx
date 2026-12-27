import React, { useCallback, useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

interface Rgb {
    r: number;
    g: number;
    b: number;
}

interface Hsl {
    h: number;
    s: number;
    l: number;
}

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

const rgbToHex = ({ r, g, b }: Rgb): string =>
    '#' + [r, g, b].map((channel) => clamp(Math.round(channel), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase();

const rgbToHsl = ({ r, g, b }: Rgb): Hsl => {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    const delta = max - min;
    if (delta === 0) return { h: 0, s: 0, l: l * 100 };
    const s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    let h: number;
    if (max === rn) h = (gn - bn) / delta + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / delta + 2;
    else h = (rn - gn) / delta + 4;
    return { h: h * 60, s: s * 100, l: l * 100 };
};

const hslToRgb = ({ h, s, l }: Hsl): Rgb => {
    const hn = (((h % 360) + 360) % 360) / 360;
    const sn = clamp(s, 0, 100) / 100;
    const ln = clamp(l, 0, 100) / 100;
    if (sn === 0) {
        const v = ln * 255;
        return { r: v, g: v, b: v };
    }
    const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
    const p = 2 * ln - q;
    const hue = (t: number): number => {
        let x = t;
        if (x < 0) x += 1;
        if (x > 1) x -= 1;
        if (x < 1 / 6) return p + (q - p) * 6 * x;
        if (x < 1 / 2) return q;
        if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
        return p;
    };
    return { r: hue(hn + 1 / 3) * 255, g: hue(hn) * 255, b: hue(hn - 1 / 3) * 255 };
};

/** 支持 #RGB、#RRGGBB、rgb()、hsl()，带可选透明度 */
const parseColor = (input: string): (Rgb & { a: number }) | null => {
    const value = input.trim().toLowerCase();
    if (!value) return null;

    const hex = value.match(/^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/);
    if (hex) {
        let hexPart = hex[1];
        if (hexPart.length <= 4) {
            hexPart = hexPart.split('').map((char) => char + char).join('');
        }
        const num = parseInt(hexPart.slice(0, 6), 16);
        const a = hexPart.length === 8 ? parseInt(hexPart.slice(6, 8), 16) / 255 : 1;
        return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255, a };
    }

    const rgb = value.match(/^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*(?:[,/]\s*([\d.]+%?))?\s*\)$/);
    if (rgb) {
        return {
            r: Number(rgb[1]),
            g: Number(rgb[2]),
            b: Number(rgb[3]),
            a: rgb[4] ? (rgb[4].endsWith('%') ? parseFloat(rgb[4]) / 100 : Number(rgb[4])) : 1,
        };
    }

    const hsl = value.match(/^hsla?\(\s*([\d.]+)(?:deg)?\s*[,\s]\s*([\d.]+)%\s*[,\s]\s*([\d.]+)%\s*(?:[,/]\s*([\d.]+%?))?\s*\)$/);
    if (hsl) {
        const rgbFromHsl = hslToRgb({ h: Number(hsl[1]), s: Number(hsl[2]), l: Number(hsl[3]) });
        return {
            ...rgbFromHsl,
            a: hsl[4] ? (hsl[4].endsWith('%') ? parseFloat(hsl[4]) / 100 : Number(hsl[4])) : 1,
        };
    }

    return null;
};

const formatRgb = ({ r, g, b }: Rgb, a: number): string => {
    const rounded = { r: Math.round(r), g: Math.round(g), b: Math.round(b) };
    return a < 1
        ? `rgba(${rounded.r}, ${rounded.g}, ${rounded.b}, ${Math.round(a * 100) / 100})`
        : `rgb(${rounded.r}, ${rounded.g}, ${rounded.b})`;
};

const formatHsl = (hsl: Hsl, a: number): string => {
    const rounded = { h: Math.round(hsl.h), s: Math.round(hsl.s), l: Math.round(hsl.l) };
    return a < 1
        ? `hsla(${rounded.h}, ${rounded.s}%, ${rounded.l}%, ${Math.round(a * 100) / 100})`
        : `hsl(${rounded.h}, ${rounded.s}%, ${rounded.l}%)`;
};

const relativeLuminance = ({ r, g, b }: Rgb): number => {
    const channel = (value: number): number => {
        const c = value / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};

const contrastRatio = (rgb: Rgb, other: number): string => {
    const lum = relativeLuminance(rgb);
    const ratio = (Math.max(lum, other) + 0.05) / (Math.min(lum, other) + 0.05);
    return ratio.toFixed(2);
};

const ColorConverterTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();

    const [input, setInput] = useState<string>('#607AFB');

    const parsed = useMemo(() => parseColor(input), [input]);
    const color = parsed ? { r: parsed.r, g: parsed.g, b: parsed.b } : null;
    const alpha = parsed?.a ?? 1;
    const hex = color ? rgbToHex(color) : '';
    const hsl = color ? rgbToHsl(color) : null;

    const formats = useMemo(() => {
        if (!color || !hsl) return [];
        return [
            { key: 'hex', label: 'HEX', value: hex.toUpperCase() },
            { key: 'rgb', label: 'RGB', value: formatRgb(color, alpha) },
            { key: 'hsl', label: 'HSL', value: formatHsl(hsl, alpha) },
            { key: 'css', label: 'CSS', value: `background-color: ${hex.toLowerCase()};` },
        ];
    }, [color, hsl, hex, alpha]);

    const shades = useMemo(() => {
        if (!hsl) return [];
        return [10, 20, 30, 40, 50, 60, 70, 80, 90].map((l) => ({ lightness: l, hex: rgbToHex(hslToRgb({ ...hsl, l })) }));
    }, [hsl]);

    const contrastWithWhite = color ? contrastRatio(color, 1) : '';
    const contrastWithBlack = color ? contrastRatio(color, 0) : '';
    const suggestedText = color && Number(contrastWithWhite) >= Number(contrastWithBlack) ? '#FFFFFF' : '#000000';

    const handleInput = useCallback((value: string) => {
        setInput(value);
    }, []);

    const handlePicker = useCallback((value: string) => {
        setInput(value.toUpperCase());
    }, []);

    const labelClass = 'text-xs font-medium text-gray-500 dark:text-gray-400';

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('颜色格式转换')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('在 HEX、RGB、HSL 之间互转，查看配色梯度与对比度建议。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="grid grid-cols-1 lg:grid-cols-2">
                    {/* 左侧：输入与预览 */}
                    <div className="flex flex-col gap-5 p-4 sm:p-6 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <div className="flex flex-col gap-2">
                            <label className={labelClass}>{tr('输入颜色')}</label>
                            <div className="flex items-center gap-2">
                                <label
                                    className="relative h-10 w-12 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700"
                                    style={{ backgroundColor: hex || 'transparent' }}
                                    title={tr('打开拾色器')}
                                >
                                    <input
                                        type="color"
                                        value={hex || '#000000'}
                                        onChange={(e) => handlePicker(e.target.value)}
                                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                                    />
                                </label>
                                <input
                                    type="text"
                                    value={input}
                                    onChange={(e) => handleInput(e.target.value)}
                                    className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary px-4 py-2 text-sm font-mono"
                                    placeholder="#607AFB / rgb(96, 122, 251) / hsl(229, 95%, 68%)"
                                    spellCheck={false}
                                />
                            </div>
                            {input.trim() && !parsed && (
                                <p className="text-xs text-red-500 dark:text-red-400 flex items-center gap-1">
                                    <span className="material-symbols-outlined text-sm">error</span>
                                    {tr('无法识别该颜色，请输入 HEX、RGB 或 HSL 格式。')}
                                </p>
                            )}
                        </div>

                        {/* 预览 */}
                        <div className="flex flex-col gap-2">
                            <label className={labelClass}>{tr('预览')}</label>
                            <div
                                className="relative h-40 w-full rounded-lg border border-gray-200 dark:border-gray-700 transition-colors"
                                style={{ backgroundColor: hex || 'transparent' }}
                            >
                                <div
                                    className="absolute inset-x-0 bottom-0 rounded-b-lg px-4 py-2 text-sm font-medium"
                                    style={{ backgroundColor: suggestedText, color: hex || '#000000' }}
                                >
                                    {tr('推荐文字色：{color}', { color: suggestedText })}
                                </div>
                            </div>
                        </div>

                        {/* 对比度 */}
                        {color && (
                            <div className="grid grid-cols-2 gap-3">
                                <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
                                    <p className="text-xs text-gray-500 dark:text-gray-400">{tr('与白色的对比度')}</p>
                                    <p className="text-lg font-semibold text-gray-900 dark:text-white">{contrastWithWhite}:1</p>
                                </div>
                                <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
                                    <p className="text-xs text-gray-500 dark:text-gray-400">{tr('与黑色的对比度')}</p>
                                    <p className="text-lg font-semibold text-gray-900 dark:text-white">{contrastWithBlack}:1</p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 右侧：格式与梯度 */}
                    <div className="flex flex-col gap-5 p-4 sm:p-6 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex flex-col gap-2">
                            <label className={labelClass}>{tr('颜色值')}</label>
                            {color ? (
                                <div className="flex flex-col gap-2">
                                    {formats.map((item) => (
                                        <div
                                            key={item.key}
                                            className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2"
                                        >
                                            <div className="min-w-0">
                                                <span className="mr-2 text-[10px] font-semibold tracking-wider text-gray-400">{item.label}</span>
                                                <span className="font-mono text-sm text-gray-900 dark:text-gray-100 break-all">{item.value}</span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => copy(item.value, tr('已复制到剪贴板!'), tr('复制失败'))}
                                                className="flex shrink-0 items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-lg text-xs font-medium hover:bg-primary/20 transition-colors"
                                            >
                                                <span className="material-symbols-outlined text-base">content_copy</span>
                                                <span>{tr('复制')}</span>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex h-40 items-center justify-center text-sm text-gray-400 dark:text-gray-500">
                                    {tr('输入颜色后各格式将显示在此处')}
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col gap-2">
                            <label className={labelClass}>{tr('明暗梯度')}</label>
                            {color ? (
                                <div className="grid grid-cols-9 overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700">
                                    {shades.map((shade) => (
                                        <button
                                            key={shade.lightness}
                                            type="button"
                                            title={`${shade.hex} · L ${shade.lightness}%`}
                                            onClick={() => copy(shade.hex, tr('已复制到剪贴板!'), tr('复制失败'))}
                                            className="group relative h-16 transition-transform hover:scale-105 hover:z-10"
                                            style={{ backgroundColor: shade.hex }}
                                        >
                                            <span className="pointer-events-none absolute inset-x-0 bottom-0 hidden bg-black/60 text-[9px] text-white group-hover:block">
                                                {shade.hex}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div className="h-16 rounded-lg border border-dashed border-gray-200 dark:border-gray-700" />
                            )}
                            <p className="text-xs text-gray-400 dark:text-gray-500">{tr('点击任意色块即可复制对应的 HEX 值')}</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ColorConverterTool;
