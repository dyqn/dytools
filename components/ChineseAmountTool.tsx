import React, { useCallback, useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

const DIGITS = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'];
const UNITS = ['', '拾', '佰', '仟'];
const SECTION_UNITS = ['', '万', '亿', '兆', '京'];

const CN_DIGIT_MAP: Record<string, number> = {
  '零': 0, '〇': 0, '○': 0, '壹': 1, '贰': 2, '貳': 2, '两': 2, '叁': 3, '參': 3,
  '肆': 4, '伍': 5, '陆': 6, '陸': 6, '柒': 7, '捌': 8, '玖': 9,
  '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9,
};
const CN_UNIT_MAP: Record<string, number> = { '拾': 10, '十': 10, '佰': 100, '百': 100, '仟': 1000, '千': 1000 };
const CN_SECTION_MAP: Record<string, number> = { '万': 1e4, '亿': 1e8, '兆': 1e12, '京': 1e16 };

const sectionToChinese = (section: string): string => {
  let result = '';
  let zeroCount = 0;
  const len = section.length;
  for (let i = 0; i < len; i++) {
    const digit = Number(section[i]);
    const unit = UNITS[len - 1 - i];
    if (digit === 0) {
      if (result) zeroCount += 1;
    } else {
      if (zeroCount > 0) result += '零';
      zeroCount = 0;
      result += DIGITS[digit] + unit;
    }
  }
  return result;
};

/** 将非负整数字符串转换为中文大写，正确处理中间与末尾的零 */
const integerToChinese = (intStr: string): string => {
  if (Number(intStr) === 0) return '零';
  const sections: string[] = [];
  for (let end = intStr.length; end > 0; end -= 4) {
    sections.unshift(intStr.slice(Math.max(0, end - 4), end));
  }
  let result = '';
  for (let i = 0; i < sections.length; i++) {
    const sec = sections[i];
    const sectionUnit = SECTION_UNITS[sections.length - 1 - i] ?? '';
    if (Number(sec) === 0) continue;
    if (i > 0 && sec[0] === '0' && !result.endsWith('零')) result += '零';
    result += sectionToChinese(sec) + sectionUnit;
  }
  return result;
};

export const amountToChinese = (input: string, options: { prefix?: boolean; yuan?: '元' | '圆' } = {}): string => {
  const cleaned = input.trim().replace(/[,，\s]/g, '');
  if (!cleaned) return '';
  if (!/^-?\d+(\.\d{0,2})?$/.test(cleaned)) return 'INVALID';
  const negative = cleaned.startsWith('-');
  const [rawInt, rawDec = ''] = cleaned.replace(/^-/, '').split('.');
  const jiao = rawDec[0] ? Number(rawDec[0]) : 0;
  const fen = rawDec[1] ? Number(rawDec[1]) : 0;

  const yuanChar = options.yuan ?? '元';
  let body = integerToChinese(rawInt.replace(/^0+(?=\d)/, '')) + yuanChar;
  if (jiao === 0 && fen === 0) {
    body += '整';
  } else if (jiao > 0 && fen > 0) {
    body += `${DIGITS[jiao]}角${DIGITS[fen]}分`;
  } else if (jiao > 0) {
    body += `${DIGITS[jiao]}角`;
  } else {
    body += `零${DIGITS[fen]}分`;
  }
  return `${negative ? '负' : ''}${options.prefix ? '人民币' : ''}${body}`;
};

const parseIntegerSection = (text: string): number => {
  let total = 0;
  let section = 0;
  let digit = 0;
  for (const ch of text) {
    if (ch in CN_DIGIT_MAP) {
      digit = CN_DIGIT_MAP[ch];
    } else if (ch in CN_UNIT_MAP) {
      section += (digit || 1) * CN_UNIT_MAP[ch];
      digit = 0;
    } else if (ch in CN_SECTION_MAP) {
      section = (section + digit) * CN_SECTION_MAP[ch];
      total += section;
      section = 0;
      digit = 0;
    }
  }
  return total + section + digit;
};

export const chineseToAmount = (input: string): string => {
  const cleaned = input.trim()
    .replace(/^(人民币|RMB|CNY)/i, '')
    .replace(/[整正.,，\s]/g, '');
  if (!cleaned) return '';
  const negative = cleaned.startsWith('负');
  const body = negative ? cleaned.slice(1) : cleaned;
  const yuanIndex = body.search(/[元圆]/);
  const intPart = yuanIndex >= 0 ? body.slice(0, yuanIndex) : body;
  const decPart = yuanIndex >= 0 ? body.slice(yuanIndex + 1) : '';
  const integer = parseIntegerSection(intPart || '零');
  let jiao = 0;
  let fen = 0;
  const jiaoIndex = decPart.indexOf('角');
  const fenIndex = decPart.indexOf('分');
  if (jiaoIndex >= 0 && decPart[jiaoIndex - 1] in CN_DIGIT_MAP) jiao = CN_DIGIT_MAP[decPart[jiaoIndex - 1]];
  if (fenIndex >= 0 && decPart[fenIndex - 1] in CN_DIGIT_MAP) fen = CN_DIGIT_MAP[decPart[fenIndex - 1]];
  const value = integer + jiao / 10 + fen / 100;
  if (!Number.isFinite(value)) return 'INVALID';
  return `${negative ? '-' : ''}${value.toFixed(2)}`;
};

const ChineseAmountTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, copy } = useToast();
  const [amount, setAmount] = useState<string>('12345.67');
  const [chinese, setChinese] = useState<string>('');
  const [withPrefix, setWithPrefix] = useState<boolean>(true);
  const [yuanChar, setYuanChar] = useState<'元' | '圆'>('元');

  const converted = useMemo(() => amountToChinese(amount, { prefix: withPrefix, yuan: yuanChar }), [amount, withPrefix, yuanChar]);
  const parsed = useMemo(() => chineseToAmount(chinese), [chinese]);
  const ghostButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors';

  const handleCopy = useCallback((text: string) => {
    if (text && text !== 'INVALID') void copy(text, tr('已复制到剪贴板!'), tr('复制失败'));
  }, [copy, tr]);

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-4xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('金额中文大写')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('数字金额与人民币大写互转，自动处理零、角分与「整」，合同报销票据专用。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="flex w-full max-w-4xl flex-col gap-5">
        <div className="rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-white">
              <span className="material-symbols-outlined text-xl">payments</span>
              {tr('数字 → 中文大写')}
            </h3>
            <div className="flex items-center gap-3 text-xs text-gray-600 dark:text-gray-300">
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={withPrefix} onChange={(e) => setWithPrefix(e.target.checked)} className="accent-primary" />
                {tr('加「人民币」')}
              </label>
              <select value={yuanChar} onChange={(e) => setYuanChar(e.target.value as '元' | '圆')} className="rounded border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-2 py-1">
                <option value="元">元</option>
                <option value="圆">圆</option>
              </select>
            </div>
          </div>
          <input
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder={tr('输入金额，例如 12345.67')}
            className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-4 py-3 text-lg font-mono text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-primary/5 border border-primary/20 px-4 py-3">
            <p className="text-lg font-semibold text-primary break-all">
              {converted === 'INVALID' ? tr('请输入有效金额（最多两位小数）') : converted || tr('结果将显示在此处')}
            </p>
            <button type="button" onClick={() => handleCopy(converted)} disabled={!converted || converted === 'INVALID'} className={ghostButtonClass}>
              <span className="material-symbols-outlined text-base">content_copy</span>
              {tr('复制')}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {['0', '0.05', '10001', '10010', '100000', '1000001', '12345.67'].map((sample) => (
              <button key={sample} type="button" onClick={() => setAmount(sample)} className={ghostButtonClass}>{sample}</button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
          <h3 className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-white mb-4">
            <span className="material-symbols-outlined text-xl">swap_horiz</span>
            {tr('中文大写 → 数字')}
          </h3>
          <textarea
            value={chinese}
            onChange={(e) => setChinese(e.target.value)}
            placeholder={tr('粘贴人民币大写金额，例如 人民币壹万贰仟叁佰肆拾伍元陆角柒分')}
            rows={2}
            className="w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-4 py-3 text-sm text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-lg font-mono font-semibold text-primary">{parsed === 'INVALID' ? tr('无法识别，请检查大写格式') : parsed ? `¥ ${parsed}` : tr('结果将显示在此处')}</p>
            <button type="button" onClick={() => handleCopy(parsed)} disabled={!parsed || parsed === 'INVALID'} className={ghostButtonClass}>
              <span className="material-symbols-outlined text-base">content_copy</span>
              {tr('复制')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChineseAmountTool;
