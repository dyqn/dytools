import React, { useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

interface Unit {
    id: string;
    label: string;
    symbol: string;
    factor?: number;
    toBase?: (value: number) => number;
    fromBase?: (value: number) => number;
}

interface UnitCategory {
    id: string;
    label: string;
    icon: string;
    note?: string;
    units: Unit[];
}

const CATEGORIES: UnitCategory[] = [
    {
        id: 'length', label: '长度', icon: 'straighten',
        units: [
            { id: 'm', label: '米', symbol: 'm', factor: 1 },
            { id: 'km', label: '千米', symbol: 'km', factor: 1000 },
            { id: 'cm', label: '厘米', symbol: 'cm', factor: 0.01 },
            { id: 'mm', label: '毫米', symbol: 'mm', factor: 0.001 },
            { id: 'in', label: '英寸', symbol: 'in', factor: 0.0254 },
            { id: 'ft', label: '英尺', symbol: 'ft', factor: 0.3048 },
            { id: 'yd', label: '码', symbol: 'yd', factor: 0.9144 },
            { id: 'mi', label: '英里', symbol: 'mi', factor: 1609.344 },
            { id: 'nmi', label: '海里', symbol: 'nmi', factor: 1852 },
        ],
    },
    {
        id: 'weight', label: '重量', icon: 'scale',
        units: [
            { id: 'kg', label: '千克', symbol: 'kg', factor: 1 },
            { id: 'g', label: '克', symbol: 'g', factor: 0.001 },
            { id: 'mg', label: '毫克', symbol: 'mg', factor: 1e-6 },
            { id: 't', label: '吨', symbol: 't', factor: 1000 },
            { id: 'jin', label: '市斤', symbol: 'jin', factor: 0.5 },
            { id: 'lb', label: '磅', symbol: 'lb', factor: 0.45359237 },
            { id: 'oz', label: '盎司', symbol: 'oz', factor: 0.028349523125 },
            { id: 'st', label: '英石', symbol: 'st', factor: 6.35029318 },
        ],
    },
    {
        id: 'temperature', label: '温度', icon: 'device_thermostat',
        note: '温度换算采用线性偏移公式，非比例换算。',
        units: [
            { id: 'c', label: '摄氏度', symbol: '°C', toBase: (v) => v, fromBase: (v) => v },
            { id: 'f', label: '华氏度', symbol: '°F', toBase: (v) => (v - 32) * 5 / 9, fromBase: (v) => v * 9 / 5 + 32 },
            { id: 'k', label: '开尔文', symbol: 'K', toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
        ],
    },
    {
        id: 'area', label: '面积', icon: 'square_foot',
        units: [
            { id: 'm2', label: '平方米', symbol: 'm²', factor: 1 },
            { id: 'km2', label: '平方千米', symbol: 'km²', factor: 1e6 },
            { id: 'cm2', label: '平方厘米', symbol: 'cm²', factor: 1e-4 },
            { id: 'ha', label: '公顷', symbol: 'ha', factor: 1e4 },
            { id: 'mu', label: '亩', symbol: 'mu', factor: 2000 / 3 },
            { id: 'ft2', label: '平方英尺', symbol: 'ft²', factor: 0.09290304 },
            { id: 'acre', label: '英亩', symbol: 'acre', factor: 4046.8564224 },
        ],
    },
    {
        id: 'volume', label: '体积', icon: 'water_drop',
        note: '加仑、夸脱、品脱与液量盎司采用美制单位。',
        units: [
            { id: 'l', label: '升', symbol: 'L', factor: 1 },
            { id: 'ml', label: '毫升', symbol: 'mL', factor: 0.001 },
            { id: 'm3', label: '立方米', symbol: 'm³', factor: 1000 },
            { id: 'cm3', label: '立方厘米', symbol: 'cm³', factor: 0.001 },
            { id: 'gal', label: '加仑（美）', symbol: 'gal', factor: 3.785411784 },
            { id: 'qt', label: '夸脱（美）', symbol: 'qt', factor: 0.946352946 },
            { id: 'pt', label: '品脱（美）', symbol: 'pt', factor: 0.473176473 },
            { id: 'floz', label: '液量盎司（美）', symbol: 'fl oz', factor: 0.0295735295625 },
        ],
    },
    {
        id: 'speed', label: '速度', icon: 'speed',
        note: '马赫按标准大气条件下约 340.29 m/s 估算。',
        units: [
            { id: 'ms', label: '米/秒', symbol: 'm/s', factor: 1 },
            { id: 'kmh', label: '千米/时', symbol: 'km/h', factor: 1 / 3.6 },
            { id: 'mph', label: '英里/时', symbol: 'mph', factor: 0.44704 },
            { id: 'kn', label: '节', symbol: 'kn', factor: 1852 / 3600 },
            { id: 'fts', label: '英尺/秒', symbol: 'ft/s', factor: 0.3048 },
            { id: 'mach', label: '马赫', symbol: 'Mach', factor: 340.29 },
        ],
    },
    {
        id: 'data', label: '数据存储', icon: 'database',
        note: '存储单位按 1024 进制计算（1 KB = 1024 B）。',
        units: [
            { id: 'b', label: '字节', symbol: 'B', factor: 1 },
            { id: 'kb', label: '千字节', symbol: 'KB', factor: 1024 },
            { id: 'mb', label: '兆字节', symbol: 'MB', factor: 1024 ** 2 },
            { id: 'gb', label: '吉字节', symbol: 'GB', factor: 1024 ** 3 },
            { id: 'tb', label: '太字节', symbol: 'TB', factor: 1024 ** 4 },
            { id: 'bit', label: '位', symbol: 'bit', factor: 1 / 8 },
            { id: 'kbit', label: '千位', symbol: 'Kbit', factor: 1000 / 8 },
            { id: 'mbit', label: '兆位', symbol: 'Mbit', factor: 1e6 / 8 },
        ],
    },
    {
        id: 'time', label: '时间单位', icon: 'schedule',
        note: '一年按 365 天估算，不考虑闰年。',
        units: [
            { id: 's', label: '秒', symbol: 's', factor: 1 },
            { id: 'ms', label: '毫秒', symbol: 'ms', factor: 0.001 },
            { id: 'us', label: '微秒', symbol: 'µs', factor: 1e-6 },
            { id: 'min', label: '分钟', symbol: 'min', factor: 60 },
            { id: 'h', label: '小时', symbol: 'h', factor: 3600 },
            { id: 'd', label: '天', symbol: 'd', factor: 86400 },
            { id: 'wk', label: '周', symbol: 'wk', factor: 604800 },
            { id: 'yr', label: '年', symbol: 'yr', factor: 31536000 },
        ],
    },
];

const toBaseValue = (unit: Unit, value: number): number =>
    unit.toBase ? unit.toBase(value) : value * (unit.factor ?? 1);

const fromBaseValue = (unit: Unit, base: number): number =>
    unit.fromBase ? unit.fromBase(base) : base / (unit.factor ?? 1);

const formatNumber = (value: number): string => {
    if (!Number.isFinite(value)) return '—';
    if (value === 0) return '0';
    const abs = Math.abs(value);
    if (abs >= 1e15 || abs < 1e-9) return value.toExponential(6).replace(/\.?0+e/, 'e');
    return Number(value.toPrecision(12)).toString();
};

const UnitConverterTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();

    const [categoryId, setCategoryId] = useState<string>('length');
    const [input, setInput] = useState<string>('1');
    const [unitId, setUnitId] = useState<string>('m');

    const category = CATEGORIES.find((item) => item.id === categoryId) ?? CATEGORIES[0];
    const baseUnit = category.units.find((item) => item.id === unitId) ?? category.units[0];

    const results = useMemo(() => {
        const numeric = Number(input);
        if (input.trim() === '' || !Number.isFinite(numeric)) return null;
        const base = toBaseValue(baseUnit, numeric);
        return category.units.map((unit) => ({ unit, value: formatNumber(fromBaseValue(unit, base)) }));
    }, [input, baseUnit, category]);

    const selectCategory = (next: UnitCategory) => {
        setCategoryId(next.id);
        setUnitId(next.units[0].id);
    };

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('单位换算器')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('输入一个数值，即时查看同一类别下所有单位的换算结果。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="flex flex-wrap gap-2 border-b border-gray-200 dark:border-gray-700/50 p-4">
                    {CATEGORIES.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => selectCategory(item)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${categoryId === item.id ? 'bg-primary text-white border-primary' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
                        >
                            <span className="material-symbols-outlined text-base">{item.icon}</span>
                            <span>{tr(item.label)}</span>
                        </button>
                    ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2">
                    <div className="flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2 mb-3">
                            <span className="material-symbols-outlined text-xl">input</span>
                            {tr('输入数值')}
                        </h3>
                        <div className="flex flex-col sm:flex-row gap-3">
                            <input
                                type="number"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                className="flex-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary p-3 text-base font-mono"
                                placeholder={tr('输入数值')}
                            />
                            <select
                                value={unitId}
                                onChange={(e) => setUnitId(e.target.value)}
                                className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary px-3 py-3 text-sm min-w-[150px]"
                            >
                                {category.units.map((unit) => (
                                    <option key={unit.id} value={unit.id}>{unit.symbol} — {tr(unit.label)}</option>
                                ))}
                            </select>
                        </div>
                        <div className="mt-4 rounded-lg bg-primary/5 border border-primary/20 p-4">
                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{tr('当前输入')}</p>
                            <p className="text-2xl font-bold text-gray-900 dark:text-white break-all">
                                {input || '0'} <span className="text-base font-medium text-primary">{baseUnit.symbol}</span>
                            </p>
                        </div>
                        {category.note && (
                            <p className="mt-4 text-xs text-gray-500 dark:text-gray-400 flex items-start gap-1.5">
                                <span className="material-symbols-outlined text-base shrink-0">info</span>
                                <span>{tr(category.note)}</span>
                            </p>
                        )}
                        <p className="mt-auto pt-6 text-xs text-gray-400 dark:text-gray-500">{tr('全部换算在浏览器本地完成，不上传任何数据。')}</p>
                    </div>

                    <div className="flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">output</span>
                                {tr('换算结果')}
                            </h3>
                            <span className="text-xs text-gray-400 dark:text-gray-500">{tr('{n} 个单位', { n: category.units.length })}</span>
                        </div>
                        {results ? (
                            <div className="space-y-2">
                                {results.map(({ unit, value }) => (
                                    <button
                                        key={unit.id}
                                        type="button"
                                        onClick={() => copy(value, tr('已复制到剪贴板!'), tr('复制失败'))}
                                        className="w-full flex items-center justify-between gap-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3 text-left hover:border-primary/50 transition-colors group"
                                    >
                                        <span className="flex flex-col min-w-0">
                                            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">{unit.symbol}</span>
                                            <span className="text-xs text-gray-500 dark:text-gray-400 truncate">{tr(unit.label)}</span>
                                        </span>
                                        <span className="flex items-center gap-2 min-w-0">
                                            <span className="font-mono text-sm text-primary break-all text-right">{value}</span>
                                            <span className="material-symbols-outlined text-base text-gray-300 dark:text-gray-600 group-hover:text-primary shrink-0">content_copy</span>
                                        </span>
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className="flex flex-1 items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 min-h-[320px] text-gray-400 dark:text-gray-500 text-sm">
                                {tr('请输入有效的数值')}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default UnitConverterTool;
