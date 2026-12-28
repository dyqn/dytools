import React, { useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';

type Method = 'equal-installment' | 'equal-principal';

interface ScheduleRow {
  month: number;
  principal: number;
  interest: number;
  payment: number;
  remaining: number;
}

interface Schedule {
  rows: ScheduleRow[];
  totalInterest: number;
  totalPayment: number;
  firstPayment: number;
  lastPayment: number;
}

const calcSchedule = (principal: number, monthlyRate: number, months: number, method: Method): Schedule => {
  const count = Math.max(1, Math.round(months));
  const rows: ScheduleRow[] = [];
  let remaining = principal;
  const fixedPayment = monthlyRate === 0
    ? principal / count
    : principal * monthlyRate * Math.pow(1 + monthlyRate, count) / (Math.pow(1 + monthlyRate, count) - 1);
  const fixedPrincipal = principal / count;

  for (let i = 1; i <= count; i++) {
    const interest = remaining * monthlyRate;
    const principalPaid = method === 'equal-installment'
      ? (i === count ? remaining : Math.min(remaining, fixedPayment - interest))
      : (i === count ? remaining : fixedPrincipal);
    const payment = principalPaid + interest;
    remaining = Math.max(0, remaining - principalPaid);
    rows.push({ month: i, principal: principalPaid, interest, payment, remaining });
  }
  const totalInterest = rows.reduce((sum, row) => sum + row.interest, 0);
  return {
    rows,
    totalInterest,
    totalPayment: principal + totalInterest,
    firstPayment: rows[0].payment,
    lastPayment: rows[rows.length - 1].payment,
  };
};

const fmt = (value: number, digits = 2): string => value.toLocaleString('zh-CN', {
  minimumFractionDigits: digits,
  maximumFractionDigits: digits,
});

const LoanCalculatorTool: React.FC = () => {
  const tr = useTr();
  const [amountWan, setAmountWan] = useState<string>('100');
  const [rate, setRate] = useState<string>('3.1');
  const [years, setYears] = useState<string>('30');
  const [method, setMethod] = useState<Method>('equal-installment');
  const [showPrepay, setShowPrepay] = useState<boolean>(false);
  const [paidMonths, setPaidMonths] = useState<string>('24');
  const [prepayWan, setPrepayWan] = useState<string>('10');
  const [showMonthly, setShowMonthly] = useState<boolean>(false);

  const principal = Math.max(0, Number(amountWan) * 10000);
  const monthlyRate = Math.max(0, Number(rate)) / 100 / 12;
  const months = Math.round(Math.max(1, Math.min(40, Number(years) || 1)) * 12);

  const schedule = useMemo(() => calcSchedule(principal, monthlyRate, months, method), [principal, monthlyRate, months, method]);

  const prepay = useMemo(() => {
    const k = Math.max(0, Math.min(months - 1, Math.round(Number(paidMonths) || 0)));
    const extra = Math.max(0, Number(prepayWan) * 10000);
    if (extra <= 0 || k >= months) return null;
    const remaining = schedule.rows[k].remaining;
    const balance = Math.max(0, remaining - extra);
    const leftMonths = months - k;
    const remainingInterest = schedule.rows.slice(k).reduce((sum, row) => sum + row.interest, 0);

    const reducePayment = calcSchedule(balance, monthlyRate, leftMonths, method);

    // 缩短年限：二分查找使首月月供不超过原首月月供的最长月数
    const target = schedule.firstPayment;
    let lo = 1;
    let hi = Math.max(1, leftMonths);
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      const candidate = calcSchedule(balance, monthlyRate, mid, method);
      if (candidate.firstPayment > target + 0.01) hi = mid - 1;
      else lo = mid;
    }
    const shorten = calcSchedule(balance, monthlyRate, lo, method);
    return {
      k,
      remaining,
      balance,
      remainingInterest,
      reducePayment,
      shorten,
      savedReduce: remainingInterest - reducePayment.totalInterest,
      savedShorten: remainingInterest - shorten.totalInterest,
    };
  }, [months, paidMonths, prepayWan, schedule]);

  const yearlyRows = useMemo(() => {
    const result: { year: number; principal: number; interest: number; payment: number; remaining: number }[] = [];
    for (let i = 0; i < schedule.rows.length; i += 12) {
      const chunk = schedule.rows.slice(i, i + 12);
      result.push({
        year: Math.floor(i / 12) + 1,
        principal: chunk.reduce((s, r) => s + r.principal, 0),
        interest: chunk.reduce((s, r) => s + r.interest, 0),
        payment: chunk.reduce((s, r) => s + r.payment, 0),
        remaining: chunk[chunk.length - 1].remaining,
      });
    }
    return result;
  }, [schedule]);

  const tabButtonClass = (active: boolean) => `px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${active ? 'bg-primary text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`;
  const inputClass = 'w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary';
  const cardClass = 'rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/30 p-3 flex flex-col gap-1';

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-5xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('房贷计算器')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('等额本息与等额本金对比，生成还款计划，并测算提前还款「缩短年限 / 减少月供」哪种更省利息。')}</p>
      </div>

      <div className="w-full max-w-5xl flex flex-col gap-5">
        <div className="rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400">{tr('贷款金额（万元）')}</label>
              <input type="number" min={0} step={1} value={amountWan} onChange={(e) => setAmountWan(e.target.value)} className={inputClass} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400">{tr('年利率（%）')}</label>
              <input type="number" min={0} step={0.01} value={rate} onChange={(e) => setRate(e.target.value)} className={inputClass} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400">{tr('贷款年限（年）')}</label>
              <input type="number" min={1} max={40} step={1} value={years} onChange={(e) => setYears(e.target.value)} className={inputClass} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400">{tr('还款方式')}</label>
              <div className="flex items-center gap-1 rounded-lg bg-gray-100 dark:bg-gray-900/60 p-1">
                <button type="button" onClick={() => setMethod('equal-installment')} className={tabButtonClass(method === 'equal-installment')}>{tr('等额本息')}</button>
                <button type="button" onClick={() => setMethod('equal-principal')} className={tabButtonClass(method === 'equal-principal')}>{tr('等额本金')}</button>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className={cardClass}>
              <span className="text-xs text-gray-500 dark:text-gray-400">{method === 'equal-installment' ? tr('每月月供') : tr('首月月供')}</span>
              <span className="text-2xl font-semibold text-primary">¥ {fmt(schedule.firstPayment)}</span>
              {method === 'equal-principal' && <span className="text-xs text-gray-400">{tr('每月递减 ¥ {n}', { n: fmt(principal / months * monthlyRate) })}</span>}
            </div>
            <div className={cardClass}>
              <span className="text-xs text-gray-500 dark:text-gray-400">{tr('末月月供')}</span>
              <span className="text-2xl font-semibold text-gray-900 dark:text-white">¥ {fmt(schedule.lastPayment)}</span>
            </div>
            <div className={cardClass}>
              <span className="text-xs text-gray-500 dark:text-gray-400">{tr('总利息')}</span>
              <span className="text-2xl font-semibold text-gray-900 dark:text-white">¥ {fmt(schedule.totalInterest)}</span>
            </div>
            <div className={cardClass}>
              <span className="text-xs text-gray-500 dark:text-gray-400">{tr('本息合计')}</span>
              <span className="text-2xl font-semibold text-gray-900 dark:text-white">¥ {fmt(schedule.totalPayment)}</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">{tr('提前还款对比')}</h3>
            <button type="button" onClick={() => setShowPrepay((v) => !v)} className="text-xs text-primary hover:underline">
              {showPrepay ? tr('收起') : tr('展开测算')}
            </button>
          </div>
          {showPrepay && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-gray-500 dark:text-gray-400">{tr('已还期数（月）')}</label>
                  <input type="number" min={0} max={months - 1} value={paidMonths} onChange={(e) => setPaidMonths(e.target.value)} className={inputClass} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-gray-500 dark:text-gray-400">{tr('提前还款金额（万元）')}</label>
                  <input type="number" min={0} step={1} value={prepayWan} onChange={(e) => setPrepayWan(e.target.value)} className={inputClass} />
                </div>
              </div>
              {prepay ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className={cardClass}>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{tr('方案 A · 减少月供（期限不变）')}</span>
                    <span className="text-lg font-semibold text-gray-900 dark:text-white">{tr('新月供 ¥ {n}', { n: fmt(prepay.reducePayment.firstPayment) })}</span>
                    <span className="text-xs text-gray-500">{tr('剩余利息 ¥ {n}，节省 ¥ {save}', { n: fmt(prepay.reducePayment.totalInterest), save: fmt(Math.max(0, prepay.savedReduce)) })}</span>
                  </div>
                  <div className={cardClass}>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{tr('方案 B · 缩短年限（月供基本不变）')}</span>
                    <span className="text-lg font-semibold text-gray-900 dark:text-white">{tr('还需 {n} 个月（约 {y} 年）', { n: prepay.shorten.rows.length, y: (prepay.shorten.rows.length / 12).toFixed(1) })}</span>
                    <span className="text-xs text-gray-500">{tr('剩余利息 ¥ {n}，节省 ¥ {save}', { n: fmt(prepay.shorten.totalInterest), save: fmt(Math.max(0, prepay.savedShorten)) })}</span>
                  </div>
                  <p className="text-xs text-gray-400 dark:text-gray-500 sm:col-span-2">
                    {tr('当前剩余本金 ¥ {n}，提前还款后本金 ¥ {b}；原方案剩余利息 ¥ {i}。实际以银行柜面计算的违约金与计息规则为准。', {
                      n: fmt(prepay.remaining), b: fmt(prepay.balance), i: fmt(prepay.remainingInterest),
                    })}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-gray-400">{tr('请输入大于 0 的提前还款金额，且已还期数需小于总期数。')}</p>
              )}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">{tr('还款计划')}</h3>
            <div className="flex items-center gap-1 rounded-lg bg-gray-100 dark:bg-gray-900/60 p-1">
              <button type="button" onClick={() => setShowMonthly(false)} className={tabButtonClass(!showMonthly)}>{tr('按年汇总')}</button>
              <button type="button" onClick={() => setShowMonthly(true)} className={tabButtonClass(showMonthly)}>{tr('按月明细')}</button>
            </div>
          </div>
          <div className="max-h-[420px] overflow-auto rounded-lg border border-gray-200 dark:border-gray-700">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-gray-50 dark:bg-gray-900 text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="px-3 py-2 font-medium">{showMonthly ? tr('期数') : tr('年份')}</th>
                  <th className="px-3 py-2 font-medium">{tr('偿还本金')}</th>
                  <th className="px-3 py-2 font-medium">{tr('偿还利息')}</th>
                  <th className="px-3 py-2 font-medium">{tr('当期还款')}</th>
                  <th className="px-3 py-2 font-medium">{tr('剩余本金')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700 text-gray-700 dark:text-gray-300">
                {(showMonthly ? schedule.rows : yearlyRows).map((row) => (
                  <tr key={showMonthly ? (row as ScheduleRow).month : (row as { year: number }).year}>
                    <td className="px-3 py-2">{showMonthly ? tr('第 {n} 期', { n: (row as ScheduleRow).month }) : tr('第 {n} 年', { n: (row as { year: number }).year })}</td>
                    <td className="px-3 py-2 font-mono">{fmt(row.principal)}</td>
                    <td className="px-3 py-2 font-mono">{fmt(row.interest)}</td>
                    <td className="px-3 py-2 font-mono">{fmt(row.payment)}</td>
                    <td className="px-3 py-2 font-mono">{fmt(row.remaining)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoanCalculatorTool;
