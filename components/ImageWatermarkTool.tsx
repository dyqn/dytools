import React, { useCallback, useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type WatermarkKind = 'text' | 'image';
type Position = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left' | 'center' | 'tile';
type OutputFormat = 'image/jpeg' | 'image/png' | 'image/webp';

interface SourceImage {
  id: string;
  file: File;
  url: string;
}

interface WatermarkOptions {
  kind: WatermarkKind;
  text: string;
  color: string;
  fontSizeRatio: number;
  opacity: number;
  rotation: number;
  position: Position;
  paddingRatio: number;
  logoScale: number;
  format: OutputFormat;
  quality: number;
}

const formatSize = (size: number): string =>
  size < 1024 ? `${size} B` : size < 1024 * 1024 ? `${(size / 1024).toFixed(1)} KB` : `${(size / 1024 / 1024).toFixed(2)} MB`;

const loadImage = (src: string): Promise<HTMLImageElement> => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = reject;
  img.src = src;
});

const drawWatermark = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: WatermarkOptions,
  logo: HTMLImageElement | null,
) => {
  const base = Math.max(width, height);
  const fontSize = Math.max(12, Math.round(base * options.fontSizeRatio));
  const padding = Math.round(base * options.paddingRatio);
  ctx.save();
  ctx.globalAlpha = options.opacity;

  if (options.kind === 'image' && logo) {
    const logoWidth = Math.max(24, Math.round(width * options.logoScale));
    const logoHeight = Math.round(logoWidth * (logo.naturalHeight / Math.max(1, logo.naturalWidth)));
    ctx.translate(width / 2, height / 2);
    ctx.rotate((options.rotation * Math.PI) / 180);
    if (options.position === 'tile') {
      const stepX = logoWidth + padding * 2;
      const stepY = logoHeight + padding * 2;
      const diag = Math.hypot(width, height);
      for (let y = -diag; y < diag; y += stepY) {
        for (let x = -diag; x < diag; x += stepX) {
          ctx.drawImage(logo, x, y, logoWidth, logoHeight);
        }
      }
    } else {
      let x = 0;
      let y = 0;
      switch (options.position) {
        case 'top-left': x = -width / 2 + padding; y = -height / 2 + padding; break;
        case 'top-right': x = width / 2 - padding - logoWidth; y = -height / 2 + padding; break;
        case 'bottom-left': x = -width / 2 + padding; y = height / 2 - padding - logoHeight; break;
        case 'bottom-right': x = width / 2 - padding - logoWidth; y = height / 2 - padding - logoHeight; break;
        default: x = -logoWidth / 2; y = -logoHeight / 2;
      }
      ctx.drawImage(logo, x, y, logoWidth, logoHeight);
    }
    ctx.restore();
    return;
  }

  const text = options.text.trim();
  if (!text) {
    ctx.restore();
    return;
  }
  ctx.font = `600 ${fontSize}px system-ui, -apple-system, "Microsoft YaHei", sans-serif`;
  ctx.fillStyle = options.color;
  ctx.textBaseline = 'top';
  const textWidth = ctx.measureText(text).width;

  if (options.position === 'tile') {
    ctx.translate(width / 2, height / 2);
    ctx.rotate((options.rotation * Math.PI) / 180);
    const stepX = textWidth + padding * 2;
    const stepY = fontSize + padding * 2;
    const diag = Math.hypot(width, height);
    for (let y = -diag; y < diag; y += stepY) {
      for (let x = -diag; x < diag; x += stepX) {
        ctx.fillText(text, x, y);
      }
    }
  } else {
    let x = padding;
    let y = padding;
    switch (options.position) {
      case 'top-left': x = padding; y = padding; break;
      case 'top-right': x = width - padding - textWidth; y = padding; break;
      case 'bottom-left': x = padding; y = height - padding - fontSize; break;
      case 'bottom-right': x = width - padding - textWidth; y = height - padding - fontSize; break;
      default: x = (width - textWidth) / 2; y = (height - fontSize) / 2;
    }
    ctx.translate(x + textWidth / 2, y + fontSize / 2);
    ctx.rotate((options.rotation * Math.PI) / 180);
    ctx.fillText(text, -textWidth / 2, -fontSize / 2);
  }
  ctx.restore();
};

