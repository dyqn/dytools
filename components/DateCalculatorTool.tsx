import React, { useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';

type Mode = 'diff' | 'workdays' | 'age';

const parseDate = (value: string): Date | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (date.getFullYear() !== Number(match[1]) || date.getMonth() !== Number(match[2]) - 1 || date.getDate() !== Number(match[3])) return null;
  return date;
};

const toISO = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const DAY_MS = 24 * 60 * 60 * 1000;
const dayDiff = (a: Date, b: Date): number => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / DAY_MS);

const countWorkdays = (start: Date, end: Date, holidays: Set<string>, workWeekends: Set<string>): number => {
  const from = start <= end ? start : end;
  const to = start <= end ? end : start;
  let count = 0;
  const current = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  while (current <= to) {
    const iso = toISO(current);
    const day = current.getDay();
    const isWeekend = day === 0 || day === 6;
    if (workWeekends.has(iso) || (!isWeekend && !holidays.has(iso))) count += 1;
    current.setDate(current.getDate() + 1);
  }
  return count;
};

const ZODIAC = ['猴', '鸡', '狗', '猪', '鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊'];
const getZodiac = (year: number): string => ZODIAC[((year - 1900) % 12 + 12) % 12];

const getConstellation = (month: number, day: number): string => {
  const boundaries: [number, number, string][] = [
    [1, 20, '水瓶座'], [2, 19, '双鱼座'], [3, 21, '白羊座'], [4, 20, '金牛座'],
    [5, 21, '双子座'], [6, 22, '巨蟹座'], [7, 23, '狮子座'], [8, 23, '处女座'],
    [9, 23, '天秤座'], [10, 24, '天蝎座'], [11, 23, '射手座'], [12, 22, '摩羯座'],
  ];
  let name = '摩羯座';
  for (const [m, d, sign] of boundaries) {
    if (month === m && day >= d) name = sign;
    else if (month > m) name = sign;
  }
  return name;
};

