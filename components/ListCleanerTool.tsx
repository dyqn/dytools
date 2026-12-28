import React, { useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type RuleId = 'all' | 'phone' | 'email' | 'url' | 'idcard' | 'ipv4';
type SortMode = 'none' | 'asc' | 'desc';
type OutputSep = '\n' | ',' | ';' | '\t' | ' ';

const ID_WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
const ID_CHECK = '10X98765432';

const isValidByRule = (v: string, rule: RuleId): boolean => {
  switch (rule) {
    case 'all': return true;
    case 'phone': return /^1[3-9]\d{9}$/.test(v);
    case 'email': return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    case 'url':
      try { return /^https?:\/\//i.test(v) && Boolean(new URL(v).hostname); } catch { return false; }
    case 'idcard': {
      if (!/^\d{17}[\dXx]$/.test(v)) return false;
      const sum = ID_WEIGHTS.reduce((acc, w, i) => acc + Number(v[i]) * w, 0);
      return ID_CHECK[sum % 11] === v[17].toUpperCase();
    }
    case 'ipv4':
      return v.split('.').length === 4 && v.split('.').every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255);
  }
};

interface CleanResult {
  items: string[];
  valid: string[];
  invalid: string[];
  duplicates: string[];
  removedBlank: number;
}

const cleanList = (
  raw: string,
  splitBy: string,
  rule: RuleId,
  dedupe: boolean,
  caseSensitive: boolean,
  onlyValid: boolean,
  sort: SortMode,
): CleanResult => {
  const sep = splitBy === '\\t' ? '\t' : splitBy === '\\n' ? '\n' : splitBy;
  const parts = sep === 'newline' ? raw.replace(/\r\n?/g, '\n').split('\n') : raw.split(sep);
  let items = parts.map((s) => s.trim());
  const removedBlank = items.filter((s) => s === '').length;
  items = items.filter((s) => s !== '');
  const seen = new Set<string>();
  const duplicates: string[] = [];
  if (dedupe) {
    items = items.filter((s) => {
      const key = caseSensitive ? s : s.toLowerCase();
      if (seen.has(key)) { duplicates.push(s); return false; }
      seen.add(key);
      return true;
    });
  }
  const valid = items.filter((s) => isValidByRule(s, rule));
  const invalid = items.filter((s) => !isValidByRule(s, rule));
  items = onlyValid ? valid : items;
  if (sort !== 'none') {
    items = [...items].sort((a, b) => (sort === 'asc' ? a.localeCompare(b, 'zh') : b.localeCompare(a, 'zh')));
  }
  return { items, valid, invalid, duplicates, removedBlank };
};

const SAMPLE = `13812345678
13812345678
  13900001111
12345
zhangsan@example.com
 
18688889999`;

const ListCleanerTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, copy } = useToast();
  const [input, setInput] = useState<string>(SAMPLE);
  const [splitBy, setSplitBy] = useState<string>('newline');
  const [rule, setRule] = useState<RuleId>('phone');
  const [dedupe, setDedupe] = useState<boolean>(true);
  const [caseSensitive, setCaseSensitive] = useState<boolean>(false);
  const [onlyValid, setOnlyValid] = useState<boolean>(true);
  const [sort, setSort] = useState<SortMode>('none');
  const [outSep, setOutSep] = useState<OutputSep>('\n');

  const cleaned = useMemo(() => cleanList(input, splitBy, rule, dedupe, caseSensitive, onlyValid, sort), [input, splitBy, rule, dedupe, caseSensitive, onlyValid, sort]);
  const output = cleaned.items.join(outSep);

  const download = () => {
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cleaned-list.txt';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const inputClass = 'rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/60 px-3 py-1.5 text-xs text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none';
  const ghostButton = 'flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors';
  const ruleLabels: { id: RuleId; label: string }[] = [
    { id: 'all', label: tr('不校验') },
    { id: 'phone', label: tr('手机号') },
    { id: 'email', label: tr('邮箱') },
    { id: 'url', label: tr('网址') },
    { id: 'idcard', label: tr('身份证号') },
    { id: 'ipv4', label: tr('IPv4') },
  ];

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('列表清洗与格式校验')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('从 Excel 或聊天记录复制一列数据，一键去空、去重、校验手机号/邮箱/网址/身份证并按需导出，本地处理。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-gray-200 dark:border-gray-700/50">
          {ruleLabels.map((r) => (
            <button key={r.id} type="button" onClick={() => setRule(r.id)} className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${rule === r.id ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-900/60 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800'}`}>
              {r.label}
            </button>
          ))}
        </div>

        <div className="grid gap-5 pt-5 lg:grid-cols-2">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('原始列表')}</label>
              <button type="button" onClick={() => setInput('')} className="text-xs text-gray-400 hover:text-red-500">{tr('清空')}</button>
            </div>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              spellCheck={false}
              placeholder={tr('每行一项，或按自定义分隔符拆分...')}
              className="min-h-72 w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 p-3 font-mono text-xs leading-relaxed text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('清洗结果')} · {cleaned.items.length} {tr('项')}</label>
              <div className="flex gap-2">
                <button type="button" onClick={() => copy(output, tr('已复制'), tr('复制失败'))} className={ghostButton}>{tr('复制')}</button>
                <button type="button" onClick={download} className={ghostButton}><span className="material-symbols-outlined text-base">download</span>{tr('下载')}</button>
              </div>
            </div>
            <textarea
              value={output}
              readOnly
              spellCheck={false}
              className="min-h-72 w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 p-3 font-mono text-xs leading-relaxed text-gray-900 dark:text-gray-100 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-4 border-t border-gray-200 dark:border-gray-700/50 pt-4">
          <label className="flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-300">
            {tr('输入分隔符')}
            <select value={splitBy} onChange={(e) => setSplitBy(e.target.value)} className={inputClass}>
              <option value="newline">{tr('换行')}</option>
              <option value=",">{tr('逗号')}</option>
              <option value=";">{tr('分号')}</option>
              <option value="\\t">Tab</option>
              <option value=" ">{tr('空格')}</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-300">
            {tr('输出分隔符')}
            <select value={outSep} onChange={(e) => setOutSep(e.target.value as OutputSep)} className={inputClass}>
              <option value={'\n'}>{tr('换行')}</option>
              <option value={','}>{tr('逗号')}</option>
              <option value={';'}>{tr('分号')}</option>
              <option value={'\t'}>Tab</option>
              <option value={' '}>{tr('空格')}</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-300">
            {tr('排序')}
            <select value={sort} onChange={(e) => setSort(e.target.value as SortMode)} className={inputClass}>
              <option value="none">{tr('保持原序')}</option>
              <option value="asc">{tr('升序')}</option>
              <option value="desc">{tr('降序')}</option>
            </select>
          </label>
          <div className="flex flex-wrap gap-3 pb-1">
            <label className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300 cursor-pointer"><input type="checkbox" checked={dedupe} onChange={(e) => setDedupe(e.target.checked)} className="accent-primary" />{tr('去重')}</label>
            <label className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300 cursor-pointer"><input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} className="accent-primary" />{tr('区分大小写')}</label>
            <label className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300 cursor-pointer"><input type="checkbox" checked={onlyValid} onChange={(e) => setOnlyValid(e.target.checked)} className="accent-primary" />{tr('仅保留有效项')}</label>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 border-t border-gray-200 dark:border-gray-700/50 pt-4 text-xs text-gray-500 dark:text-gray-400">
          <span>{tr('原始非空')}：{cleaned.valid.length + cleaned.invalid.length}</span>
          <span>{tr('有效')}：{cleaned.valid.length}</span>
          <span>{tr('无效')}：{cleaned.invalid.length}</span>
          <span>{tr('重复移除')}：{cleaned.duplicates.length}</span>
          <span>{tr('空行移除')}：{cleaned.removedBlank}</span>
        </div>
        {cleaned.invalid.length > 0 && rule !== 'all' && (
          <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">{tr('无效项')}：{cleaned.invalid.slice(0, 10).join('、')}{cleaned.invalid.length > 10 ? ' ...' : ''}</p>
        )}
      </div>
    </div>
  );
};

export default ListCleanerTool;
