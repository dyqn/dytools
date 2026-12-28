import React, { useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type SubtitleFormat = 'srt' | 'vtt';

interface Cue {
  start: number;
  end: number;
  lines: string[];
  index?: number;
}

const SAMPLE = `1
00:00:01,000 --> 00:00:03,500
欢迎使用字幕转换工具

2
00:00:04,000 --> 00:00:07,200
支持 SRT 与 VTT 互转、时间轴整体偏移

3
00:00:08,000 --> 00:00:10,000
所有处理都在浏览器本地完成`;

const TIME_RE = /(\d{1,2}:)?(\d{1,2}):(\d{2})[.,](\d{1,3})/;

const parseTime = (raw: string): number => {
  const m = raw.trim().match(TIME_RE);
  if (!m) return 0;
  const hours = m[1] ? parseInt(m[1].slice(0, -1), 10) : 0;
  const minutes = parseInt(m[2], 10);
  const seconds = parseInt(m[3], 10);
  const msRaw = m[4];
  const ms = parseInt(msRaw.padEnd(3, '0'), 10);
  return ((hours * 60 + minutes) * 60 + seconds) * 1000 + ms;
};

const formatTime = (ms: number, format: SubtitleFormat): string => {
  const total = Math.max(0, Math.round(ms));
  const h = Math.floor(total / 3600000);
  const m = Math.floor((total % 3600000) / 60000);
  const s = Math.floor((total % 60000) / 1000);
  const milli = total % 1000;
  const sep = format === 'srt' ? ',' : '.';
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${sep}${String(milli).padStart(3, '0')}`;
};

const parseSubtitles = (text: string): Cue[] => {
  const lines = text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').split('\n');
  const cues: Cue[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const arrow = line.indexOf('-->');
    if (arrow >= 0) {
      const left = line.slice(0, arrow).trim();
      const right = line.slice(arrow + 3).trim();
      const times = right.split(/\s+/)[0] ?? '';
      const start = parseTime(left);
      const end = parseTime(times);
      const idxMatch = left.match(/^\d+$/);
      const linesOut: string[] = [];
      i += 1;
      while (i < lines.length && lines[i].trim() !== '') {
        linesOut.push(lines[i]);
        i += 1;
      }
      cues.push({ start, end, lines: linesOut, index: idxMatch ? Number(idxMatch[0]) : undefined });
    } else {
      i += 1;
    }
  }
  return cues;
};

const formatSubtitles = (cues: Cue[], format: SubtitleFormat, keepIndex: boolean): string => {
  if (format === 'vtt') {
    const body = cues.map((cue, i) => {
      const indexLine = keepIndex ? `${cue.index ?? i + 1}\n` : '';
      return `${indexLine}${formatTime(cue.start, 'vtt')} --> ${formatTime(cue.end, 'vtt')}\n${cue.lines.join('\n')}`;
    });
    return ['WEBVTT', '', ...body].join('\n').trimEnd() + '\n';
  }
  return cues.map((cue, i) => `${cue.index && keepIndex ? cue.index : i + 1}\n${formatTime(cue.start, 'srt')} --> ${formatTime(cue.end, 'srt')}\n${cue.lines.join('\n')}`).join('\n\n').trimEnd() + '\n';
};

const shiftSubtitles = (cues: Cue[], offsetMs: number): Cue[] => {
  if (!offsetMs) return cues;
  const span = cues.length ? Math.max(...cues.map((c) => c.end)) - Math.min(...cues.map((c) => c.start)) : 0;
  const minStart = cues.length ? Math.min(...cues.map((c) => c.start)) : 0;
  const lower = -minStart;
  const safeOffset = Math.max(lower, Math.min(offsetMs, span * 2 + 3600000));
  return cues.map((c) => ({
    ...c,
    start: Math.max(0, c.start + safeOffset),
    end: Math.max(0, c.end + safeOffset),
  }));
};

const detectFormat = (text: string): SubtitleFormat => /^\s*WEBVTT/m.test(text) ? 'vtt' : 'srt';

const SubtitleConverterTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, show, copy } = useToast();
  const [input, setInput] = useState<string>(SAMPLE);
  const [target, setTarget] = useState<SubtitleFormat>('vtt');
  const [offsetSec, setOffsetSec] = useState<string>('0');
  const [keepIndex, setKeepIndex] = useState<boolean>(true);

  const detected = useMemo(() => detectFormat(input), [input]);
  const cues = useMemo(() => parseSubtitles(input), [input]);
  const offsetMs = Math.round((Number(offsetSec) || 0) * 1000);
  const output = useMemo(() => formatSubtitles(shiftSubtitles(cues, offsetMs), target, keepIndex), [cues, offsetMs, target, keepIndex]);
  const lastEnd = cues.length ? Math.max(...cues.map((c) => c.end)) : 0;

  const download = () => {
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `subtitles.${target}`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleFile = async (file: File) => {
    const text = await file.text();
    setInput(text);
    const fmt = detectFormat(text);
    setTarget(fmt === 'vtt' ? 'srt' : 'vtt');
    show(tr('已载入 {name}', { name: file.name }));
  };

  const inputClass = 'w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/60 px-3 py-1.5 text-sm text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none';
  const ghostButton = 'flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors';
  const tabClass = (active: boolean) => `px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${active ? 'bg-primary text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`;

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('字幕格式转换与时间轴偏移')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('SRT 与 VTT 互转，支持毫秒级整体时间轴偏移，可直接粘贴或上传字幕文件，本地处理不上传。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-200 dark:border-gray-700/50">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-gray-500 dark:text-gray-400">{tr('输入格式')}：<b className="uppercase text-gray-800 dark:text-gray-100">{detected}</b></span>
            <div className="flex items-center gap-1 rounded-lg bg-gray-100 dark:bg-gray-900/60 p-1">
              <button type="button" onClick={() => setTarget('srt')} className={tabClass(target === 'srt')}>SRT</button>
              <button type="button" onClick={() => setTarget('vtt')} className={tabClass(target === 'vtt')}>WebVTT</button>
            </div>
          </div>
          <label className={ghostButton + ' cursor-pointer'}>
            <span className="material-symbols-outlined text-base">upload_file</span>{tr('上传字幕')}
            <input type="file" accept=".srt,.vtt,text/plain" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }} />
          </label>
        </div>

        <div className="grid gap-5 pt-5 lg:grid-cols-2">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('原始字幕')}</label>
              <span className="text-xs text-gray-400">{cues.length} {tr('条')}</span>
            </div>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              spellCheck={false}
              placeholder={tr('粘贴 SRT 或 VTT 字幕内容...')}
              className="min-h-80 w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 p-3 font-mono text-xs leading-relaxed text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('转换结果')} · {target.toUpperCase()}</label>
              <div className="flex gap-2">
                <button type="button" onClick={() => copy(output, tr('已复制'), tr('复制失败'))} className={ghostButton}>{tr('复制')}</button>
                <button type="button" onClick={download} className={ghostButton}><span className="material-symbols-outlined text-base">download</span>{tr('下载')}</button>
              </div>
            </div>
            <textarea
              value={output}
              readOnly
              spellCheck={false}
              className="min-h-80 w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 p-3 font-mono text-xs leading-relaxed text-gray-900 dark:text-gray-100 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-end gap-4 border-t border-gray-200 dark:border-gray-700/50 pt-4">
          <label className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-300">
            {tr('时间轴偏移（秒，可为负）')}
            <input type="number" step={0.1} value={offsetSec} onChange={(e) => setOffsetSec(e.target.value)} className={inputClass + ' w-36'} />
          </label>
          <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300 cursor-pointer pb-1.5">
            <input type="checkbox" checked={keepIndex} onChange={(e) => setKeepIndex(e.target.checked)} className="accent-primary" />
            {tr('保留原有序号')}
          </label>
          <div className="flex flex-wrap gap-2 ml-auto">
            {[-5, -1, 1, 5].map((v) => (
              <button key={v} type="button" onClick={() => setOffsetSec(String(v))} className={ghostButton}>{v > 0 ? `+${v}s` : `${v}s`}</button>
            ))}
            <button type="button" onClick={() => setOffsetSec('0')} className={ghostButton}>{tr('归零')}</button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
          <span>{tr('字幕条数')}：{cues.length}</span>
          <span>{tr('末条结束')}：{formatTime(lastEnd, 'srt')}</span>
          <span>{tr('当前偏移')}：{(offsetMs / 1000).toFixed(2)}s</span>
        </div>
      </div>
    </div>
  );
};

export default SubtitleConverterTool;
