import React, { useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

interface ColorStop {
    id: string;
    color: string;
    position: number;
}

interface Preset {
    name: string;
    type: 'linear' | 'radial';
    angle: number;
    colors: string[];
}

const PRESETS: Preset[] = [
    { name: '日落', type: 'linear', angle: 135, colors: ['#ff6b6b', '#feca57'] },
    { name: '海洋', type: 'linear', angle: 120, colors: ['#2af598', '#009efd'] },
    { name: '暮光', type: 'linear', angle: 90, colors: ['#a18cd1', '#fbc2eb'] },
    { name: '极光', type: 'linear', angle: 45, colors: ['#43e97b', '#38f9d7'] },
    { name: '熔岩', type: 'linear', angle: 180, colors: ['#f83600', '#f9d423'] },
    { name: '深空', type: 'radial', angle: 0, colors: ['#4b6cb7', '#182848'] },
];

const ANGLE_PRESETS = [0, 45, 90, 135, 180, 225, 270, 315];
const MAX_STOPS = 6;

const newId = (): string => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const buildStops = (colors: string[]): ColorStop[] =>
    colors.map((color, index) => ({ id: newId(), color, position: Math.round((index / (colors.length - 1)) * 100) }));

const GradientGeneratorTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();

    const [type, setType] = useState<'linear' | 'radial'>('linear');
    const [angle, setAngle] = useState<number>(135);
    const [stops, setStops] = useState<ColorStop[]>(() => buildStops(PRESETS[0].colors));

    const css = useMemo(() => {
        const sorted = [...stops].sort((a, b) => a.position - b.position);
        const parts = sorted.map((stop) => `${stop.color} ${stop.position}%`).join(', ');
        return type === 'linear' ? `linear-gradient(${angle}deg, ${parts})` : `radial-gradient(circle, ${parts})`;
    }, [stops, angle, type]);

    const updateStop = (id: string, patch: Partial<ColorStop>) => {
        setStops((prev) => prev.map((stop) => (stop.id === id ? { ...stop, ...patch } : stop)));
    };

    const addStop = () => {
        if (stops.length >= MAX_STOPS) return;
        const maxPosition = Math.max(...stops.map((stop) => stop.position));
        const minPosition = Math.min(...stops.map((stop) => stop.position));
        setStops((prev) => [...prev, { id: newId(), color: '#ffffff', position: Math.round((maxPosition + minPosition) / 2) }]);
    };

    const applyPreset = (preset: Preset) => {
        setType(preset.type);
        setAngle(preset.angle);
        setStops(buildStops(preset.colors));
    };

    const randomGradient = () => {
        const randomColor = () => `#${Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0')}`;
        setStops(buildStops([randomColor(), randomColor(), randomColor()]));
        setAngle(Math.floor(Math.random() * 360));
    };

    const baseButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap';
    const ghostButtonClass = `${baseButtonClass} border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800`;

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('CSS 渐变生成器')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('可视化调配线性与径向渐变，实时预览并复制 CSS 代码。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
                        {(['linear', 'radial'] as const).map((item) => (
                            <button
                                key={item}
                                type="button"
                                onClick={() => setType(item)}
                                className={`${baseButtonClass} ${type === item ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                            >
                                <span className="material-symbols-outlined text-base">{item === 'linear' ? 'arrow_forward' : 'radio_button_unchecked'}</span>
                                <span>{item === 'linear' ? tr('线性渐变') : tr('径向渐变')}</span>
                            </button>
                        ))}
                    </div>
                    <button type="button" onClick={randomGradient} className={ghostButtonClass}>
                        <span className="material-symbols-outlined text-base">shuffle</span>
                        <span>{tr('随机生成')}</span>
                    </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2">
                    <div className="flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        {type === 'linear' && (
                            <div className="mb-5">
                                <div className="flex items-center justify-between mb-2">
                                    <h3 className="text-gray-900 dark:text-white text-sm font-semibold">{tr('角度')}</h3>
                                    <span className="font-mono text-xs text-primary">{angle}°</span>
                                </div>
                                <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full accent-primary" />
                                <div className="flex flex-wrap gap-1.5 mt-2">
                                    {ANGLE_PRESETS.map((value) => (
                                        <button
                                            key={value}
                                            type="button"
                                            onClick={() => setAngle(value)}
                                            className={`px-2 py-1 rounded text-xs font-mono border transition-colors ${angle === value ? 'bg-primary text-white border-primary' : 'border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-primary'}`}
                                        >{value}°</button>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-gray-900 dark:text-white text-sm font-semibold flex items-center gap-2">
                                <span className="material-symbols-outlined text-lg">palette</span>
                                {tr('色标')}
                                <span className="text-xs font-normal text-gray-400">{tr('{n} 个', { n: stops.length })}</span>
                            </h3>
                            <button type="button" onClick={addStop} disabled={stops.length >= MAX_STOPS} className={`${ghostButtonClass} disabled:opacity-50 disabled:cursor-not-allowed`}>
                                <span className="material-symbols-outlined text-base">add</span>
                                <span>{tr('添加色标')}</span>
                            </button>
                        </div>

                        <div className="space-y-2">
                            {stops.map((stop) => (
                                <div key={stop.id} className="flex items-center gap-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 p-3">
                                    <input
                                        type="color"
                                        value={stop.color}
                                        onChange={(e) => updateStop(stop.id, { color: e.target.value })}
                                        className="h-9 w-9 shrink-0 rounded cursor-pointer border-0 bg-transparent p-0"
                                        aria-label={tr('选择颜色')}
                                    />
                                    <div className="flex-1 min-w-0">
                                        <input type="range" min={0} max={100} value={stop.position} onChange={(e) => updateStop(stop.id, { position: Number(e.target.value) })} className="w-full accent-primary" />
                                    </div>
                                    <span className="font-mono text-xs text-gray-600 dark:text-gray-300 w-14 text-right shrink-0">{stop.color.toUpperCase()}</span>
                                    <span className="font-mono text-xs text-gray-400 w-9 text-right shrink-0">{stop.position}%</span>
                                    <button
                                        type="button"
                                        onClick={() => setStops((prev) => prev.filter((item) => item.id !== stop.id))}
                                        disabled={stops.length <= 2}
                                        className="text-gray-400 hover:text-red-500 disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
                                        aria-label={tr('删除色标')}
                                    >
                                        <span className="material-symbols-outlined text-base">close</span>
                                    </button>
                                </div>
                            ))}
                        </div>

                        <div className="mt-5">
                            <h3 className="text-gray-900 dark:text-white text-sm font-semibold flex items-center gap-2 mb-3">
                                <span className="material-symbols-outlined text-lg">auto_awesome</span>
                                {tr('预设配色')}
                            </h3>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                {PRESETS.map((preset) => (
                                    <button
                                        key={preset.name}
                                        type="button"
                                        onClick={() => applyPreset(preset)}
                                        className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden hover:border-primary transition-colors text-left"
                                    >
                                        <span
                                            className="block h-10"
                                            style={{ background: `linear-gradient(${preset.angle}deg, ${preset.colors.join(', ')})` }}
                                        ></span>
                                        <span className="block px-2 py-1.5 text-xs text-gray-600 dark:text-gray-300">{tr(preset.name)}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">preview</span>
                                {tr('实时预览')}
                            </h3>
                            <span className="text-xs text-gray-400 dark:text-gray-500">{type === 'linear' ? tr('{n} 度', { n: angle }) : tr('圆形径向')}</span>
                        </div>
                        <div className="rounded-lg border border-gray-200 dark:border-gray-700 min-h-[280px] flex-1" style={{ background: css }}></div>

                        <div className="mt-4 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 overflow-hidden">
                            <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 px-4 py-2">
                                <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">CSS</span>
                                <button
                                    type="button"
                                    onClick={() => copy(`background: ${css};`, tr('已复制到剪贴板!'), tr('复制失败'))}
                                    className={`${baseButtonClass} bg-primary/10 text-primary hover:bg-primary/20`}
                                >
                                    <span className="material-symbols-outlined text-base">content_copy</span>
                                    <span>{tr('复制 CSS')}</span>
                                </button>
                            </div>
                            <code className="block p-4 text-xs font-mono text-gray-800 dark:text-gray-200 break-all leading-relaxed">background: {css};</code>
                        </div>
                        <p className="mt-3 text-xs text-gray-400 dark:text-gray-500">{tr('色标会按位置自动排序，最多支持 {n} 个色标。', { n: MAX_STOPS })}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default GradientGeneratorTool;
