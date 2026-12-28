import React, { useCallback, useMemo, useRef, useState } from 'react';
import { degrees, PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type Mode = 'merge' | 'split' | 'pages';

interface PdfFile {
  id: string;
  name: string;
  size: number;
  pageCount: number;
  bytes: Uint8Array;
  doc: PDFDocument;
  selected: boolean;
  pages: { index: number; rotation: number; keep: boolean }[];
}

const formatSize = (size: number): string =>
  size < 1024 ? `${size} B` : size < 1024 * 1024 ? `${(size / 1024).toFixed(1)} KB` : `${(size / 1024 / 1024).toFixed(2)} MB`;

const saveBlob = (bytes: Uint8Array, name: string) => {
  const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const baseName = (name: string): string => name.replace(/\.pdf$/i, '');

/** 解析 "1-3,5,8-" 这类页码范围，返回从 0 开始的页索引 */
const parseRanges = (input: string, total: number): number[] => {
  const result = new Set<number>();
  for (const part of input.split(/[,，\s]+/).filter(Boolean)) {
    const match = /^(\d*)\s*[-~]\s*(\d*)$/.exec(part);
    if (match) {
      const start = match[1] ? Number(match[1]) : 1;
      const end = match[2] ? Number(match[2]) : total;
      for (let p = Math.min(start, end); p <= Math.max(start, end); p++) {
        if (p >= 1 && p <= total) result.add(p - 1);
      }
    } else if (/^\d+$/.test(part)) {
      const p = Number(part);
      if (p >= 1 && p <= total) result.add(p - 1);
    }
  }
  return [...result].sort((a, b) => a - b);
};

const PdfMergeSplitTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, show } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<Mode>('merge');
  const [files, setFiles] = useState<PdfFile[]>([]);
  const [rangeText, setRangeText] = useState<string>('');
  const [splitByPage, setSplitByPage] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);

  const activeFile = useMemo(() => files.find((f) => f.selected) ?? files[0], [files]);

  const handleFiles = useCallback(async (fileList: FileList | File[]) => {
    const list = Array.from(fileList).filter((f) => /\.pdf$/i.test(f.name) || f.type === 'application/pdf');
    if (!list.length) {
      show(tr('请选择 PDF 文件'), 'error');
      return;
    }
    setBusy(true);
    try {
      const loaded: PdfFile[] = [];
      for (const file of list) {
        try {
          const bytes = new Uint8Array(await file.arrayBuffer());
          const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
          const pageCount = doc.getPageCount();
          loaded.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            name: file.name,
            size: file.size,
            bytes,
            doc,
            pageCount,
            selected: loaded.length === 0,
            pages: Array.from({ length: pageCount }, (_, index) => ({ index, rotation: 0, keep: true })),
          });
        } catch {
          show(tr('无法解析「{name}」，文件可能已加密或损坏', { name: file.name }), 'error');
        }
      }
      setFiles((prev) => (mode === 'merge' ? [...prev, ...loaded] : loaded.slice(0, 1)));
      if (loaded.length && mode === 'split') setRangeText(`1-${loaded[0].pageCount}`);
      if (loaded.length) show(tr('已加载 {n} 个 PDF 文件', { n: loaded.length }));
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }, [mode, show, tr]);

  const switchMode = useCallback((next: Mode) => {
    setMode(next);
    if (next === 'split' && activeFile) setRangeText(`1-${activeFile.pageCount}`);
  }, [activeFile]);

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const moveFile = useCallback((index: number, delta: number) => {
    setFiles((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }, []);

  const handleMerge = useCallback(async () => {
    const chosen = files.filter((f) => f.selected);
    if (chosen.length < 2) {
      show(tr('合并至少需要勾选 2 个 PDF 文件'), 'error');
      return;
    }
    setBusy(true);
    try {
      const out = await PDFDocument.create();
      for (const item of chosen) {
        const src = await PDFDocument.load(item.bytes);
        const indices = src.getPageIndices();
        const copied = await out.copyPages(src, indices);
        copied.forEach((page) => out.addPage(page));
      }
      const bytes = await out.save();
      saveBlob(bytes, tr('合并结果.pdf'));
      show(tr('合并完成，共 {n} 页', { n: out.getPageCount() }));
    } catch {
      show(tr('合并失败，请检查文件是否加密'), 'error');
    } finally {
      setBusy(false);
    }
  }, [files, show, tr]);

  const handleSplit = useCallback(async () => {
    if (!activeFile) return;
    const indices = splitByPage ? activeFile.doc.getPageIndices() : parseRanges(rangeText, activeFile.pageCount);
    if (!indices.length) {
      show(tr('请输入有效的页码范围，例如 1-3,5'), 'error');
      return;
    }
    setBusy(true);
    try {
      const src = await PDFDocument.load(activeFile.bytes);
      const groups: { name: string; indices: number[] }[] = splitByPage
        ? indices.map((idx) => ({ name: `${baseName(activeFile.name)}_第${idx + 1}页.pdf`, indices: [idx] }))
        : [{ name: `${baseName(activeFile.name)}_提取.pdf`, indices }];

      if (groups.length === 1) {
        const out = await PDFDocument.create();
        const copied = await out.copyPages(src, groups[0].indices);
        copied.forEach((page) => out.addPage(page));
        saveBlob(await out.save(), groups[0].name);
        show(tr('已导出 {n} 页', { n: copied.length }));
      } else {
        const zip = new JSZip();
        for (const group of groups) {
          const out = await PDFDocument.create();
          const copied = await out.copyPages(src, group.indices);
          copied.forEach((page) => out.addPage(page));
          zip.file(group.name, await out.save());
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${baseName(activeFile.name)}_拆分.zip`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        show(tr('已打包导出 {n} 个 PDF', { n: groups.length }));
      }
    } catch {
      show(tr('拆分失败，请检查文件是否加密'), 'error');
    } finally {
      setBusy(false);
    }
  }, [activeFile, rangeText, splitByPage, show, tr]);

  const togglePage = useCallback((index: number) => {
    setFiles((prev) => prev.map((f) => f === activeFile
      ? { ...f, pages: f.pages.map((p) => (p.index === index ? { ...p, keep: !p.keep } : p)) }
      : f));
  }, [activeFile]);

  const rotatePage = useCallback((index: number) => {
    setFiles((prev) => prev.map((f) => f === activeFile
      ? { ...f, pages: f.pages.map((p) => (p.index === index ? { ...p, rotation: (p.rotation + 90) % 360 } : p)) }
      : f));
  }, [activeFile]);

  const applyPageEdits = useCallback(async () => {
    if (!activeFile) return;
    const keep = activeFile.pages.filter((p) => p.keep);
    if (!keep.length) {
      show(tr('至少需要保留 1 页'), 'error');
      return;
    }
    setBusy(true);
    try {
      const src = await PDFDocument.load(activeFile.bytes);
      const out = await PDFDocument.create();
      for (const pageInfo of keep) {
        const [page] = await out.copyPages(src, [pageInfo.index]);
        if (pageInfo.rotation) page.setRotation(degrees((page.getRotation().angle + pageInfo.rotation) % 360));
        out.addPage(page);
      }
      saveBlob(await out.save(), `${baseName(activeFile.name)}_编辑.pdf`);
      show(tr('已导出 {n} 页', { n: keep.length }));
    } catch {
      show(tr('导出失败，请检查文件是否加密'), 'error');
    } finally {
      setBusy(false);
    }
  }, [activeFile, show, tr]);

  const ghostButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors';
  const primaryButtonClass = 'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-primary text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity';
  const tabButtonClass = (active: boolean) => `px-4 py-2 text-sm font-medium rounded-lg transition-colors ${active ? 'bg-primary text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`;

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-5xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('PDF 合并与拆分')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('在浏览器本地合并、拆分、删除与旋转 PDF 页面，文件不上传服务器。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-5xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
          <div className="flex items-center gap-1 rounded-lg bg-gray-100 dark:bg-gray-900/60 p-1">
            <button type="button" onClick={() => switchMode('merge')} className={tabButtonClass(mode === 'merge')}>{tr('合并')}</button>
            <button type="button" onClick={() => switchMode('split')} className={tabButtonClass(mode === 'split')}>{tr('拆分 / 提取')}</button>
            <button type="button" onClick={() => switchMode('pages')} className={tabButtonClass(mode === 'pages')}>{tr('页面管理')}</button>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => fileInputRef.current?.click()} disabled={busy} className={ghostButtonClass}>
              <span className="material-symbols-outlined text-base">upload_file</span>
              {tr('选择 PDF')}
            </button>
            {files.length > 0 && (
              <button type="button" onClick={() => { setFiles([]); setRangeText(''); }} className={ghostButtonClass}>
                <span className="material-symbols-outlined text-base">delete</span>
                {tr('清空')}
              </button>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            multiple={mode === 'merge'}
            className="hidden"
            onChange={(e) => { if (e.target.files) void handleFiles(e.target.files); }}
          />
        </div>

        <div className="p-4 sm:p-6">
          {files.length === 0 ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) void handleFiles(e.dataTransfer.files); }}
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/30 py-20 text-center hover:border-primary/60 transition-colors"
            >
              <span className="material-symbols-outlined text-4xl text-gray-400">picture_as_pdf</span>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-200">{tr('点击选择或拖入 PDF 文件')}</p>
              <p className="text-xs text-gray-400 dark:text-gray-500">{tr('所有处理均在本地完成，支持加密文件以外的常见 PDF')}</p>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {mode === 'merge' && (
                <>
                  <div className="flex flex-col gap-2">
                    {files.map((item, index) => (
                      <div key={item.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/30 px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={(e) => setFiles((prev) => prev.map((f) => (f.id === item.id ? { ...f, selected: e.target.checked } : f)))}
                          className="accent-primary"
                        />
                        <span className="material-symbols-outlined text-xl text-primary">picture_as_pdf</span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">{item.name}</p>
                          <p className="text-xs text-gray-400 dark:text-gray-500">{tr('{n} 页 · {size}', { n: item.pageCount, size: formatSize(item.size) })}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => moveFile(index, -1)} disabled={index === 0} className={ghostButtonClass} title={tr('上移')}>
                            <span className="material-symbols-outlined text-base">arrow_upward</span>
                          </button>
                          <button type="button" onClick={() => moveFile(index, 1)} disabled={index === files.length - 1} className={ghostButtonClass} title={tr('下移')}>
                            <span className="material-symbols-outlined text-base">arrow_downward</span>
                          </button>
                          <button type="button" onClick={() => removeFile(item.id)} className={ghostButtonClass} title={tr('移除')}>
                            <span className="material-symbols-outlined text-base">close</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-gray-400 dark:text-gray-500">
                      {tr('已勾选 {n} 个文件，共 {pages} 页（按列表顺序合并）', {
                        n: files.filter((f) => f.selected).length,
                        pages: files.filter((f) => f.selected).reduce((sum, f) => sum + f.pageCount, 0),
                      })}
                    </p>
                    <button type="button" onClick={() => void handleMerge()} disabled={busy} className={primaryButtonClass}>
                      <span className="material-symbols-outlined text-base">merge</span>
                      {busy ? tr('处理中...') : tr('合并并下载')}
                    </button>
                  </div>
                </>
              )}

              {mode === 'split' && activeFile && (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center gap-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/30 px-3 py-2.5">
                    <span className="material-symbols-outlined text-xl text-primary">picture_as_pdf</span>
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{activeFile.name}</span>
                    <span className="text-xs text-gray-400 dark:text-gray-500">{tr('共 {n} 页 · {size}', { n: activeFile.pageCount, size: formatSize(activeFile.size) })}</span>
                  </div>
                  <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                    <input type="checkbox" checked={splitByPage} onChange={(e) => setSplitByPage(e.target.checked)} className="accent-primary" />
                    {tr('每页拆成单独 PDF（打包为 ZIP 下载）')}
                  </label>
                  {!splitByPage && (
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{tr('页码范围')}</label>
                      <input
                        type="text"
                        value={rangeText}
                        onChange={(e) => setRangeText(e.target.value)}
                        placeholder={tr('例如 1-3,5,8-10')}
                        className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-3 py-2 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                      <p className="text-xs text-gray-400 dark:text-gray-500">{tr('支持单页、连字符范围与逗号分隔，留空结尾表示到最后一页。')}</p>
                    </div>
                  )}
                  <div className="flex justify-end">
                    <button type="button" onClick={() => void handleSplit()} disabled={busy} className={primaryButtonClass}>
                      <span className="material-symbols-outlined text-base">call_split</span>
                      {busy ? tr('处理中...') : tr('拆分并下载')}
                    </button>
                  </div>
                </div>
              )}

              {mode === 'pages' && activeFile && (
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{tr('取消勾选删除页面，点击旋转按钮调整方向')}</p>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => setFiles((prev) => prev.map((f) => (f === activeFile ? { ...f, pages: f.pages.map((p) => ({ ...p, keep: true, rotation: 0 })) } : f)))} className={ghostButtonClass}>{tr('重置')}</button>
                      <button type="button" onClick={() => void applyPageEdits()} disabled={busy} className={primaryButtonClass}>
                        <span className="material-symbols-outlined text-base">download</span>
                        {busy ? tr('处理中...') : tr('导出 PDF')}
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 md:grid-cols-7">
                    {activeFile.pages.map((page) => (
                      <div key={page.index} className={`flex flex-col items-center gap-2 rounded-lg border p-3 ${page.keep ? 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/40' : 'border-dashed border-gray-300 dark:border-gray-700 opacity-50'}`}>
                        <input type="checkbox" checked={page.keep} onChange={() => togglePage(page.index)} className="accent-primary" />
                        <span className="material-symbols-outlined text-2xl text-primary" style={{ transform: `rotate(${page.rotation}deg)` }}>picture_as_pdf</span>
                        <span className="text-xs text-gray-600 dark:text-gray-300">{tr('第 {n} 页', { n: page.index + 1 })}</span>
                        <button type="button" onClick={() => rotatePage(page.index)} className={ghostButtonClass}>
                          <span className="material-symbols-outlined text-base">rotate_right</span>
                          {page.rotation ? `${page.rotation}°` : tr('旋转')}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PdfMergeSplitTool;
