import React, { useMemo, useRef, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type ChartType = 'bar' | 'line' | 'pie';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];

const SAMPLE = '月份,销售额,利润\n1月,12000,3200\n2月,15000,4100\n3月,13800,3800\n4月,19200,5600\n5月,21000,6200\n6月,24500,7100';

const parseDelimited = (text: string, delimiter: string): string[][] => {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
};

const detectDelimiter = (text: string): string => {
  const first = text.split(/\r?\n/).find((line) => line.trim()) ?? '';
  const count = (d: string) => first.split(d).length - 1;
  const candidates = [',', '\t', ';'];
  return candidates.sort((a, b) => count(b) - count(a))[0];
};

const escapeXml = (s: string): string => s.replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
}[ch] ?? ch));

const niceMax = (value: number): number => {
  if (value <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(value)));
  const frac = value / exp;
  const step = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10;
  return step * exp;
};

const buildChartSvg = (
  labels: string[],
  series: { name: string; values: number[] }[],
  type: ChartType,
  title: string,
  dark: boolean,
): string => {
  const W = 820;
  const H = 440;
  const bg = dark ? '#111827' : '#ffffff';
  const fg = dark ? '#e5e7eb' : '#1f2937';
  const muted = dark ? '#9ca3af' : '#6b7280';
  const grid = dark ? '#374151' : '#e5e7eb';
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`,
    `<rect width="${W}" height="${H}" fill="${bg}"/>`,
    `<text x="40" y="34" fill="${fg}" font-size="18" font-weight="600" font-family="system-ui, sans-serif">${escapeXml(title)}</text>`,
  ];

  if (type === 'pie') {
    const values = series[0]?.values ?? [];
    const total = values.reduce((s, v) => s + Math.max(0, v), 0);
    const cx = 270;
    const cy = 235;
    const radius = 150;
    if (total > 0) {
      let angle = -Math.PI / 2;
      values.forEach((value, i) => {
        const sweep = (Math.max(0, value) / total) * Math.PI * 2;
        if (sweep <= 0) return;
        const x1 = cx + radius * Math.cos(angle);
        const y1 = cy + radius * Math.sin(angle);
        const x2 = cx + radius * Math.cos(angle + sweep);
        const y2 = cy + radius * Math.sin(angle + sweep);
        const large = sweep > Math.PI ? 1 : 0;
        parts.push(`<path d="M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z" fill="${COLORS[i % COLORS.length]}" stroke="${bg}" stroke-width="2"/>`);
        angle += sweep;
      });
    }
    values.forEach((value, i) => {
      const y = 110 + i * 30;
      parts.push(`<rect x="470" y="${y - 12}" width="14" height="14" rx="3" fill="${COLORS[i % COLORS.length]}"/>`);
      parts.push(`<text x="494" y="${y}" fill="${fg}" font-size="13" font-family="system-ui, sans-serif">${escapeXml(labels[i] ?? '')}</text>`);
      parts.push(`<text x="770" y="${y}" text-anchor="end" fill="${muted}" font-size="13" font-family="system-ui, sans-serif">${total ? ((value / total) * 100).toFixed(1) : '0.0'}%</text>`);
    });
  } else {
    const left = 76;
    const right = 36;
    const top = 64;
    const bottom = 64;
    const plotW = W - left - right;
    const plotH = H - top - bottom;
    const maxVal = niceMax(Math.max(0, ...series.flatMap((s) => s.values)));
    const ticks = 5;
    for (let i = 0; i <= ticks; i++) {
      const y = top + plotH - (plotH * i) / ticks;
      parts.push(`<line x1="${left}" y1="${y.toFixed(1)}" x2="${W - right}" y2="${y.toFixed(1)}" stroke="${grid}" stroke-width="1"/>`);
      parts.push(`<text x="${left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="${muted}" font-size="12" font-family="system-ui, sans-serif">${Math.round((maxVal * i) / ticks).toLocaleString('en-US')}</text>`);
    }
    const groupW = plotW / Math.max(1, labels.length);
    const barW = Math.min(48, (groupW * 0.72) / Math.max(1, series.length));
    const yOf = (v: number) => top + plotH - (Math.max(0, v) / maxVal) * plotH;

    labels.forEach((label, i) => {
      const centerX = left + groupW * i + groupW / 2;
      parts.push(`<text x="${centerX.toFixed(1)}" y="${H - bottom + 22}" text-anchor="middle" fill="${muted}" font-size="12" font-family="system-ui, sans-serif">${escapeXml(label.length > 10 ? label.slice(0, 9) + '…' : label)}</text>`);
      if (type === 'bar') {
        series.forEach((s, si) => {
          const value = s.values[i] ?? 0;
          const x = centerX - (series.length * barW) / 2 + si * barW;
          const y = yOf(value);
          parts.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(barW - 3).toFixed(1)}" height="${Math.max(0, top + plotH - y).toFixed(1)}" rx="3" fill="${COLORS[si % COLORS.length]}"/>`);
        });
      }
    });

    if (type === 'line') {
      series.forEach((s, si) => {
        const points = labels.map((_, i) => {
          const x = left + groupW * i + groupW / 2;
          const y = yOf(s.values[i] ?? 0);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        });
        parts.push(`<polyline points="${points.join(' ')}" fill="none" stroke="${COLORS[si % COLORS.length]}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`);
        points.forEach((point) => {
          const [x, y] = point.split(',');
          parts.push(`<circle cx="${x}" cy="${y}" r="4" fill="${COLORS[si % COLORS.length]}"/>`);
        });
      });
    }

    series.forEach((s, si) => {
      const x = left + si * 150;
      parts.push(`<rect x="${x}" y="${H - 26}" width="12" height="12" rx="2" fill="${COLORS[si % COLORS.length]}"/>`);
      parts.push(`<text x="${x + 18}" y="${H - 16}" fill="${fg}" font-size="12" font-family="system-ui, sans-serif">${escapeXml(s.name.length > 14 ? s.name.slice(0, 13) + '…' : s.name)}</text>`);
    });
  }
  parts.push('</svg>');
  return parts.join('');
};

const CsvChartTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, show } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState<string>(SAMPLE);
  const [type, setType] = useState<ChartType>('bar');
  const [title, setTitle] = useState<string>('月度销售与利润');
  const [darkTheme, setDarkTheme] = useState<boolean>(false);

  const parsed = useMemo(() => {
    const delimiter = detectDelimiter(text);
    const rows = parseDelimited(text, delimiter);
    if (rows.length < 2) return null;
    const headers = rows[0];
    const labels = rows.slice(1).map((r) => r[0] ?? '');
    const series = headers.slice(1).map((name, col) => ({
      name,
      values: rows.slice(1).map((r) => Number((r[col + 1] ?? '').replace(/[,，\s¥$]/g, '')) || 0),
    }));
    return { delimiter, headers, labels, series, rowCount: rows.length - 1 };
  }, [text]);

  const svg = useMemo(() => (parsed && parsed.series.length
    ? buildChartSvg(parsed.labels, parsed.series, type, title, darkTheme)
    : ''), [parsed, type, title, darkTheme]);

  const handleFile = async (file: File) => {
    const content = await file.text();
    setText(content.replace(/^\ufeff/, ''));
    setTitle(file.name.replace(/\.[^.]+$/, ''));
    show(tr('已载入 {name}', { name: file.name }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const downloadSvg = () => {
    if (!svg) return;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'chart.svg';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const downloadPng = async () => {
    if (!svg) return;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth * 2;
      canvas.height = img.naturalHeight * 2;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('canvas unavailable');
      ctx.scale(2, 2);
      ctx.drawImage(img, 0, 0);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('encode failed');
      const pngUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = 'chart.png';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
    } catch {
      show(tr('导出 PNG 失败'), 'error');
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const ghostButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors';
  const tabButtonClass = (active: boolean) => `px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${active ? 'bg-primary text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`;

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('CSV 一键出图表')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('粘贴 CSV 或上传文件，立即生成柱状图、折线图或饼图，可导出 SVG / PNG，数据不上传。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
          <div className="flex items-center gap-1 rounded-lg bg-gray-100 dark:bg-gray-900/60 p-1">
            <button type="button" onClick={() => setType('bar')} className={tabButtonClass(type === 'bar')}>{tr('柱状图')}</button>
            <button type="button" onClick={() => setType('line')} className={tabButtonClass(type === 'line')}>{tr('折线图')}</button>
            <button type="button" onClick={() => setType('pie')} className={tabButtonClass(type === 'pie')}>{tr('饼图')}</button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => fileInputRef.current?.click()} className={ghostButtonClass}>
              <span className="material-symbols-outlined text-base">upload_file</span>
              {tr('上传 CSV')}
            </button>
            <button type="button" onClick={() => setText(SAMPLE)} className={ghostButtonClass}>{tr('填入示例')}</button>
            <button type="button" onClick={downloadSvg} disabled={!svg} className={ghostButtonClass}>
              <span className="material-symbols-outlined text-base">download</span>
              SVG
            </button>
            <button type="button" onClick={() => void downloadPng()} disabled={!svg} className={ghostButtonClass}>PNG</button>
            <input ref={fileInputRef} type="file" accept=".csv,.tsv,.txt,text/csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleFile(f); }} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-[320px_1fr]">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-gray-500 dark:text-gray-400">{tr('图表标题')}</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary" />
            </div>
            <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
              <input type="checkbox" checked={darkTheme} onChange={(e) => setDarkTheme(e.target.checked)} className="accent-primary" />
              {tr('导出深色背景')}
            </label>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-gray-500 dark:text-gray-400">{tr('CSV 数据（首行为表头，首列为分类）')}</label>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                spellCheck={false}
                rows={14}
                className="min-h-[280px] w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 p-3 font-mono text-xs leading-relaxed text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            {parsed && (
              <p className="text-xs text-gray-400 dark:text-gray-500">
                {tr('识别 {rows} 行 · {cols} 个数据系列 · 分隔符「{d}」', {
                  rows: parsed.rowCount,
                  cols: parsed.series.length,
                  d: parsed.delimiter === '\t' ? 'Tab' : parsed.delimiter,
                })}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">{tr('图表预览')}</h3>
            {svg ? (
              <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
                <div dangerouslySetInnerHTML={{ __html: svg }} className="w-full [&>svg]:h-auto [&>svg]:w-full" />
              </div>
            ) : (
              <div className="flex h-64 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-700 text-sm text-gray-400">
                {tr('请粘贴至少两行有效的 CSV 数据')}
              </div>
            )}
            {parsed && parsed.series.length > 0 && (
              <p className="text-xs text-gray-400 dark:text-gray-500">
                {type === 'pie'
                  ? tr('饼图使用第一个数据系列「{name}」', { name: parsed.series[0].name })
                  : tr('支持自动识别逗号、Tab 与分号分隔，数值中的千分位与货币符号会被忽略。')}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CsvChartTool;
