import React, { useCallback, useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type RuleId = 'phone' | 'idcard' | 'bank' | 'email' | 'ip' | 'name';

interface MaskRule {
  id: RuleId;
  label: string;
  hint: string;
  regex: RegExp;
  mask: (args: unknown[]) => string;
}

const RULES: MaskRule[] = [
  {
    id: 'phone',
    label: '手机号',
    hint: '138****8888',
    regex: /(?<!\d)(1[3-9]\d)(\d{4})(\d{4})(?!\d)/g,
    mask: (args) => `${args[1]}****${args[3]}`,
  },
  {
    id: 'idcard',
    label: '身份证号',
    hint: '110101********1234',
    regex: /(?<!\d)(\d{6})(\d{8})(\d{3}[\dXx])(?!\d)/g,
    mask: (args) => `${args[1]}********${args[3]}`,
  },
  {
    id: 'bank',
    label: '银行卡号',
    hint: '**** **** **** 1234',
    regex: /(?<!\d)(\d{4})\d{8,11}(\d{4})(?!\d)/g,
    mask: (args) => `**** **** **** ${args[2]}`,
  },
  {
    id: 'email',
    label: '邮箱',
    hint: 'a***@example.com',
    regex: /\b([A-Za-z0-9._%+-])([A-Za-z0-9._%+-]*)(@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g,
    mask: (args) => `${args[1]}***${args[3]}`,
  },
  {
    id: 'ip',
    label: 'IPv4 地址',
    hint: '192.168.*.*',
    regex: /(?<!\d)(\d{1,3}\.\d{1,3})\.\d{1,3}\.\d{1,3}(?!\d)/g,
    mask: (args) => `${args[1]}.*.*`,
  },
  {
    id: 'name',
    label: '中文姓名（示例文本）',
    hint: '张*、李**',
    regex: /([\u4e00-\u9fa5]{1,2})[\u4e00-\u9fa5]([\u4e00-\u9fa5]?)/g,
    mask: (args) => `${args[1]}*${args[2]}`,
  },
];

const SAMPLE = '联系人：张三，手机 13812345678，身份证 110101199003071234，邮箱 zhangsan@example.com，IP 192.168.1.108，银行卡 6222021234567890123。';

const applyRules = (text: string, enabled: Set<RuleId>, customPattern: string, customReplace: string): { result: string; hits: Record<string, number> } => {
  let result = text;
  const hits: Record<string, number> = {};

  for (const rule of RULES) {
    if (!enabled.has(rule.id)) continue;
    const regex = new RegExp(rule.regex.source, rule.regex.flags);
    let count = 0;
    result = result.replace(regex, (...args: unknown[]) => {
      count += 1;
      return rule.mask(args);
    });
    hits[rule.id] = count;
  }

  if (customPattern.trim()) {
    try {
      const regex = new RegExp(customPattern, customPattern.includes('g') ? '' : 'g');
      let count = 0;
      result = result.replace(regex, () => { count += 1; return customReplace; });
      hits.custom = count;
    } catch {
      hits.custom = -1;
    }
  }

  return { result, hits };
};

const TextMaskerTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, copy } = useToast();
  const [text, setText] = useState<string>('');
  const [enabled, setEnabled] = useState<Set<RuleId>>(new Set(['phone', 'idcard', 'bank', 'email', 'ip']));
  const [customPattern, setCustomPattern] = useState<string>('');
  const [customReplace, setCustomReplace] = useState<string>('***');

  const { result, hits } = useMemo(
    () => applyRules(text, enabled, customPattern, customReplace),
    [text, enabled, customPattern, customReplace],
  );
  const totalHits = useMemo(() => Object.values(hits).reduce((sum, n) => sum + Math.max(0, n), 0), [hits]);
  const regexError = hits.custom === -1;

  const toggleRule = useCallback((id: RuleId) => {
    setEnabled((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleDownload = useCallback(() => {
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'masked.txt';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [result]);

  const ghostButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors';

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('文本脱敏器')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('一键打码手机号、身份证、银行卡、邮箱与 IP，本地处理，发群聊或贴日志前先脱敏。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setText(SAMPLE)} className={ghostButtonClass}>
              <span className="material-symbols-outlined text-base">lightbulb</span>
              {tr('填入示例')}
            </button>
            <button type="button" onClick={() => setText('')} disabled={!text} className={ghostButtonClass}>
              <span className="material-symbols-outlined text-base">delete</span>
              {tr('清空')}
            </button>
          </div>
          <span className="text-xs text-gray-400 dark:text-gray-500">{tr('共脱敏 {n} 处', { n: totalHits })}</span>
        </div>

        <div className="p-4 sm:p-6 flex flex-col gap-5">
          <div className="flex flex-wrap gap-2">
            {RULES.map((rule) => (
              <button
                key={rule.id}
                type="button"
                onClick={() => toggleRule(rule.id)}
                className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${enabled.has(rule.id) ? 'border-primary/60 bg-primary/10 text-primary' : 'border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
              >
                <span className="material-symbols-outlined text-base">{enabled.has(rule.id) ? 'check_box' : 'check_box_outline_blank'}</span>
                <span>{tr(rule.label)}</span>
                <span className="font-mono opacity-70">{rule.hint}</span>
                {hits[rule.id] ? <span className="rounded bg-primary px-1.5 text-[11px] text-white">{hits[rule.id]}</span> : null}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/30 p-3">
            <div className="flex flex-col gap-1 flex-1 min-w-[180px]">
              <label className="text-xs text-gray-500 dark:text-gray-400">{tr('自定义正则（可选）')}</label>
              <input
                type="text"
                value={customPattern}
                onChange={(e) => setCustomPattern(e.target.value)}
                placeholder={tr('例如 \\d{4}-\\d{4}')}
                className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/50 px-3 py-1.5 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            <div className="flex flex-col gap-1 w-32">
              <label className="text-xs text-gray-500 dark:text-gray-400">{tr('替换为')}</label>
              <input
                type="text"
                value={customReplace}
                onChange={(e) => setCustomReplace(e.target.value)}
                className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/50 px-3 py-1.5 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            {regexError && <span className="text-xs text-red-500">{tr('正则表达式语法有误')}</span>}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="flex flex-col gap-2">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">{tr('原始文本')}</h3>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={tr('粘贴需要脱敏的文本...')}
                spellCheck={false}
                className="min-h-[320px] flex-1 resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 p-4 text-sm leading-relaxed font-mono text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-gray-900 dark:text-white">{tr('脱敏结果')}</h3>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => void copy(result, tr('已复制到剪贴板!'), tr('复制失败'))} disabled={!result} className={ghostButtonClass}>
                    <span className="material-symbols-outlined text-base">content_copy</span>
                    {tr('复制')}
                  </button>
                  <button type="button" onClick={handleDownload} disabled={!result} className={ghostButtonClass}>
                    <span className="material-symbols-outlined text-base">download</span>
                    {tr('下载')}
                  </button>
                </div>
              </div>
              <textarea
                readOnly
                value={result}
                className="min-h-[320px] flex-1 resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/30 p-4 text-sm leading-relaxed font-mono text-gray-900 dark:text-gray-100 focus:outline-0"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TextMaskerTool;
