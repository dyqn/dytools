import React, { useCallback, useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

declare global {
  interface Window {
    heic2any?: (options: { blob: Blob; toType?: string; quality?: number }) => Promise<Blob | Blob[]>;
  }
}

type TargetType = 'image/jpeg' | 'image/png';

interface ResultItem {
  id: string;
  name: string;
  url: string;
  blob: Blob;
  size: number;
}

let loader: Promise<void> | null = null;
const loadHeic2Any = (): Promise<void> => {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.heic2any) return Promise.resolve();
  if (loader) return loader;
  loader = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/libs/heic2any/heic2any.min.js';
    script.async = true;
    script.onload = () => (window.heic2any ? resolve() : reject(new Error('heic2any unavailable')));
    script.onerror = () => reject(new Error('heic2any load failed'));
    document.head.appendChild(script);
  });
  return loader;
};

const HeicConverterTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, show } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<ResultItem[]>([]);

  const [target, setTarget] = useState<TargetType>('image/jpeg');
  const [quality, setQuality] = useState<number>(0.92);
  const [busy, setBusy] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [results, setResults] = useState<ResultItem[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    resultsRef.current = results;
  }, [results]);

  useEffect(() => () => {
    resultsRef.current.forEach((r) => URL.revokeObjectURL(r.url));
  }, []);

  const clearResults = useCallback(() => {
    resultsRef.current.forEach((r) => URL.revokeObjectURL(r.url));
    resultsRef.current = [];
    setResults([]);
    setErrors([]);
    setProgress(0);
  }, []);

  const convert = useCallback(async (files: File[]) => {
    if (!files.length) return;
    setBusy(true);
    setProgress(0);
    clearResults();
    const out: ResultItem[] = [];
    const errs: string[] = [];
    try {
      await loadHeic2Any();
      if (!window.heic2any) throw new Error('heic2any unavailable');
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        try {
          const converted = await window.heic2any({
            blob: file,
            toType: target,
            quality,
          });
          const blob = Array.isArray(converted) ? converted[0] : converted;
          if (!blob) throw new Error('empty result');
          const ext = target === 'image/jpeg' ? 'jpg' : 'png';
          const base = file.name.replace(/\.[^.]+$/, '');
          const name = Array.isArray(converted) && converted.length > 1
            ? `${base}-${i + 1}.${ext}`
            : `${base}.${ext}`;
          out.push({ id: `${Date.now()}-${i}`, name, url: URL.createObjectURL(blob), blob, size: blob.size });
        } catch {
          errs.push(file.name);
        }
        setProgress(Math.round(((i + 1) / files.length) * 100));
      }
      setResults(out);
      resultsRef.current = out;
      setErrors(errs);
      if (out.length) show(tr('已转换 {n} 张图片', { n: out.length }));
      if (errs.length) show(tr('{n} 个文件转换失败，请确认是 HEIC / HEIF 格式', { n: errs.length }), 'error');
    } catch {
      show(tr('转换引擎加载失败，请刷新后重试'), 'error');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }, [clearResults, quality, show, target, tr]);

  const downloadZip = async () => {
    if (!results.length) return;
    const zip = new JSZip();
    results.forEach((r) => zip.file(r.name, r.blob));
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'converted-images.zip';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const ghostButton = 'flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors';
  const tabClass = (active: boolean) => `px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${active ? 'bg-primary text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`;

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('HEIC 转 JPG / PNG')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('把 iPhone 拍摄的 HEIC / HEIF 照片批量转换为 JPG 或 PNG，支持打包下载，转换全程在浏览器本地完成。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-200 dark:border-gray-700/50">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-gray-100 dark:bg-gray-900/60 p-1">
              <button type="button" onClick={() => setTarget('image/jpeg')} className={tabClass(target === 'image/jpeg')}>JPG</button>
              <button type="button" onClick={() => setTarget('image/png')} className={tabClass(target === 'image/png')}>PNG</button>
            </div>
            {target === 'image/jpeg' && (
              <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                {tr('JPG 质量')} {Math.round(quality * 100)}%
                <input type="range" min={0.5} max={1} step={0.02} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-28 accent-primary" />
              </label>
            )}
          </div>
          <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className={ghostButton + ' !bg-primary !text-white !border-primary'}>
            <span className="material-symbols-outlined text-base">upload_file</span>{tr('选择 HEIC 文件')}
          </button>
          <input ref={fileRef} type="file" accept=".heic,.heif,image/heic,image/heif" multiple className="hidden" onChange={(e) => { const list = Array.from(e.target.files ?? []); if (list.length) convert(list); }} />
        </div>

        {busy && (
          <div className="mt-4 flex flex-col gap-1">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
              <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
            <span className="text-xs text-gray-500">{progress}%</span>
          </div>
        )}

        {results.length > 0 && (
          <div className="mt-5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">{tr('转换结果')} · {results.length} {tr('张')}</p>
              <button type="button" onClick={downloadZip} className={ghostButton}><span className="material-symbols-outlined text-base">folder_zip</span>{tr('打包下载 ZIP')}</button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {results.map((item) => (
                <a key={item.id} href={item.url} download={item.name} className="group flex flex-col gap-1 rounded-lg border border-gray-200 dark:border-gray-700 p-1.5 hover:border-primary/60">
                  <img src={item.url} alt={item.name} className="h-32 w-full rounded object-contain bg-gray-50 dark:bg-gray-900" />
                  <span className="text-[11px] text-gray-600 dark:text-gray-300 truncate">{item.name}</span>
                  <span className="text-[11px] text-gray-400">{(item.size / 1024).toFixed(0)} KB</span>
                </a>
              ))}
            </div>
          </div>
        )}

        {errors.length > 0 && (
          <p className="mt-3 text-xs text-red-500">{tr('转换失败')}：{errors.join('、')}</p>
        )}

        {!results.length && !busy && (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); const list = Array.from(e.dataTransfer.files ?? []); if (list.length) convert(list); }}
            onClick={() => fileRef.current?.click()}
            className="mt-4 flex min-h-56 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-primary/60 transition-colors"
          >
            <span className="material-symbols-outlined text-4xl">photo_library</span>
            <p className="text-sm font-medium">{tr('点击或拖入 HEIC / HEIF 照片（可多选）')}</p>
            <p className="text-xs">{tr('首次使用会加载本地转换引擎，照片不会上传服务器')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default HeicConverterTool;
