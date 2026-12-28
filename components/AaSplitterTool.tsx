import React, { useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

interface Person {
  name: string;
  weight: number;
}

interface Transfer {
  from: string;
  to: string;
  amount: number;
}

const parseParticipants = (text: string): Person[] => {
  const map = new Map<string, number>();
  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^(.+?)\s*[:：\s]\s*(\d+(?:\.\d+)?)$/);
    const name = (m ? m[1] : line).trim();
    const weight = m ? Math.max(0.01, Number(m[2])) : 1;
    if (!name) continue;
    map.set(name, (map.get(name) ?? 0) + weight);
  }
  return Array.from(map, ([name, weight]) => ({ name, weight }));
};

const parsePayments = (text: string): Map<string, number> => {
  const map = new Map<string, number>();
  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^(.+?)\s*[:：\s]\s*(-?\d+(?:\.\d+)?)$/);
    if (!m) continue;
    const name = m[1].trim();
    if (!name) continue;
    map.set(name, (map.get(name) ?? 0) + Number(m[2]));
  }
  return map;
};

/** 按权重分摊金额（分），用最大余数法保证总额精确一致 */
const splitAmount = (people: Person[], totalYuan: number): Map<string, number> => {
  const totalCents = Math.round(totalYuan * 100);
  const out = new Map<string, number>();
  if (!people.length || totalCents <= 0) {
    people.forEach((p) => out.set(p.name, 0));
    return out;
  }
  const sumW = people.reduce((s, p) => s + p.weight, 0);
  const exact = people.map((p) => ({
    name: p.name,
    cents: Math.floor((totalCents * p.weight) / sumW),
    frac: ((totalCents * p.weight) / sumW) % 1,
  }));
  let remain = totalCents - exact.reduce((s, e) => s + e.cents, 0);
  const order = exact.map((_, i) => i).sort((a, b) => exact[b].frac - exact[a].frac || a - b);
  for (let i = 0; remain > 0; i++) {
    exact[order[i % order.length]].cents += 1;
    remain -= 1;
  }
  exact.forEach((e) => out.set(e.name, e.cents / 100));
  return out;
};

/** 已知每人已付与应付，求转账笔数最少的结算方案（贪心最大抵扣） */
const minimizeTransfers = (netCents: Map<string, number>): Transfer[] => {
  const debtors: { name: string; amount: number }[] = [];
  const creditors: { name: string; amount: number }[] = [];
  netCents.forEach((v, name) => {
    if (v < 0) debtors.push({ name, amount: -v });
    else if (v > 0) creditors.push({ name, amount: v });
  });
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);
  const transfers: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const amt = Math.min(d.amount, c.amount);
    if (amt > 0) transfers.push({ from: d.name, to: c.name, amount: amt / 100 });
    d.amount -= amt;
    c.amount -= amt;
    if (d.amount === 0) i++;
    if (c.amount === 0) j++;
  }
  return transfers;
};

const fmt = (n: number) => `¥${n.toFixed(2)}`;

const SAMPLE_PEOPLE = `张三
李四
王五
赵六`;
const SAMPLE_PAYMENTS = `张三:400
李四:0
王五:0
赵六:0`;

const AaSplitterTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, copy } = useToast();
  const [peopleText, setPeopleText] = useState<string>(SAMPLE_PEOPLE);
  const [amountText, setAmountText] = useState<string>('400');
  const [paymentsText, setPaymentsText] = useState<string>(SAMPLE_PAYMENTS);

  const people = useMemo(() => parseParticipants(peopleText), [peopleText]);
  const amount = Math.max(0, Number(amountText) || 0);
  const owed = useMemo(() => splitAmount(people, amount), [people, amount]);
  const payments = useMemo(() => parsePayments(paymentsText), [paymentsText]);
  const hasPayments = useMemo(() => Array.from(payments.values()).some((v) => v !== 0), [payments]);

  const net = useMemo(() => {
    const map = new Map<string, number>();
    people.forEach((p) => {
      const paidCents = Math.round((payments.get(p.name) ?? 0) * 100);
      const owedCents = Math.round((owed.get(p.name) ?? 0) * 100);
      map.set(p.name, paidCents - owedCents);
    });
    return map;
  }, [people, payments, owed]);

  const transfers = useMemo(() => (hasPayments ? minimizeTransfers(net) : []), [hasPayments, net]);

  const summary = useMemo(() => {
    const lines = [
      `${tr('总金额')}：${fmt(amount)} · ${people.length} ${tr('人')}`,
      ...people.map((p) => `${p.name}：${tr('应付')} ${fmt(owed.get(p.name) ?? 0)}`),
    ];
    if (hasPayments) {
      lines.push('', `${tr('最少转账方案')}（${transfers.length} ${tr('笔')}）：`);
      if (!transfers.length) lines.push(tr('无需转账，账目已结清'));
      else transfers.forEach((t) => lines.push(`${t.from} → ${t.to}：${fmt(t.amount)}`));
    }
    return lines.join('\n');
  }, [amount, hasPayments, owed, people, transfers, tr]);

  const inputClass = 'w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/60 px-3 py-1.5 text-sm text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none';
  const ghostButton = 'flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800';

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('AA 分摊与最少转账')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('按人数或权重精确分摊到分，填入已付款记录后自动算出最少转账笔数与金额，避免反复互相转账。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('参与人（每行一人，可加权重如「张三:2」）')}</label>
            <textarea value={peopleText} onChange={(e) => setPeopleText(e.target.value)} spellCheck={false} className="min-h-48 w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 p-3 font-mono text-xs leading-relaxed text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none" />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('总金额（元）')}</label>
            <input type="number" min={0} step={0.01} value={amountText} onChange={(e) => setAmountText(e.target.value)} className={inputClass} />
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200 mt-2">{tr('已付款记录（可选，每行「姓名:金额」）')}</label>
            <textarea value={paymentsText} onChange={(e) => setPaymentsText(e.target.value)} spellCheck={false} className="min-h-32 w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 p-3 font-mono text-xs leading-relaxed text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none" />
            <p className="text-xs text-gray-400">{tr('留空或全为 0 时只显示应付金额，填写后给出最少转账方案')}</p>
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('结算结果')}</label>
              <button type="button" onClick={() => copy(summary, tr('已复制'), tr('复制失败'))} className={ghostButton}>{tr('复制')}</button>
            </div>
            <div className="min-h-48 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 p-3 text-xs text-gray-700 dark:text-gray-200 whitespace-pre-wrap font-mono leading-relaxed">
              {summary}
            </div>
          </div>
        </div>

        {hasPayments && transfers.length > 0 && (
          <div className="mt-5 border-t border-gray-200 dark:border-gray-700/50 pt-4">
            <p className="text-xs font-semibold text-gray-700 dark:text-gray-200 mb-2">{tr('转账明细')}</p>
            <div className="flex flex-wrap gap-2">
              {transfers.map((t, i) => (
                <span key={i} className="rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
                  {t.from} → {t.to} · {fmt(t.amount)}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AaSplitterTool;
