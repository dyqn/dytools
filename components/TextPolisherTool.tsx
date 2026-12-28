import React, { useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type RuleId = 'invisible' | 'spacing' | 'punctuation' | 'whitespace' | 'typos';

interface PolishOptions {
  invisible: boolean;
  spacing: boolean;
  punctuation: boolean;
  whitespace: boolean;
  typos: boolean;
}

const CJK = '\\u4e00-\\u9fa5\\u3400-\\u4dbf';

const TYPO_MAP: [RegExp, string][] = [
  [/按装/g, '安装'],
  [/登陆(?!页|器)/g, '登录'],
  [/帐号/g, '账号'],
  [/做为/g, '作为'],
  [/即然/g, '既然'],
  [/必须需/g, '必须'],
  [/的的/g, '的'],
  [/了了/g, '了'],
  [/在在/g, '在'],
  [/是是/g, '是'],
  [/([\u4e00-\u9fa5])\1{2,}(?=[\u4e00-\u9fa5])/g, '$1$1'],
];

const applyRule = (text: string, id: RuleId): string => {
  switch (id) {
    case 'invisible':
      return text.replace(/[\u200B-\u200D\uFEFF\u2060\u00AD\u034F\u180E]/g, '');
    case 'spacing':
      return text
        .replace(new RegExp(`([${CJK}])([A-Za-z0-9])`, 'g'), '$1 $2')
        .replace(new RegExp(`([A-Za-z0-9])([${CJK}])`, 'g'), '$1 $2');
    case 'punctuation':
      return text
        .replace(new RegExp(`([${CJK}])\\s*,\\s*([${CJK}])`, 'g'), '$1，$2')
        .replace(new RegExp(`([${CJK}])\\s*:\\s*([${CJK}])`, 'g'), '$1：$2')
        .replace(new RegExp(`([${CJK}])\\s*;\\s*([${CJK}])`, 'g'), '$1；$2')
        .replace(new RegExp(`([${CJK}])\\s*\\?+`, 'g'), '$1？')
        .replace(new RegExp(`([${CJK}])\\s*!+`, 'g'), '$1！')
        .replace(/([A-Za-z0-9])([,;])([A-Za-z])/g, '$1$2 $3')
        .replace(/([，。！？；：、])\1{1,}/g, '$1')
        .replace(/\.{4,}/g, '...');
    case 'whitespace':
      return text
        .replace(/[\u3000\u00a0]/g, ' ')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/\n{4,}/g, '\n\n\n');
    case 'typos':
      return TYPO_MAP.reduce((acc, [re, rep]) => acc.replace(re, rep), text);
  }
};

const RULE_ORDER: RuleId[] = ['invisible', 'spacing', 'punctuation', 'whitespace', 'typos'];

const polishText = (input: string, options: PolishOptions) => {
  let current = input;
  const hits: Record<RuleId, number> = { invisible: 0, spacing: 0, punctuation: 0, whitespace: 0, typos: 0 };
  for (const id of RULE_ORDER) {
    if (!options[id]) continue;
    const next = applyRule(current, id);
    if (next !== current) hits[id] += 1;
    current = next;
  }
  return { result: current, hits };
};

const SAMPLE = `你好,我是小明。这个工具可以帮你整理文章里的排版问题...
  比如中英文混排:AI工具很好用,但要注意标点规范!!
另外　文本里可能藏着\u200B零宽字符和多余空格，点击「一键润色」就能清理干净。。。
联系方式：zhangsan@example.com，电话13812345678。`;

const TextPolisherTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, show, copy } = useToast();
  const [input, setInput] = useState<string>(SAMPLE);
  const [options, setOptions] = useState<PolishOptions>({
    invisible: true,
    spacing: true,
    punctuation: true,
    whitespace: true,
    typos: false,
  });

  const { result, hits } = useMemo(() => polishText(input, options), [input, options]);
  const changed = result !== input;
  const changedLines = useMemo(() => {
    const a = input.split('\n');
    const b = result.split('\n');
    let n = 0;
    for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) n++;
    return n;
  }, [input, result]);

  const toggle = (id: RuleId) => setOptions((prev) => ({ ...prev, [id]: !prev[id] }));

  const download = () => {
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'polished.txt';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const ghostButton = 'flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors';
  const ruleInfo: { id: RuleId; label: string; desc: string }[] = [
    { id: 'invisible', label: tr('清理零宽字符'), desc: tr('移除不可见的 BOM、零宽空格与控制符') },
    { id: 'spacing', label: tr('中英文混排空格'), desc: tr('在中文与英文/数字之间自动补一个空格') },
    { id: 'punctuation', label: tr('标点规范化'), desc: tr('中文语境标点转全角、英文标点后补空格、折叠重复标点') },
    { id: 'whitespace', label: tr('空白与空行规整'), desc: tr('合并多余空格、清除行尾空格与过多空行') },
    { id: 'typos', label: tr('常见错别字与叠字'), desc: tr('修正「帐号/登陆/按装」等常见误写与重复字') },
  ];

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('文本润色与排版规范化')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('按确定性规则统一中英文空格、标点、空白与常见错别字，实时预览改动，文本不上传。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-200 dark:border-gray-700/50">
          <div className="flex flex-wrap gap-2">
            {ruleInfo.map((rule) => (
              <button
                key={rule.id}
                type="button"
                onClick={() => toggle(rule.id)}
                title={rule.desc}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors ${options[rule.id] ? 'border-primary/40 bg-primary/10 text-primary' : 'border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400'}`}
              >
                <span className={`material-symbols-outlined text-sm ${options[rule.id] ? '' : 'opacity-40'}`}>{options[rule.id] ? 'check_box' : 'check_box_outline_blank'}</span>
                {rule.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => copy(result, tr('已复制'), tr('复制失败'))} disabled={!changed} className={ghostButton}>{tr('复制结果')}</button>
            <button type="button" onClick={download} disabled={!changed} className={ghostButton + ' !bg-primary !text-white !border-primary'}>
              <span className="material-symbols-outlined text-base">download</span>{tr('下载 TXT')}
            </button>
          </div>
        </div>

        <div className="grid gap-5 pt-5 lg:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('原始文本')} · {input.length} {tr('字符')}</label>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              spellCheck={false}
              placeholder={tr('粘贴需要润色的文本...')}
              className="min-h-80 w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 p-3 text-sm leading-relaxed text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('润色结果')} · {result.length} {tr('字符')}</label>
            <textarea
              value={result}
              readOnly
              spellCheck={false}
              className="min-h-80 w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 p-3 text-sm leading-relaxed text-gray-900 dark:text-gray-100 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-gray-200 dark:border-gray-700/50 pt-4 text-xs text-gray-500 dark:text-gray-400">
          <span>{changed ? tr('已改动 {n} 行', { n: changedLines }) : tr('暂无改动')}</span>
          <span>{tr('字符变化')}：{result.length - input.length > 0 ? '+' : ''}{result.length - input.length}</span>
          <span>{tr('规则预览全部在浏览器本地完成，不会调用大模型或上传文本')}</span>
        </div>
      </div>
    </div>
  );
};

export default TextPolisherTool;