const renderImage = async (
  source: SourceImage,
  options: WatermarkOptions,
  logo: HTMLImageElement | null,
): Promise<Blob> => {
  const img = await loadImage(source.url);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');
  if (options.format === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0);
  drawWatermark(ctx, canvas.width, canvas.height, options, logo);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('encode failed'))), options.format, options.quality);
  });
};

const ImageWatermarkTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, show } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<SourceImage[]>([]);
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [options, setOptions] = useState<WatermarkOptions>({
    kind: 'text',
    text: '© 多元工具箱',
    color: '#ffffff',
    fontSizeRatio: 0.04,
    opacity: 0.65,
    rotation: -20,
    position: 'tile',
    paddingRatio: 0.03,
    logoScale: 0.18,
    format: 'image/jpeg',
    quality: 0.92,
  });
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);

  const imagesRef = useRef(images);
  imagesRef.current = images;
  const logoUrlRef = useRef(logoUrl);
  logoUrlRef.current = logoUrl;
  const previewUrlRef = useRef(previewUrl);
  previewUrlRef.current = previewUrl;

  useEffect(() => () => {
    imagesRef.current.forEach((item) => URL.revokeObjectURL(item.url));
    if (logoUrlRef.current) URL.revokeObjectURL(logoUrlRef.current);
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const first = images[0];
    if (!first) {
      setPreviewUrl('');
      return;
    }
    const run = async () => {
      const logo = logoUrl ? await loadImage(logoUrl).catch(() => null) : null;
      const blob = await renderImage(first, options, logo).catch(() => null);
      if (cancelled) return;
      if (blob) {
        setPreviewUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob); });
      }
    };
    void run();
    return () => { cancelled = true; };
  }, [images, logoUrl, options]);

  const handleFiles = useCallback((fileList: FileList | File[]) => {
    const list = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (!list.length) {
      show(tr('请选择图片文件'), 'error');
      return;
    }
    setImages((prev) => [
      ...prev,
      ...list.map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        url: URL.createObjectURL(file),
      })),
    ]);
    show(tr('已添加 {n} 张图片', { n: list.length }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [show, tr]);

  const handleLogo = useCallback((file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    setLogoUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(file); });
    setLogoFile(file);
    if (logoInputRef.current) logoInputRef.current.value = '';
  }, []);

  const update = useCallback(<K extends keyof WatermarkOptions>(key: K, value: WatermarkOptions[K]) => {
    setOptions((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleDownloadAll = useCallback(async () => {
    if (!images.length) return;
    if (options.kind === 'text' && !options.text.trim()) {
      show(tr('请输入水印文字'), 'error');
      return;
    }
    if (options.kind === 'image' && !logoUrl) {
      show(tr('请先上传水印图片'), 'error');
      return;
    }
    setBusy(true);
    try {
      const logo = logoUrl ? await loadImage(logoUrl) : null;
      const ext = options.format === 'image/jpeg' ? 'jpg' : options.format === 'image/png' ? 'png' : 'webp';
      const zip = new JSZip();
      for (let i = 0; i < images.length; i++) {
        const item = images[i];
        const blob = await renderImage(item, options, logo);
        const name = `${item.file.name.replace(/\.[^.]+$/, '')}_watermark.${ext}`;
        zip.file(name, blob);
      }
      const archive = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(archive);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'watermarked_images.zip';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      show(tr('已打包导出 {n} 张图片', { n: images.length }));
    } catch {
      show(tr('处理失败，请检查图片格式'), 'error');
    } finally {
      setBusy(false);
    }
  }, [images, logoUrl, options, show, tr]);

  const ghostButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors';
  const primaryButtonClass = 'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-primary text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity';
  const tabButtonClass = (active: boolean) => `px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${active ? 'bg-primary text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`;

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('图片批量加水印')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('批量给照片添加文字或 Logo 水印，支持平铺、四角与居中，本地处理并打包下载。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => fileInputRef.current?.click()} className={ghostButtonClass}>
              <span className="material-symbols-outlined text-base">add_photo_alternate</span>
              {tr('选择图片（可多选）')}
            </button>
            {images.length > 0 && (
              <button type="button" onClick={() => setImages([])} className={ghostButtonClass}>
                <span className="material-symbols-outlined text-base">delete</span>
                {tr('清空')}
              </button>
            )}
          </div>
          <span className="text-xs text-gray-400 dark:text-gray-500">{tr('已添加 {n} 张 · 全部本地处理', { n: images.length })}</span>
          <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { if (e.target.files) handleFiles(e.target.files); }} />
        </div>

        <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-[320px_1fr]">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-1 rounded-lg bg-gray-100 dark:bg-gray-900/60 p-1">
              <button type="button" onClick={() => update('kind', 'text')} className={tabButtonClass(options.kind === 'text')}>{tr('文字水印')}</button>
              <button type="button" onClick={() => update('kind', 'image')} className={tabButtonClass(options.kind === 'image')}>{tr('图片水印')}</button>
            </div>

            {options.kind === 'text' ? (
              <div className="flex flex-col gap-2">
                <label className="text-xs text-gray-500 dark:text-gray-400">{tr('水印文字')}</label>
                <input
                  type="text"
                  value={options.text}
                  onChange={(e) => update('text', e.target.value)}
                  className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-3 py-2 text-sm text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
                <div className="flex items-center gap-2">
                  <label className="text-xs text-gray-500 dark:text-gray-400">{tr('颜色')}</label>
                  <input type="color" value={options.color} onChange={(e) => update('color', e.target.value)} className="h-8 w-12 cursor-pointer rounded border border-gray-200 dark:border-gray-700 bg-transparent" />
                  <span className="font-mono text-xs text-gray-400">{options.color}</span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <button type="button" onClick={() => logoInputRef.current?.click()} className={ghostButtonClass}>
                  <span className="material-symbols-outlined text-base">image</span>
                  {tr('选择 Logo 图片')}
                </button>
                {logoFile && <span className="text-xs text-gray-400 dark:text-gray-500">{tr('当前 Logo：{name}', { name: logoFile.name })}</span>}
                <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleLogo(e.target.files?.[0])} />
              </div>
            )}

            <div className="flex flex-col gap-2">
              <label className="text-xs text-gray-500 dark:text-gray-400">{tr('位置')}</label>
              <select
                value={options.position}
                onChange={(e) => update('position', e.target.value as Position)}
                className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-3 py-2 text-sm text-gray-900 dark:text-gray-100"
              >
                <option value="tile">{tr('全图平铺')}</option>
                <option value="bottom-right">{tr('右下角')}</option>
                <option value="bottom-left">{tr('左下角')}</option>
                <option value="top-right">{tr('右上角')}</option>
                <option value="top-left">{tr('左上角')}</option>
                <option value="center">{tr('居中')}</option>
              </select>
            </div>

            <div className="flex flex-col gap-3 rounded-lg border border-gray-200 dark:border-gray-700 p-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-500 dark:text-gray-400">{tr('不透明度 {n}%', { n: Math.round(options.opacity * 100) })}</label>
                <input type="range" min={0.1} max={1} step={0.05} value={options.opacity} onChange={(e) => update('opacity', Number(e.target.value))} className="accent-primary" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-500 dark:text-gray-400">{tr('旋转角度 {n}°', { n: options.rotation })}</label>
                <input type="range" min={-45} max={45} step={5} value={options.rotation} onChange={(e) => update('rotation', Number(e.target.value))} className="accent-primary" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-500 dark:text-gray-400">{tr('边距 / 平铺间距 {n}%', { n: Math.round(options.paddingRatio * 100) })}</label>
                <input type="range" min={0.01} max={0.12} step={0.01} value={options.paddingRatio} onChange={(e) => update('paddingRatio', Number(e.target.value))} className="accent-primary" />
              </div>
              {options.kind === 'text' ? (
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-500 dark:text-gray-400">{tr('字号占长边 {n}%', { n: Math.round(options.fontSizeRatio * 100) })}</label>
                  <input type="range" min={0.015} max={0.12} step={0.005} value={options.fontSizeRatio} onChange={(e) => update('fontSizeRatio', Number(e.target.value))} className="accent-primary" />
                </div>
              ) : (
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-500 dark:text-gray-400">{tr('Logo 宽度占比 {n}%', { n: Math.round(options.logoScale * 100) })}</label>
                  <input type="range" min={0.05} max={0.5} step={0.01} value={options.logoScale} onChange={(e) => update('logoScale', Number(e.target.value))} className="accent-primary" />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-end gap-2 rounded-lg border border-gray-200 dark:border-gray-700 p-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-500 dark:text-gray-400">{tr('输出格式')}</label>
                <select value={options.format} onChange={(e) => update('format', e.target.value as OutputFormat)} className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-2 py-1.5 text-sm text-gray-900 dark:text-gray-100">
                  <option value="image/jpeg">JPG</option>
                  <option value="image/png">PNG</option>
                  <option value="image/webp">WebP</option>
                </select>
              </div>
              {options.format !== 'image/png' && (
                <div className="flex flex-col gap-1 flex-1 min-w-[100px]">
                  <label className="text-xs text-gray-500 dark:text-gray-400">{tr('画质 {n}%', { n: Math.round(options.quality * 100) })}</label>
                  <input type="range" min={0.5} max={1} step={0.01} value={options.quality} onChange={(e) => update('quality', Number(e.target.value))} className="accent-primary" />
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">{tr('效果预览')}</h3>
              <button type="button" onClick={() => void handleDownloadAll()} disabled={busy || !images.length} className={primaryButtonClass}>
                <span className="material-symbols-outlined text-base">download</span>
                {busy ? tr('处理中...') : tr('批量加水印并下载 ZIP')}
              </button>
            </div>
            {images.length === 0 ? (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files); }}
                onClick={() => fileInputRef.current?.click()}
                className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/30 py-24 text-center hover:border-primary/60 transition-colors"
              >
                <span className="material-symbols-outlined text-4xl text-gray-400">branding_watermark</span>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-200">{tr('点击选择或拖入图片（支持批量）')}</p>
                <p className="text-xs text-gray-400 dark:text-gray-500">{tr('图片仅在浏览器本地绘制水印，不会上传')}</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/30 p-4 min-h-[280px]">
                  {previewUrl ? <img src={previewUrl} alt={tr('水印预览')} className="max-h-[420px] max-w-full object-contain rounded" /> : <span className="text-xs text-gray-400">{tr('正在生成预览...')}</span>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {images.map((item) => (
                    <div key={item.id} className="flex items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/30 px-2.5 py-1.5 text-xs text-gray-600 dark:text-gray-300">
                      <span className="max-w-[140px] truncate">{item.file.name}</span>
                      <span className="text-gray-400">{formatSize(item.file.size)}</span>
                      <button type="button" onClick={() => {
                        setImages((prev) => {
                          const target = prev.find((x) => x.id === item.id);
                          if (target) URL.revokeObjectURL(target.url);
                          return prev.filter((x) => x.id !== item.id);
                        });
                      }} className="text-gray-400 hover:text-red-500">
                        <span className="material-symbols-outlined text-sm">close</span>
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageWatermarkTool;
