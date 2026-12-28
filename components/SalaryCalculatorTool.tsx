import React, { useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

/** 居民个人工资薪金累计预扣预缴 / 年度综合所得税率表 */
export const ANNUAL_BRACKETS: { cap: number; rate: number; quick: number }[] = [
  { cap: 36000, rate: 0.03, quick: 0 },
  { cap: 144000, rate: 0.10, quick: 2520 },
  { cap: 300000, rate: 0.20, quick: 16920 },
  { cap: 420000, rate: 0.30, quick: 31920 },
  { cap: 660000, rate: 0.35, quick: 52920 },
  { cap: 960000, rate: 0.45, quick: 85920 },
  { cap: Infinity, rate: 0.45, quick: 181920 },
];

/** 全年一次性奖金单独计税使用的月度税率表（按奖金÷12 查表） */
export const BONUS_BRACKETS: { cap: number; rate: number; quick: number }[] = [
  { cap: 3000, rate: 0.03, quick: 0 },
  { cap: 12000, rate: 0.10, quick: 210 },
  { cap: 25000, rate: 0.20, quick: 1410 },
  { cap: 35000, rate: 0.25, quick: 2660 },
  { cap: 55000, rate: 0.30, quick: 4410 },
  { cap: 80000, rate: 0.35, quick: 7160 },
  { cap: Infinity, rate: 0.45, quick: 15160 },
];

export const BASIC_DEDUCTION = 5000;

export const annualTax = (taxable: number): number => {
  if (taxable <= 0) return 0;
  const b = ANNUAL_BRACKETS.find((x) => taxable <= x.cap) ?? ANNUAL_BRACKETS[ANNUAL_BRACKETS.length - 1];
  return Math.max(0, taxable * b.rate - b.quick);
};

export const bonusTaxAlone = (bonus: number): number => {
  if (bonus <= 0) return 0;
  const b = BONUS_BRACKETS.find((x) => bonus / 12 <= x.cap) ?? BONUS_BRACKETS[BONUS_BRACKETS.length - 1];
  return Math.max(0, bonus * b.rate - b.quick);
};

export interface SalaryConfig {
  monthlyGross: number;
  bonus: number;
  base: number;
  baseMin: number;
  baseMax: number;
  pension: number;
  medical: number;
  unemployment: number;
  housingFund: number;
  specialAdditional: number;
  otherDeduction: number;
}

export interface MonthRow {
  month: number;
  gross: number;
  social: number;
  cumTaxable: number;
  tax: number;
  net: number;
}

export interface SalaryResult {
  base: number;
  socialRate: number;
  monthlySocial: number;
  rows: MonthRow[];
  totalGross: number;
  totalSocial: number;
  totalTax: number;
  totalNet: number;
  taxableYear: number;
  bonusAlone: number;
  bonusMerged: number;
  bonusBetter: 'alone' | 'merged' | 'same';
  bonusSaving: number;
}

/** 累计预扣法逐月计算，并对比年终奖两种计税方式。 */
export const calcSalary = (c: SalaryConfig): SalaryResult => {
  const gross = Math.max(0, c.monthlyGross);
  let base = c.base > 0 ? c.base : gross;
  if (c.baseMin > 0) base = Math.max(base, c.baseMin);
  if (c.baseMax > 0) base = Math.min(base, c.baseMax);
  const socialRate = (c.pension + c.medical + c.unemployment + c.housingFund) / 100;
  const monthlySocial = base * socialRate;
  const monthlyDeduction = BASIC_DEDUCTION + monthlySocial + Math.max(0, c.specialAdditional) + Math.max(0, c.otherDeduction);
  const rows: MonthRow[] = [];
  let cumTaxable = 0;
  let cumTaxPaid = 0;
  let totalTax = 0;
  for (let m = 1; m <= 12; m++) {
    cumTaxable = Math.max(0, gross * m - monthlyDeduction * m);
    const cumTax = annualTax(cumTaxable);
    const tax = Math.max(0, cumTax - cumTaxPaid);
    cumTaxPaid += tax;
    totalTax += tax;
    rows.push({ month: m, gross, social: monthlySocial, cumTaxable, tax, net: gross - monthlySocial - tax });
  }
  const taxableYear = Math.max(0, cumTaxable);
  const bonusAlone = bonusTaxAlone(c.bonus);
  const bonusMerged = c.bonus > 0 ? Math.max(0, annualTax(taxableYear + c.bonus) - annualTax(taxableYear)) : 0;
  const bonusBetter = Math.abs(bonusAlone - bonusMerged) < 0.005 ? 'same' : bonusAlone < bonusMerged ? 'alone' : 'merged';
  return {
    base,
    socialRate,
    monthlySocial,
    rows,
    totalGross: gross * 12,
    totalSocial: monthlySocial * 12,
    totalTax,
    totalNet: gross * 12 - monthlySocial * 12 - totalTax,
    taxableYear,
    bonusAlone,
    bonusMerged,
    bonusBetter,
    bonusSaving: Math.abs(bonusAlone - bonusMerged),
  };
};

const fmt = (n: number): string => n.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const SPECIAL_PRESETS = [
  { id: 'none', label: '无', value: 0 },
  { id: 'child', label: '子女教育 1 孩', value: 2000 },
  { id: 'baby', label: '3 岁以下照护', value: 2000 },
  { id: 'loan', label: '住房贷款利息', value: 1000 },
  { id: 'rent', label: '住房租金', value: 1500 },
  { id: 'elder', label: '赡养老人（独生）', value: 3000 },
  { id: 'study', label: '继续教育', value: 400 },
];

const SalaryCalculatorTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, copy } = useToast();
  const [cfg, setCfg] = useState<SalaryConfig>({
    monthlyGross: 20000,
    bonus: 60000,
    base: 0,
    baseMin: 0,
    baseMax: 0,
    pension: 8,
    medical: 2,
    unemployment: 0.5,
    housingFund: 7,
    specialAdditional: 0,
    otherDeduction: 0,
  });
  const [specialPreset, setSpecialPreset] = useState<string>('none');

  const result = useMemo(() => calcSalary(cfg), [cfg]);
  const set = <K extends keyof SalaryConfig>(key: K, value: number) => setCfg((prev) => ({ ...prev, [key]: Math.max(0, value) }));

  const exportCsv = () => {
    const header = ['月份', '税前工资', '五险一金', '累计应纳税所得额', '本月预扣个税', '税后到手'].join(',');
    const lines = result.rows.map((r) => [r.month, r.gross.toFixed(2), r.social.toFixed(2), r.cumTaxable.toFixed(2), r.tax.toFixed(2), r.net.toFixed(2)].join(','));
    downloadText(`\uFEFF${header}\n${lines.join('\n')}`, 'salary-detail.csv', 'text/csv;charset=utf-8');
  };

  const downloadText = (text: string, name: string, type: string) => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const inputClass = 'w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/60 px-3 py-1.5 text-xs text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none';
  const ghostButton = 'flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors';
  const numField = (key: keyof SalaryConfig, label: string, step = 1) => (
    <label className="flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-300">
      {tr(label)}
      <input type="number" min={0} step={step} value={cfg[key]} onChange={(e) => set(key, Number(e.target.value) || 0)} className={inputClass} />
    </label>
  );

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('个税与到手工资核算')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('按累计预扣法逐月计算工资个税、五险一金与专项附加扣除，并对比年终奖单独计税和并入综合所得哪个更省。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          <div className="flex flex-col gap-4">
            <p className="text-xs font-bold uppercase tracking-wide text-gray-700 dark:text-gray-200">{tr('收入与扣除')}</p>
            {numField('monthlyGross', '税前月薪 (¥)')}
            {numField('bonus', '年终奖 (¥)')}
            {numField('base', '社保公积金基数 (0 = 同月薪)')}
            <div className="grid grid-cols-2 gap-2">
              {numField('baseMin', '基数下限')}
              {numField('baseMax', '基数上限')}
            </div>

            <p className="border-t border-gray-200 dark:border-gray-700/50 pt-4 text-xs font-bold uppercase tracking-wide text-gray-700 dark:text-gray-200">{tr('个人缴纳比例 (%)')}</p>
            <div className="grid grid-cols-2 gap-2">
              {numField('pension', '养老', 0.1)}
              {numField('medical', '医疗', 0.1)}
              {numField('unemployment', '失业', 0.1)}
              {numField('housingFund', '公积金', 0.5)}
            </div>

            <p className="border-t border-gray-200 dark:border-gray-700/50 pt-4 text-xs font-bold uppercase tracking-wide text-gray-700 dark:text-gray-200">{tr('专项附加扣除 (元/月)')}</p>
            <div className="flex flex-wrap gap-1.5">
              {SPECIAL_PRESETS.map((p) => (
                <button key={p.id} type="button" onClick={() => { setSpecialPreset(p.id); set('specialAdditional', p.value); }} className={`rounded-lg px-2 py-1 text-[11px] transition-colors ${specialPreset === p.id ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-900/60 text-gray-600 dark:text-gray-300'}`}>{tr(p.label)}</button>
              ))}
            </div>
            {numField('specialAdditional', '合计 (可叠加多项)')}
            {numField('otherDeduction', '其他扣除 (元/月)')}
            <p className="text-[11px] leading-relaxed text-gray-400 dark:text-gray-500">{tr('采用现行七级超额累进预扣率表，基本减除费用 5000 元/月；年终奖单独计税政策按现行规定测算，实际以年度汇算结果为准。')}</p>
          </div>

          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: '全年税前', value: result.totalGross + cfg.bonus },
                { label: '五险一金', value: result.totalSocial },
                { label: '全年个税', value: result.totalTax + Math.min(result.bonusAlone, result.bonusMerged) },
                { label: '全年到手', value: result.totalNet + cfg.bonus - Math.min(result.bonusAlone, result.bonusMerged) },
              ].map((c) => (
                <div key={c.label} className="rounded-lg border border-gray-200 dark:border-gray-700/50 bg-gray-50 dark:bg-gray-900/40 p-3">
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">{tr(c.label)}</p>
                  <p className="mt-1 text-base font-bold text-gray-900 dark:text-white">¥ {fmt(c.value)}</p>
                </div>
              ))}
            </div>

            <div className="rounded-lg border border-gray-200 dark:border-gray-700/50 p-4">
              <p className="text-xs font-bold text-gray-700 dark:text-gray-200">{tr('每月到手')} · ¥ {fmt(result.rows[0].net)} ~ {fmt(result.rows[11].net)}</p>
              <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">{tr('缴费基数')} ¥ {fmt(result.base)} · {tr('个人合计比例')} {(result.socialRate * 100).toFixed(1)}% · {tr('每月五险一金')} ¥ {fmt(result.monthlySocial)}</p>
            </div>

            <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
              <p className="text-xs font-bold text-gray-800 dark:text-gray-100">{tr('年终奖计税方案对比')}</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className={`rounded-lg border p-3 ${result.bonusBetter === 'alone' ? 'border-primary bg-white dark:bg-gray-900/60' : 'border-gray-200 dark:border-gray-700'}`}>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">{tr('单独计税')}</p>
                  <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">¥ {fmt(result.bonusAlone)}</p>
                </div>
                <div className={`rounded-lg border p-3 ${result.bonusBetter === 'merged' ? 'border-primary bg-white dark:bg-gray-900/60' : 'border-gray-200 dark:border-gray-700'}`}>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">{tr('并入综合所得')}</p>
                  <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">¥ {fmt(result.bonusMerged)}</p>
                </div>
              </div>
              <p className="mt-3 text-xs text-primary">{result.bonusBetter === 'same' ? tr('两种方式税额相同') : tr('建议选择「{mode}」，可少缴 ¥ {n}', { mode: result.bonusBetter === 'alone' ? tr('单独计税') : tr('并入综合所得'), n: fmt(result.bonusSaving) })}</p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold text-gray-700 dark:text-gray-200">{tr('12 个月预扣明细')}</p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => copy(result.rows.map((r) => `${r.month}月\t${fmt(r.net)}`).join('\n'), tr('已复制'), tr('复制失败'))} className={ghostButton}>{tr('复制到手')}</button>
                  <button type="button" onClick={exportCsv} className={ghostButton}><span className="material-symbols-outlined text-base">download</span>{tr('下载 CSV')}</button>
                </div>
              </div>
              <div className="max-h-80 overflow-auto rounded-lg border border-gray-200 dark:border-gray-700/50">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-gray-50 dark:bg-gray-900/80 text-gray-600 dark:text-gray-300">
                    <tr>
                      <th className="px-3 py-2 font-semibold">{tr('月份')}</th>
                      <th className="px-3 py-2 font-semibold">{tr('税前')}</th>
                      <th className="px-3 py-2 font-semibold">{tr('五险一金')}</th>
                      <th className="px-3 py-2 font-semibold">{tr('累计应税')}</th>
                      <th className="px-3 py-2 font-semibold">{tr('本月预扣')}</th>
                      <th className="px-3 py-2 font-semibold">{tr('到手')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((r) => (
                      <tr key={r.month} className="border-t border-gray-100 dark:border-gray-800 text-gray-700 dark:text-gray-300">
                        <td className="px-3 py-1.5">{r.month} {tr('月')}</td>
                        <td className="px-3 py-1.5 font-mono">{fmt(r.gross)}</td>
                        <td className="px-3 py-1.5 font-mono">{fmt(r.social)}</td>
                        <td className="px-3 py-1.5 font-mono">{fmt(r.cumTaxable)}</td>
                        <td className="px-3 py-1.5 font-mono text-red-600 dark:text-red-400">{fmt(r.tax)}</td>
                        <td className="px-3 py-1.5 font-mono font-semibold">{fmt(r.net)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SalaryCalculatorTool;