const DateCalculatorTool: React.FC = () => {
  const tr = useTr();
  const today = useMemo(() => new Date(), []);
  const [mode, setMode] = useState<Mode>('diff');
  const [startText, setStartText] = useState<string>(toISO(today));
  const [endText, setEndText] = useState<string>(toISO(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 30)));
  const [holidayText, setHolidayText] = useState<string>('');
  const [birthText, setBirthText] = useState<string>('1995-06-15');

  const start = parseDate(startText);
  const end = parseDate(endText);
  const birth = parseDate(birthText);

  const holidays = useMemo(() => new Set(holidayText.split(/[,，\s]+/).filter(Boolean)), [holidayText]);

  const diffStats = useMemo(() => {
    if (!start || !end) return null;
    const days = dayDiff(start, end);
    let months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
    const anchor = new Date(start.getFullYear(), start.getMonth() + months, start.getDate());
    if (anchor > end) months -= 1;
    return {
      days,
      absDays: Math.abs(days),
      weeks: Math.abs(days) / 7,
      months: Math.abs(months),
      hours: Math.abs(days) * 24,
      workdays: countWorkdays(start, end, holidays, new Set()),
    };
  }, [start, end, holidays]);

  const ageStats = useMemo(() => {
    if (!birth) return null;
    let years = today.getFullYear() - birth.getFullYear();
    let months = today.getMonth() - birth.getMonth();
    let days = today.getDate() - birth.getDate();
    if (days < 0) { months -= 1; days += new Date(today.getFullYear(), today.getMonth(), 0).getDate(); }
    if (months < 0) { years -= 1; months += 12; }
    const nextBirthday = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());
    if (nextBirthday < new Date(today.getFullYear(), today.getMonth(), today.getDate())) nextBirthday.setFullYear(nextBirthday.getFullYear() + 1);
    return {
      years: Math.max(0, years),
      months: Math.max(0, months),
      days: Math.max(0, days),
      virtualAge: today.getFullYear() - birth.getFullYear() + 1,
      livedDays: dayDiff(birth, today),
      daysToBirthday: dayDiff(today, nextBirthday),
      zodiac: getZodiac(birth.getFullYear()),
      constellation: getConstellation(birth.getMonth() + 1, birth.getDate()),
    };
  }, [birth, today]);

  const tabButtonClass = (active: boolean) => `px-4 py-2 text-sm font-medium rounded-lg transition-colors ${active ? 'bg-primary text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`;
  const inputClass = 'w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary';
  const cardClass = 'rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/30 p-3 flex flex-col gap-1';

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-4xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('日期计算器')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('计算日期间隔、工作日、倒计时与周岁年龄，支持自定义排除节假日。')}</p>
      </div>

      <div className="w-full max-w-4xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
        <div className="flex flex-wrap items-center gap-1 border-b border-gray-200 dark:border-gray-700/50 p-4">
          <div className="flex items-center gap-1 rounded-lg bg-gray-100 dark:bg-gray-900/60 p-1">
            <button type="button" onClick={() => setMode('diff')} className={tabButtonClass(mode === 'diff')}>{tr('日期间隔 / 倒计时')}</button>
            <button type="button" onClick={() => setMode('workdays')} className={tabButtonClass(mode === 'workdays')}>{tr('工作日计算')}</button>
            <button type="button" onClick={() => setMode('age')} className={tabButtonClass(mode === 'age')}>{tr('周岁与生日')}</button>
          </div>
        </div>

        <div className="p-4 sm:p-6 flex flex-col gap-5">
          {mode !== 'age' ? (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-gray-500 dark:text-gray-400">{tr('开始日期')}</label>
                  <input type="date" value={startText} onChange={(e) => setStartText(e.target.value)} className={inputClass} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-gray-500 dark:text-gray-400">{tr('结束日期')}</label>
                  <input type="date" value={endText} onChange={(e) => setEndText(e.target.value)} className={inputClass} />
                </div>
              </div>
              {mode === 'workdays' && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-gray-500 dark:text-gray-400">{tr('额外排除的节假日（YYYY-MM-DD，逗号分隔）')}</label>
                  <input type="text" value={holidayText} onChange={(e) => setHolidayText(e.target.value)} placeholder="2026-01-01, 2026-10-01" className={inputClass} />
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-500 dark:text-gray-400">{tr('出生日期')}</label>
              <input type="date" value={birthText} onChange={(e) => setBirthText(e.target.value)} className={inputClass} />
            </div>
          )}

          {mode !== 'age' && (
            diffStats ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className={cardClass}>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{tr('相差天数')}</span>
                  <span className="text-2xl font-semibold text-primary">{diffStats.absDays}</span>
                </div>
                <div className={cardClass}>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{tr('相差周数')}</span>
                  <span className="text-2xl font-semibold text-gray-900 dark:text-white">{diffStats.weeks.toFixed(1)}</span>
                </div>
                <div className={cardClass}>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{tr('相差小时')}</span>
                  <span className="text-2xl font-semibold text-gray-900 dark:text-white">{diffStats.hours}</span>
                </div>
                <div className={cardClass}>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{tr('整月数')}</span>
                  <span className="text-2xl font-semibold text-gray-900 dark:text-white">{diffStats.months}</span>
                </div>
                <div className={cardClass}>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{tr('工作日（仅排除周末）')}</span>
                  <span className="text-2xl font-semibold text-gray-900 dark:text-white">{diffStats.workdays}</span>
                </div>
                <div className={cardClass}>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{tr('方向')}</span>
                  <span className="text-lg font-semibold text-gray-900 dark:text-white">
                    {diffStats.days === 0 ? tr('同一天') : diffStats.days > 0 ? tr('结束晚于开始') : tr('结束早于开始')}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-red-500">{tr('请输入有效的日期')}</p>
            )
          )}

          {mode === 'age' && (
            ageStats ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className={cardClass}>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{tr('周岁')}</span>
                  <span className="text-2xl font-semibold text-primary">{ageStats.years} {tr('岁')}</span>
                  <span className="text-xs text-gray-400">{ageStats.months} {tr('个月')} {ageStats.days} {tr('天')}</span>
                </div>
                <div className={cardClass}>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{tr('虚岁')}</span>
                  <span className="text-2xl font-semibold text-gray-900 dark:text-white">{ageStats.virtualAge}</span>
                </div>
                <div className={cardClass}>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{tr('已出生天数')}</span>
                  <span className="text-2xl font-semibold text-gray-900 dark:text-white">{ageStats.livedDays}</span>
                </div>
                <div className={cardClass}>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{tr('距下次生日')}</span>
                  <span className="text-2xl font-semibold text-gray-900 dark:text-white">{ageStats.daysToBirthday} {tr('天')}</span>
                </div>
                <div className={cardClass}>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{tr('生肖')}</span>
                  <span className="text-xl font-semibold text-gray-900 dark:text-white">{ageStats.zodiac}</span>
                </div>
                <div className={cardClass}>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{tr('星座')}</span>
                  <span className="text-xl font-semibold text-gray-900 dark:text-white">{ageStats.constellation}</span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-red-500">{tr('请输入有效的出生日期')}</p>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default DateCalculatorTool;
