import React, { useCallback, useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

interface FieldDef {
    key: string;
    label: string;
    min: number;
    max: number;
    presets: string[];
}

const FIELDS: FieldDef[] = [
    { key: 'minute', label: '分钟', min: 0, max: 59, presets: ['*', '*/5', '*/15', '0,30'] },
    { key: 'hour', label: '小时', min: 0, max: 23, presets: ['*', '*/2', '9', '0,12'] },
    { key: 'day', label: '日期', min: 1, max: 31, presets: ['*', '1', '1,15'] },
    { key: 'month', label: '月份', min: 1, max: 12, presets: ['*', '*/3', '1,7'] },
    { key: 'week', label: '星期', min: 0, max: 6, presets: ['*', '1-5', '0,6'] },
];

const TEMPLATES: { label: string; expr: string }[] = [
    { label: '每分钟', expr: '* * * * *' },
    { label: '每 5 分钟', expr: '*/5 * * * *' },
    { label: '每小时', expr: '0 * * * *' },
    { label: '每天 0 点', expr: '0 0 * * *' },
    { label: '每天 9 点', expr: '0 9 * * *' },
    { label: '工作日 9 点', expr: '0 9 * * 1-5' },
    { label: '每周一 9 点', expr: '0 9 * * 1' },
    { label: '每月 1 号', expr: '0 0 1 * *' },
];

const normalize = (value: string): string => value.trim().replace(/\?/g, '*');

/** 解析单个 cron 字段，支持 * 、逗号列表、范围与步长 */
const parseField = (raw: string, min: number, max: number): Set<number> | null => {
    const field = normalize(raw);
    if (!field) return null;
    const values = new Set<number>();
    for (const part of field.split(',')) {
        if (!part) return null;
        const segments = part.split('/');
        if (segments.length > 2) return null;
        const [base, stepStr] = segments;
        const step = stepStr === undefined ? 1 : Number(stepStr);
        if (!Number.isInteger(step) || step < 1) return null;
        let lo: number;
        let hi: number;
        if (base === '*') { lo = min; hi = max; }
        else if (base.includes('-')) {
            const bounds = base.split('-');
            if (bounds.length !== 2) return null;
            const a = Number(bounds[0]);
            const b = Number(bounds[1]);
            if (!Number.isInteger(a) || !Number.isInteger(b) || a < min || b > max || a > b) return null;
            lo = a;
            hi = b;
        } else {
            const a = Number(base);
            if (!Number.isInteger(a) || a < min || a > max) return null;
            if (stepStr === undefined) { values.add(a); continue; }
            lo = a;
            hi = max;
        }
        for (let v = lo; v <= hi; v += step) values.add(v);
    }
    return values.size ? values : null;
};

const formatDate = (date: Date): string => {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/** 从当前时间起逐分钟扫描，找出后续匹配的执行时间（最多扫描一年） */
const computeRuns = (parsed: Set<number>[], raws: string[], count: number): Date[] => {
    const domAny = normalize(raws[2]) === '*';
    const dowAny = normalize(raws[4]) === '*';
    const results: Date[] = [];
    const cursor = new Date();
    cursor.setSeconds(0, 0);
    cursor.setMinutes(cursor.getMinutes() + 1);
    const maxIter = 366 * 24 * 60;
    for (let i = 0; i < maxIter && results.length < count; i += 1) {
        const m = cursor.getMinutes();
        const h = cursor.getHours();
        const d = cursor.getDate();
        const mo = cursor.getMonth() + 1;
        const w = cursor.getDay();
        let dayOk: boolean;
        if (domAny && dowAny) dayOk = true;
        else if (domAny) dayOk = parsed[4].has(w);
        else if (dowAny) dayOk = parsed[2].has(d);
        else dayOk = parsed[2].has(d) || parsed[4].has(w);
        if (parsed[0].has(m) && parsed[1].has(h) && parsed[3].has(mo) && dayOk) results.push(new Date(cursor));
        cursor.setMinutes(cursor.getMinutes() + 1);
    }
    return results;
};

const CronGeneratorTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();
    const [parts, setParts] = useState<string[]>(['0', '9', '*', '*', '1-5']);

    const parsed = useMemo(() => FIELDS.map((field, index) => parseField(parts[index], field.min, field.max)), [parts]);
    const valid = parsed.every((item) => item !== null);
    const expression = useMemo(() => parts.map(normalize).join(' '), [parts]);
    const runs = useMemo(() => (valid ? computeRuns(parsed as Set<number>[], parts, 5) : []), [valid, parsed, parts]);

    const setPart = useCallback((index: number, value: string) => {
        setParts((prev) => prev.map((item, i) => (i === index ? value : item)));
    }, []);

    const applyTemplate = useCallback((expr: string) => setParts(expr.split(' ')), []);

    const descriptions = useMemo(() => FIELDS.map((field, index) => {
        const set = parsed[index];
        const values = set ? Array.from(set).sort((a, b) => a - b) : [];
        const shown = values.length > 12 ? `${values.slice(0, 12).join(', ')}...` : values.join(', ');
        return { label: field.label, raw: normalize(parts[index]), shown, count: values.length };
    }), [parsed, parts]);

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('Cron 表达式生成器')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('可视化配置 Cron 表达式，解读字段并预览后续执行时间。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700/50">
                    <h3 className="text-gray-900 dark:text-white text-sm font-semibold flex items-center gap-2 mb-3">
                        <span className="material-symbols-outlined text-lg">bolt</span>
                        {tr('常用模板')}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                        {TEMPLATES.map((item) => (
                            <button
                                key={item.expr}
                                type="button"
                                onClick={() => applyTemplate(item.expr)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${expression === item.expr ? 'border-primary bg-primary/10 text-primary' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
                            >
                                {tr(item.label)}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2">
                    <div className="flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2 mb-3">
                            <span className="material-symbols-outlined text-xl">tune</span>
                            {tr('字段配置')}
                        </h3>
                        <div className="space-y-3">
                            {FIELDS.map((field, index) => (
                                <div key={field.key} className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3">
                                    <div className="flex items-center justify-between gap-2 mb-2">
                                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{tr(field.label)}</span>
                                        <span className="text-xs text-gray-400 dark:text-gray-500">{field.min} - {field.max}</span>
                                    </div>
                                    <input
                                        value={parts[index]}
                                        onChange={(e) => setPart(index, e.target.value)}
                                        className={`w-full rounded-lg border bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 px-3 py-2 text-sm font-mono ${parsed[index] ? 'border-gray-200 dark:border-gray-700' : 'border-red-400 dark:border-red-600'}`}
                                        spellCheck={false}
                                    />
                                    <div className="flex flex-wrap gap-1.5 mt-2">
                                        {field.presets.map((preset) => (
                                            <button
                                                key={preset}
                                                type="button"
                                                onClick={() => setPart(index, preset)}
                                                className="px-2 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:text-primary font-mono text-xs transition-colors"
                                            >
                                                {preset}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                        <p className="mt-3 text-xs text-gray-400 dark:text-gray-500">{tr('支持星号、逗号列表、范围与步长写法，例如 1,15 或 1-5 或 */10；星期 0 表示周日。')}</p>
                    </div>

                    <div className="flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">schedule</span>
                                {tr('表达式与解读')}
                            </h3>
                            <button
                                type="button"
                                onClick={() => { void copy(expression, tr('已复制到剪贴板!'), tr('复制失败')); }}
                                disabled={!valid}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors"
                            >
                                <span className="material-symbols-outlined text-base">content_copy</span>
                                {tr('复制表达式')}
                            </button>
                        </div>
                        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3">
                            <code className="block font-mono text-base text-primary break-all">{expression}</code>
                            <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{tr('五段依次为分钟、小时、日期、月份、星期')}</p>
                        </div>
                        {!valid && (
                            <div className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 p-3 mt-3">
                                <span className="material-symbols-outlined text-lg text-red-500">error</span>
                                <p className="text-sm text-red-600 dark:text-red-400">{tr('表达式存在无效字段，请检查取值范围。')}</p>
                            </div>
                        )}
                        <div className="mt-3 space-y-1.5">
                            {descriptions.map((item) => (
                                <div key={item.label} className="flex items-start gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-2">
                                    <span className="shrink-0 text-xs font-semibold text-gray-600 dark:text-gray-400 w-10">{tr(item.label)}</span>
                                    <code className="shrink-0 font-mono text-xs text-primary">{item.raw}</code>
                                    <span className="text-xs text-gray-400 dark:text-gray-500 break-all">{item.count ? item.shown : '-'}</span>
                                    <span className="ml-auto shrink-0 text-[10px] text-gray-400">{tr('{n} 个值', { n: item.count })}</span>
                                </div>
                            ))}
                        </div>
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2 mt-4 mb-2">
                            <span className="material-symbols-outlined text-lg">event_repeat</span>
                            {tr('后续 5 次执行时间')}
                        </h4>
                        {valid ? (
                            runs.length ? (
                                <div className="space-y-1.5">
                                    {runs.map((date, index) => (
                                        <div key={index} className="flex items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2">
                                            <span className="text-xs text-gray-400 w-5">{index + 1}</span>
                                            <code className="font-mono text-sm text-gray-700 dark:text-gray-300">{formatDate(date)}</code>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-xs text-gray-400 dark:text-gray-500">{tr('未来一年内没有匹配的执行时间。')}</p>
                            )
                        ) : (
                            <p className="text-xs text-gray-400 dark:text-gray-500">{tr('修正表达式后显示预览。')}</p>
                        )}
                        <p className="mt-3 text-xs text-gray-400 dark:text-gray-500">{tr('日期与星期同时受限时按标准 Cron 取并集；预览基于本机时区，最多向后扫描一年。')}</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CronGeneratorTool;
