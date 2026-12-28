import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as ExifReader from 'exifreader';
import type { ExpandedTags } from 'exifreader';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type OutputFormat = 'image/jpeg' | 'image/png' | 'image/webp';

interface MetaRow {
  group: string;
  key: string;
  description: string;
  sensitive: boolean;
}

const SENSITIVE_KEYS = /gps|latitude|longitude|location|make|model|serial|owner|artist|copyright|datetime|date/i;

const formatSize = (size: number): string =>
  size < 1024 ? `${size} B` : size < 1024 * 1024 ? `${(size / 1024).toFixed(1)} KB` : `${(size / 1024 / 1024).toFixed(2)} MB`;

const flattenTags = (tags: ExpandedTags): MetaRow[] =>
  Object.entries(tags).flatMap(([group, groupValue]) => {
    if (!groupValue || typeof groupValue !== 'object') return [];
    return Object.entries(groupValue as Record<string, unknown>)
      .map(([key, entry]) => {
        const raw = entry as { description?: string; value?: unknown } | string | number;
        const description = typeof raw === 'object' && raw !== null
          ? String(raw.description ?? (Array.isArray(raw.value) ? raw.value.join(', ') : raw.value ?? ''))
          : String(raw ?? '');
        return {
          group,
          key,
          description: description.trim(),
          sensitive: SENSITIVE_KEYS.test(group) || SENSITIVE_KEYS.test(key),
        };
      })
      .filter((row) => row.description && row.description.length <= 200);
  });

const readExif = async (buffer: ArrayBuffer): Promise<MetaRow[]> => {
  try {
    const tags = await ExifReader.load(buffer, {
      async: true,
      expanded: true,
      includeUnknown: false,
    });
    return flattenTags(tags);
  } catch (error) {
    if (error instanceof ExifReader.errors.MetadataMissingError) return [];
    return [];
  }
};

const ExifCleanerTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, show } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>('');
  const [originalSize, setOriginalSize] = useState<number>(0);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [originalRows, setOriginalRows] = useState<MetaRow[]>([]);
  const [cleanedRows, setCleanedRows] = useState<MetaRow[]>([]);
  const [cleanedUrl, setCleanedUrl] = useState<string>('');
  const [cleanedSize, setCleanedSize] = useState<number>(0);
  const [format, setFormat] = useState<OutputFormat>('image/jpeg');
  const [quality, setQuality] = useState<number>(0.92);
  const [maxEdge, setMaxEdge] = useState<number>(0);
  const [busy, setBusy] = useState<boolean>(false);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (cleanedUrl) URL.revokeObjectURL(cleanedUrl);
  }, [previewUrl, cleanedUrl]);

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      show(tr('请选择图片文件'), 'error');
      return;
    }
    setBusy(true);
    try {
      const buffer = await file.arrayBuffer();
      const rows = await readExif(buffer.slice(0));
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setFileName(file.name);
      setOriginalSize(file.size);
      setOriginalRows(rows);
      setCleanedRows([]);
      setCleanedUrl('');
      setCleanedSize(0);
      show(tr('检测到 {n} 项元数据', { n: rows.length }));
    } catch {
      show(tr('读取图片失败'), 'error');
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }, [show, tr]);

  const handleClean = useCallback(async () => {
    if (!previewUrl || !fileName) return;
    setBusy(true);
    try {
      const image = new Image();
      image.src = previewUrl;
      await image.decode();
      let width = image.naturalWidth;
      let height = image.naturalHeight;
      if (maxEdge > 0 && Math.max(width, height) > maxEdge) {
        const scale = maxEdge / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('canvas unavailable');
      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(image, 0, 0, width, height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, format, quality));
      if (!blob) throw new Error('encode failed');
      const buffer = await blob.arrayBuffer();
      const rows = await readExif(buffer.slice(0));
      setCleanedRows(rows);
      setCleanedSize(blob.size);
      setCleanedUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob); });
      show(tr('已清除元数据，剩余 {n} 项', { n: rows.length }));
    } catch {
      show(tr('清除失败，请尝试更换输出格式'), 'error');
    } finally {
      setBusy(false);
    }
  }, [format, fileName, maxEdge, previewUrl, quality, show, tr]);

  const handleDownload = useCallback(() => {
    if (!cleanedUrl) return;
    const ext = format === 'image/jpeg' ? 'jpg' : format === 'image/png' ? 'png' : 'webp';
    const link = document.createElement('a');
    link.href = cleanedUrl;
    link.download = `${fileName.replace(/\.[^.]+$/, '')}_clean.${ext}`;
    link.click();
  }, [cleanedUrl, fileName, format]);

  const ghostButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors';
  const primaryButtonClass = 'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-primary text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity';

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('EXIF 查看与清除')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('查看照片里的 GPS 定位、拍摄设备与时间，一键擦除全部元数据，图片不上传服务器。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => fileInputRef.current?.click()} disabled={busy} className={ghostButtonClass}>
              <span className="material-symbols-outlined text-base">upload_file</span>
              {tr('选择图片')}
            </button>
            {fileName && (
              <span className="text-xs text-gray-400 dark:text-gray-500">{tr('{name} · {size}', { name: fileName, size: formatSize(originalSize) })}</span>
            )}
          </div>
          <span className="text-xs text-gray-400 dark:text-gray-500">{tr('敏感项已高亮标记')}</span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => { const file = e.target.files?.[0]; if (file) void handleFile(file); }}
          />
        </div>

        <div className="p-4 sm:p-6">
          {!previewUrl ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); const file = e.dataTransfer.files[0]; if (file) void handleFile(file); }}
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/30 py-20 text-center hover:border-primary/60 transition-colors"
            >
              <span className="material-symbols-outlined text-4xl text-gray-400">hide_image</span>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-200">{tr('点击选择或拖入照片')}</p>
              <p className="text-xs text-gray-400 dark:text-gray-500">{tr('支持 JPG / PNG / WebP，定位与设备信息仅在本地读取')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <h3 className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-white">
                    <span className="material-symbols-outlined text-xl">visibility</span>
                    {tr('原图元数据（{n} 项）', { n: originalRows.length })}
                  </h3>
                  <div className="max-h-[260px] overflow-y-auto rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/40 p-3">
                    {originalRows.length === 0 ? (
                      <p className="text-xs text-gray-400 dark:text-gray-500">{tr('未检测到 EXIF 元数据，这张图可能已被处理过。')}</p>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        {originalRows.map((row) => (
                          <div key={`${row.group}-${row.key}`} className={`flex items-start justify-between gap-3 rounded px-2 py-1 text-xs ${row.sensitive ? 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300' : 'text-gray-600 dark:text-gray-300'}`}>
                            <span className="font-mono shrink-0">{row.key}</span>
                            <span className="break-all text-right">{row.description}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 dark:border-gray-700 p-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-gray-500 dark:text-gray-400">{tr('输出格式')}</label>
                    <select value={format} onChange={(e) => setFormat(e.target.value as OutputFormat)} className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-2.5 py-1.5 text-sm text-gray-900 dark:text-gray-100">
                      <option value="image/jpeg">JPG</option>
                      <option value="image/png">PNG</option>
                      <option value="image/webp">WebP</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs text-gray-500 dark:text-gray-400">{tr('最大边长（0 = 原尺寸）')}</label>
                    <input type="number" min={0} step={100} value={maxEdge} onChange={(e) => setMaxEdge(Math.max(0, Number(e.target.value)))} className="w-28 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-2.5 py-1.5 text-sm text-gray-900 dark:text-gray-100" />
                  </div>
                  {format !== 'image/png' && (
                    <div className="flex flex-col gap-1 flex-1 min-w-[120px]">
                      <label className="text-xs text-gray-500 dark:text-gray-400">{tr('画质 {n}%', { n: Math.round(quality * 100) })}</label>
                      <input type="range" min={0.5} max={1} step={0.01} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="accent-primary" />
                    </div>
                  )}
                  <button type="button" onClick={() => void handleClean()} disabled={busy} className={primaryButtonClass}>
                    <span className="material-symbols-outlined text-base">delete_sweep</span>
                    {busy ? tr('处理中...') : tr('清除元数据')}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <h3 className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-white">
                  <span className="material-symbols-outlined text-xl">verified_user</span>
                  {tr('清除结果')}
                </h3>
                <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/40 p-4 flex flex-col gap-3">
                  <img src={cleanedUrl || previewUrl} alt={tr('图片预览')} className="max-h-64 w-full object-contain rounded" />
                  {cleanedUrl ? (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <span>{tr('清理后剩余 {n} 项元数据 · {size}', { n: cleanedRows.length, size: formatSize(cleanedSize) })}</span>
                        <span>{tr('体积变化 {n}%', { n: originalSize ? Math.round((cleanedSize - originalSize) / originalSize * 100) : 0 })}</span>
                      </div>
                      <button type="button" onClick={handleDownload} className={primaryButtonClass}>
                        <span className="material-symbols-outlined text-base">download</span>
                        {tr('下载清理后图片')}
                      </button>
                    </>
                  ) : (
                    <p className="text-xs text-gray-400 dark:text-gray-500">{tr('点击「清除元数据」后，通过 Canvas 重绘生成不含 EXIF / GPS 的新图片。')}</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExifCleanerTool;
