import React, { useCallback, useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type Hsl = [number, number, number];
type Offset = { dh: number; ds: number; dl: number };
type SchemeId = 'complementary' | 'analogous' | 'triadic' | 'split' | 'tetradic' | 'monochromatic';

const SCHEMES: { value: SchemeId; label: string; offsets: Offset[] }[] = [
    { value: 'complementary', label: '互补色', offsets: [{ dh: 0, ds: 0, dl: 0 }, { dh: 0, ds: 0, dl: 14 }, { dh: 0, ds: 0, dl: -14 }, { dh: 180, ds: 0, dl: 0 }, { dh: 180, ds: 0, dl: -14 }] },
    { value: 'analogous', label: '类似色', offsets: [{ dh: -30, ds: 0, dl: 0 }, { dh: -15, ds: 0, dl: 0 }, { dh: 0, ds: 0, dl: 0 }, { dh: 15, ds: 0, dl: 0 }, { dh: 30, ds: 0, dl: 0 }] },
    { value: 'triadic', label: '三角色', offsets: [{ dh: 0, ds: 0, dl: 0 }, { dh: 120, ds: 0, dl: 0 }, { dh: 240, ds: 0, dl: 0 }, { dh: 120, ds: 0, dl: 14 }, { dh: 240, ds: 0, dl: -14 }] },
    { value: 'split', label: '分裂互补', offsets: [{ dh: 0, ds: 0, dl: 0 }, { dh: 150, ds: 0, dl: 0 }, { dh: 210, ds: 0, dl: 0 }, { dh: 150, ds: 0, dl: 12 }, { dh: 210, ds: 0, dl: -12 }] },
    { value: 'tetradic', label: '四角色', offsets: [{ dh: 0, ds: 0, dl: 0 }, { dh: 60, ds: 0, dl: 0 }, { dh: 180, ds: 0, dl: 0 }, { dh: 240, ds: 0, dl: 0 }, { dh: 0, ds: 0, dl: 16 }] },
    { value: 'monochromatic', label: '单色系', offsets: [{ dh: 0, ds: 0, dl: 26 }, { dh: 0, ds: 0, dl: 13 }, { dh: 0, ds: 0, dl: 0 }, { dh: 0, ds: 0, dl: -13 }, { dh: 0, ds: 0, dl: -26 }] },
];

const DEFAULT_HEX = '#3B82F6';

const hexToHsl = (hex: string): Hsl | null => {
    const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
    if (!match) return null;
    const r = parseInt(match[1].slice(0, 2), 16) / 255;
    const g = parseInt(match[1].slice(2, 4), 16) / 255;
    const b = parseInt(match[1].slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h /= 6;
    }
    return [h * 360, s * 100, l * 100];
};

const hslToHex = (h: number, s: number, l: number): string => {
    const hue = ((h % 360) + 360) % 360;
    const sat = Math.max(0, Math.min(100, s)) / 100;
    const light = Math.max(0, Math.min(100, l)) / 100;
    const c = (1 - Math.abs(2 * light - 1)) * sat;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = light - c / 2;
    let r = 0;
    let g = 0;
    let b = 0;
    if (hue < 60) { r = c; g = x; }
    else if (hue < 120) { r = x; g = c; }
    else if (hue < 180) { g = c; b = x; }
    else if (hue < 240) { g = x; b = c; }
    else if (hue < 300) { r = x; b = c; }
    else { r = c; b = x; }
    const to = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
    return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
};

/** 相对亮度，用于决定色块上的文字用黑还是白 */
const textOn = (hex: string): string => {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const channel = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const lum = 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
    return lum > 0.35 ? '#1F2937' : '#FFFFFF';
};

const ColorPaletteTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();
    const [hexInput, setHexInput] = useState<string>(DEFAULT_HEX);
    const [scheme, setScheme] = useState<SchemeId>('analogous');

    const valid = /^#?[0-9a-fA-F]{6}$/.test(hexInput.trim());
    const base = useMemo<Hsl>(() => (hexToHsl(hexInput) ?? hexToHsl(DEFAULT_HEX)) as Hsl, [hexInput]);
    const active = SCHEMES.find((item) => item.value === scheme) ?? SCHEMES[1];

    const colors = useMemo(() => active.offsets.map(({ dh, ds, dl }) => {
        const s = Math.max(8, Math.min(100, base[1] + ds));
        const l = Math.max(10, Math.min(92, base[2] + dl));
        return hslToHex(base[0] + dh, s, l);
    }), [active, base]);

    const cssVariables = useMemo(() => [
        ':root {',
        ...colors.map((color, index) => `  --palette-${index + 1}: ${color};`),
        '}',
    ].join('\n'), [colors]);

    const handleRandom = useCallback(() => {
        setHexInput(hslToHex(Math.random() * 360, 55 + Math.random() * 35, 38 + Math.random() * 26));
    }, []);

    const baseButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap';
    const ghostButtonClass = `${baseButtonClass} border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800`;

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('配色方案生成器')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('由一个主色生成协调配色，复制色值或导出 CSS 变量。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{tr('主色')}</span>
                        <input
                            type="color"
                            value={valid ? (hexInput.trim().startsWith('#') ? hexInput.trim() : `#${hexInput.trim()}`) : DEFAULT_HEX}
                            onChange={(e) => setHexInput(e.target.value.toUpperCase())}
                            className="w-10 h-9 rounded-lg border border-gray-200 dark:border-gray-700 bg-transparent cursor-pointer p-0.5"
                            aria-label={tr('主色')}
                        />
                        <input
                            value={hexInput}
                            onChange={(e) => setHexInput(e.target.value)}
                            className={`w-28 rounded-lg border bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 px-3 py-2 text-sm font-mono ${valid ? 'border-gray-200 dark:border-gray-700' : 'border-red-400 dark:border-red-600'}`}
                            spellCheck={false}
                        />
                        {!valid && <span className="text-xs text-red-500">{tr('请输入 6 位十六进制色值')}</span>}
                    </div>
                    <button type="button" onClick={handleRandom} className={ghostButtonClass}>
                        <span className="material-symbols-outlined text-base">shuffle</span>
                        {tr('随机主色')}
                    </button>
                </div>

                <div className="p-4 border-b border-gray-200 dark:border-gray-700/50">
                    <div className="flex flex-wrap gap-2">
                        {SCHEMES.map((item) => (
                            <button
                                key={item.value}
                                type="button"
                                onClick={() => setScheme(item.value)}
                                className={`${baseButtonClass} border ${scheme === item.value ? 'border-primary bg-primary/10 text-primary' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
                            >
                                {tr(item.label)}
                            </button>
                        ))}
                    </div>
                    <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">{tr('基于 HSL 色环计算：互补取 180 度，类似取正负 15/30 度，三角色取 120/240 度，四角色取 60/180/240 度。')}</p>
                </div>

                <div className="p-4">
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                        {colors.map((color, index) => (
                            <button
                                key={`${color}-${index}`}
                                type="button"
                                onClick={() => { void copy(color, tr('已复制到剪贴板!'), tr('复制失败')); }}
                                className="group rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-left hover:border-primary/60 transition-colors"
                            >
                                <div className="h-24 flex items-center justify-center" style={{ backgroundColor: color, color: textOn(color) }}>
                                    <span className="material-symbols-outlined text-2xl opacity-0 group-hover:opacity-80 transition-opacity">content_copy</span>
                                </div>
                                <div className="flex items-center justify-between px-2 py-2 bg-white dark:bg-gray-900">
                                    <code className="font-mono text-xs text-gray-700 dark:text-gray-300">{color}</code>
                                    <span className="text-[10px] text-gray-400">{index === 0 ? tr('主色') : `#${index + 1}`}</span>
                                </div>
                            </button>
                        ))}
                    </div>
                    <div className="flex flex-wrap gap-2 mt-3">
                        <button type="button" onClick={() => { void copy(colors.join(', '), tr('已复制到剪贴板!'), tr('复制失败')); }} className={ghostButtonClass}>
                            <span className="material-symbols-outlined text-base">content_copy</span>
                            {tr('复制全部色值')}
                        </button>
                        <button type="button" onClick={() => { void copy(cssVariables, tr('已复制到剪贴板!'), tr('复制失败')); }} className={ghostButtonClass}>
                            <span className="material-symbols-outlined text-base">code</span>
                            {tr('导出 CSS 变量')}
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 border-t border-gray-200 dark:border-gray-700/50">
                    <div className="p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <h3 className="text-gray-900 dark:text-white text-sm font-semibold flex items-center gap-2 mb-3">
                            <span className="material-symbols-outlined text-lg">visibility</span>
                            {tr('效果预览')}
                        </h3>
                        <div className="rounded-lg p-5" style={{ backgroundColor: colors[4], color: textOn(colors[4]) }}>
                            <p className="text-lg font-bold mb-1">{tr('配色示例卡片')}</p>
                            <p className="text-xs opacity-80 mb-4">{tr('观察主色与辅助色在真实界面中的搭配效果。')}</p>
                            <div className="flex flex-wrap gap-2">
                                <span className="px-3 py-1.5 rounded-md text-xs font-medium" style={{ backgroundColor: colors[0], color: textOn(colors[0]) }}>{tr('主要按钮')}</span>
                                <span className="px-3 py-1.5 rounded-md text-xs font-medium border" style={{ borderColor: colors[1], color: colors[1] }}>{tr('次要按钮')}</span>
                            </div>
                        </div>
                    </div>
                    <div className="p-4 bg-gray-50/50 dark:bg-gray-800/30">
                        <h3 className="text-gray-900 dark:text-white text-sm font-semibold flex items-center gap-2 mb-3">
                            <span className="material-symbols-outlined text-lg">code</span>
                            {tr('CSS 变量')}
                        </h3>
                        <pre className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3 font-mono text-xs text-gray-700 dark:text-gray-300 overflow-x-auto whitespace-pre">{cssVariables}</pre>
                        <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">{tr('色块与代码均可点击复制，直接粘贴到项目样式表中使用。')}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ColorPaletteTool;
