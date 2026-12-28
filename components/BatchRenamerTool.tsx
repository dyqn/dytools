import React, { useCallback, useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';
import JSZip from 'jszip';

export interface RenameConfig {
  template: string;
  startIndex: number;
  digits: number;
  dateFormat: 'YYYYMMDD' | 'YYYY-MM-DD' | 'YYYYMMDD-HHmmss';
  find: string;
  replace: string;
  caseSensitive: boolean;
  caseMode: 'keep' | 'lower' | 'upper';
  spaceMode: 'keep' | 'underscore' | 'hyphen' | 'remove';
  keepExt: boolean;
}

export const DEFAULT_RENAME_CONFIG: RenameConfig = {
  template: '{index}_{name}',
  startIndex: 1,
  digits: 3,
  dateFormat: 'YYYYMMDD',
  find: '',
  replace: '',
  caseSensitive: false,
  caseMode: 'keep',
  spaceMode: 'keep',
  keepExt: true,
};

const splitName = (name: string): { base: string; ext: string } => {
  const i = name.lastIndexOf('.');
  return i > 0 ? { base: name.slice(0, i), ext: name.slice(i) } : { base: name, ext: '' };
};

const pad2 = (n: number) => String(n).padStart(2, '0');

export const formatDate = (d: Date, mode: RenameConfig['dateFormat']): string => {
  const y = d.getFullYear();
  const m = pad2(d.getMonth() + 1);
  const day = pad2(d.getDate());
  if (mode === 'YYYY-MM-DD') return `${y}-${m}-${day}`;
  if (mode === 'YYYYMMDD-HHmmss') return `${y}${m}${day}-${pad2(d.getHours())}${pad2(d.getMinutes())}${pad2(d.getSeconds())}`;
  return `${y}${m}${day}`;
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const applyRename = (names: string[], cfg: RenameConfig, now: Date): string[] => {
  const date = formatDate(now, cfg.dateFormat);
  return names.map((name, i) => {
    const { base, ext } = splitName(name);
    const index = String(cfg.startIndex + i).padStart(Math.max(1, Math.min(8, cfg.digits)), '0');
    let out = cfg.template
      .replaceAll('{name}', base)
      .replaceAll('{index}', index)
      .replaceAll('{date}', date)
      .replaceAll('{ext}', ext.replace(/^\./, ''))
      .replaceAll('{orig}', name);
    if (cfg.find) {
      out = cfg.caseSensitive
        ? out.split(cfg.find).join(cfg.replace)
        : out.replace(new RegExp(escapeRegex(cfg.find), 'gi'), cfg.replace);
    }
    if (cfg.caseMode === 'lower') out = out.toLowerCase();
    if (cfg.caseMode === 'upper') out = out.toUpperCase();
    if (cfg.spaceMode === 'underscore') out = out.replace(/\s+/g, '_');
    if (cfg.spaceMode === 'hyphen') out = out.replace(/\s+/g, '-');
    if (cfg.spaceMode === 'remove') out = out.replace(/\s+/g, '');
    out = out.replace(/[\\/:*?"<>|]/g, '_').replace(/^\.+/, '').trim();
    if (!out) out = 'unnamed';
    if (cfg.keepExt && ext && !out.toLowerCase().endsWith(ext.toLowerCase())) out += ext;
    return out;
  });
};

export const findConflicts = (names: string[]): Set<string> => {
  const seen = new Set<string>();
  const dup = new Set<string>();
  names.forEach((n) => {
    const k = n.toLowerCase();
    if (seen.has(k)) dup.add(n);
    seen.add(k);
  });
  return dup;
};

interface Entry { id: number; file: File }
let nextId = 2000;

const BatchRenamerTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, show, copy } = useToast();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [cfg, setCfg] = useState<RenameConfig>(DEFAULT_RENAME_CONFIG);
  const [now] = useState<Date>(() => new Date());
  const [busy, setBusy] = useState<boolean>(false);
  const set = <K extends keyof RenameConfig>(key: K, value: RenameConfig[K]) => setCfg((p) => ({ ...p, [key]: value }));

  const names = useMemo(() => entries.map((e) => e.file.name), [entries]);
  const renamed = useMemo(() => applyRename(names, cfg, now), [names, cfg, now]);
  const conflicts = useMemo(() => findConflicts(renamed), [renamed]);

  const addFiles = useCallback((files: FileList | null) => {
    if (!files) return;
    setEntries((prev) => [...prev, ...Array.from(files).map((file) => ({ id: ++nextId, file }))]);
  }, []);

  const downloadZip = async () => {
    if (!entries.length) { show(tr('请先选择文件'), 'error'); return; }
    if (conflicts.size) { show(tr('存在重名文件，请先调整规则'), 'error'); return; }
    setBusy(true);
    try {
      const zip = new JSZip();
      entries.forEach((e, i) => zip.file(renamed[i], e.file));
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'renamed-files.zip'; a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      show(tr('已打包 {n} 个文件', { n: entries.length }));
    } catch {
      show(tr('打包失败'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const inputClass = 'w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/60 px-3 py-1.5 text-xs text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none';
  const labelClass = 'flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-300';
  const ghostButton = 'flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors';
  const variables = ['{name}', '{index}', '{date}', '{ext}', '{orig}'];

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('批量重命名与打包下载')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('用模板变量、序号、日期和查找替换批量改名，实时对照预览并检测重名，一键打包成 ZIP 下载，文件不上传。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-gray-200 dark:border-gray-700/50">
          <label className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white cursor-pointer">
            <span className="material-symbols-outlined text-base">upload</span>{tr('选择文件')}
            <input type="file" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
          </label>
          <span className="text-xs text-gray-500 dark:text-gray-400">{tr('已选 {n} 个文件', { n: entries.length })}</span>
          {entries.length > 0 && <button type="button" onClick={() => setEntries([])} className="text-xs text-gray-400 hover:text-red-500">{tr('清空')}</button>}
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={() => copy(renamed.join('\n'), tr('已复制'), tr('复制失败'))} disabled={!entries.length} className={ghostButton}>{tr('复制新文件名')}</button>
            <button type="button" onClick={downloadZip} disabled={busy || !entries.length} className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy ? tr('处理中...') : tr('打包下载 ZIP')}</button>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[320px_1fr]">
          <div className="flex flex-col gap-4">
            <label className={labelClass}>
              {tr('文件名模板')}
              <input value={cfg.template} onChange={(e) => set('template', e.target.value)} spellCheck={false} className={`${inputClass} font-mono`} />
            </label>
            <div className="flex flex-wrap gap-1.5">
              {variables.map((v) => <button key={v} type="button" onClick={() => set('template', cfg.template + v)} className="rounded bg-gray-100 dark:bg-gray-900/60 px-2 py-1 font-mono text-[11px] text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800">{v}</button>)}
            </div>
            <p className="text-[11px] leading-relaxed text-gray-400 dark:text-gray-500">{tr('{name} 原名（不含扩展名）、{index} 序号、{date} 日期、{ext} 扩展名、{orig} 完整原名。')}</p>

            <div className="grid grid-cols-2 gap-2">
              <label className={labelClass}>{tr('起始序号')}<input type="number" min={0} value={cfg.startIndex} onChange={(e) => set('startIndex', Number(e.target.value) || 0)} className={inputClass} /></label>
              <label className={labelClass}>{tr('序号位数')}<input type="number" min={1} max={8} value={cfg.digits} onChange={(e) => set('digits', Math.max(1, Math.min(8, Number(e.target.value) || 1)))} className={inputClass} /></label>
            </div>
            <label className={labelClass}>
              {tr('日期格式')}
              <select value={cfg.dateFormat} onChange={(e) => set('dateFormat', e.target.value as RenameConfig['dateFormat'])} className={inputClass}>
                <option value="YYYYMMDD">YYYYMMDD</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                <option value="YYYYMMDD-HHmmss">YYYYMMDD-HHmmss</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className={labelClass}>{tr('查找')}<input value={cfg.find} onChange={(e) => set('find', e.target.value)} className={inputClass} /></label>
              <label className={labelClass}>{tr('替换为')}<input value={cfg.replace} onChange={(e) => set('replace', e.target.value)} className={inputClass} /></label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className={labelClass}>
                {tr('字母大小写')}
                <select value={cfg.caseMode} onChange={(e) => set('caseMode', e.target.value as RenameConfig['caseMode'])} className={inputClass}>
                  <option value="keep">{tr('保持不变')}</option><option value="lower">{tr('全部小写')}</option><option value="upper">{tr('全部大写')}</option>
                </select>
              </label>
              <label className={labelClass}>
                {tr('空格处理')}
                <select value={cfg.spaceMode} onChange={(e) => set('spaceMode', e.target.value as RenameConfig['spaceMode'])} className={inputClass}>
                  <option value="keep">{tr('保持不变')}</option><option value="underscore">_</option><option value="hyphen">-</option><option value="remove">{tr('删除空格')}</option>
                </select>
              </label>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-gray-600 dark:text-gray-300">
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={cfg.caseSensitive} onChange={(e) => set('caseSensitive', e.target.checked)} className="accent-primary" />{tr('查找区分大小写')}</label>
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={cfg.keepExt} onChange={(e) => set('keepExt', e.target.checked)} className="accent-primary" />{tr('保留扩展名')}</label>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-gray-700 dark:text-gray-200">{tr('新旧文件名对照')}</p>
              {conflicts.size > 0 && <span className="text-xs text-red-500">{tr('检测到 {n} 个重名', { n: conflicts.size })}</span>}
            </div>
            <div className="max-h-[520px] overflow-auto rounded-lg border border-gray-200 dark:border-gray-700/50">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-gray-50 dark:bg-gray-900/80 text-gray-600 dark:text-gray-300">
                  <tr><th className="w-10 px-3 py-2">#</th><th className="px-3 py-2 font-semibold">{tr('原文件名')}</th><th className="px-3 py-2 font-semibold">{tr('新文件名')}</th><th className="w-10 px-3 py-2"></th></tr>
                </thead>
                <tbody>
                  {entries.length === 0 && <tr><td colSpan={4} className="px-3 py-10 text-center text-gray-400">{tr('尚未选择文件')}</td></tr>}
                  {entries.map((e, i) => (
                    <tr key={e.id} className={`border-t border-gray-100 dark:border-gray-800 ${conflicts.has(renamed[i]) ? 'bg-red-50 dark:bg-red-900/20' : ''}`}>
                      <td className="px-3 py-1.5 text-gray-400">{i + 1}</td>
                      <td className="px-3 py-1.5 break-all font-mono text-gray-500 dark:text-gray-400">{e.file.name}</td>
                      <td className="px-3 py-1.5 break-all font-mono text-gray-900 dark:text-gray-100">{renamed[i]}</td>
                      <td className="px-3 py-1.5"><button type="button" onClick={() => setEntries((prev) => prev.filter((x) => x.id !== e.id))} className="text-gray-400 hover:text-red-500"><span className="material-symbols-outlined text-sm">close</span></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-gray-400 dark:text-gray-500">{tr('非法文件名字符会自动替换为下划线；不区分大小写的重名也会被视为冲突。')}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BatchRenamerTool;
