import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';
import JSZip from 'jszip';

export interface PhotoPreset {
  id: string;
  label: string;
  w: number;
  h: number;
}

export const PHOTO_PRESETS: PhotoPreset[] = [
  { id: 'one', label: '一寸', w: 295, h: 413 },
  { id: 'small-one', label: '小一寸', w: 260, h: 378 },
  { id: 'big-one', label: '大一寸', w: 390, h: 567 },
  { id: 'two', label: '二寸', w: 413, h: 626 },
  { id: 'small-two', label: '小二寸', w: 413, h: 531 },
  { id: 'passport', label: '护照 / 签证', w: 390, h: 567 },
  { id: 'us-visa', label: '美签 51×51', w: 600, h: 600 },
  { id: 'social', label: '社保卡', w: 358, h: 441 },
  { id: 'idcard', label: '身份证 26×32', w: 307, h: 378 },
];

export const BG_COLORS: { id: string; label: string; hex: string }[] = [
  { id: 'none', label: '不换底', hex: '' },
  { id: 'white', label: '白底', hex: '#ffffff' },
  { id: 'blue', label: '蓝底', hex: '#438edb' },
  { id: 'red', label: '红底', hex: '#d23135' },
  { id: 'gray', label: '浅灰', hex: '#e8e8e8' },
];

export const PAPER_PRESETS = [
  { id: '6inch', label: '6 寸相纸', w: 1200, h: 1800 },
  { id: 'a4', label: 'A4', w: 2480, h: 3508 },
];

type RGB = [number, number, number];

const hexToRgb = (hex: string): RGB => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

/** 按比例居中裁剪并绘制到目标画布；zoom>1 放大，offset 为归一化平移量。 */
export const drawCrop = (
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  srcW: number,
  srcH: number,
  outW: number,
  outH: number,
  zoom: number,
  offsetX: number,
  offsetY: number,
): void => {
  const scale = Math.max(outW / srcW, outH / srcH) * zoom;
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const dx = (outW - drawW) / 2 + offsetX * outW;
  const dy = (outH - drawH) / 2 + offsetY * outH;
  ctx.drawImage(img, 0, 0, srcW, srcH, dx, dy, drawW, drawH);
};

export const sampleCornerColor = (data: Uint8ClampedArray, w: number, h: number): RGB => {
  const step = Math.max(1, Math.floor(Math.min(w, h) / 24));
  const points: number[] = [];
  for (let i = 0; i < step; i++) {
    for (let j = 0; j < step; j++) {
      points.push((i * w + j) * 4);
      points.push((i * w + (w - 1 - j)) * 4);
      points.push(((h - 1 - i) * w + j) * 4);
      points.push(((h - 1 - i) * w + (w - 1 - j)) * 4);
    }
  }
  let r = 0; let g = 0; let b = 0;
  points.forEach((p) => { r += data[p]; g += data[p + 1]; b += data[p + 2]; });
  const n = points.length;
  return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
};

/** 以四角采样色为基准替换纯色背景，带羽化过渡，保留前景不变。 */
export const replaceBackground = (
  data: Uint8ClampedArray,
  w: number,
  h: number,
  target: RGB,
  tolerance: number,
  feather: number,
): Uint8ClampedArray => {
  const bg = sampleCornerColor(data, w, h);
  const out = new Uint8ClampedArray(data);
  const inner = Math.max(0, tolerance - feather);
  for (let p = 0; p < out.length; p += 4) {
    const dr = out[p] - bg[0];
    const dg = out[p + 1] - bg[1];
    const db = out[p + 2] - bg[2];
    const dist = Math.sqrt(dr * dr + dg * dg + db * db) / Math.sqrt(3);
    const alpha = dist <= inner ? 0 : dist >= tolerance ? 1 : (dist - inner) / Math.max(1, feather);
    if (alpha === 0) {
      out[p] = target[0]; out[p + 1] = target[1]; out[p + 2] = target[2];
    } else if (alpha < 1) {
      out[p] = Math.round(target[0] + (out[p] - target[0]) * alpha);
      out[p + 1] = Math.round(target[1] + (out[p + 1] - target[1]) * alpha);
      out[p + 2] = Math.round(target[2] + (out[p + 2] - target[2]) * alpha);
    }
    out[p + 3] = 255;
  }
  return out;
};

const canvasToBlob = (canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> =>
  new Promise((resolve, reject) => canvas.toBlob(
    (b) => (b ? resolve(b) : reject(new Error('toBlob failed'))),
    type,
    quality,
  ));

/**
 * 二分搜索 JPEG 质量使文件不超过目标体积；若最低质量仍超标，
 * 则按比例缩小画布后重试，返回最终 blob 与实际画布。
 */
export const compressToTarget = async (
  canvas: HTMLCanvasElement,
  targetKB: number,
  format: 'image/jpeg' | 'image/png',
): Promise<{ blob: Blob; canvas: HTMLCanvasElement }> => {
  const budget = targetKB * 1024;
  if (!targetKB || format !== 'image/jpeg') {
    return { blob: await canvasToBlob(canvas, format, 0.92), canvas };
  }
  let work = canvas;
  for (let shrink = 0; shrink < 6; shrink++) {
    let lo = 0.2; let hi = 0.96; let best: Blob | null = null;
    for (let i = 0; i < 11; i++) {
      const mid = (lo + hi) / 2;
      const blob = await canvasToBlob(work, 'image/jpeg', mid);
      if (blob.size <= budget) { best = blob; lo = mid; } else { hi = mid; }
    }
    if (best) return { blob: best, canvas: work };
    const ratio = 0.88;
    const small = document.createElement('canvas');
    small.width = Math.max(1, Math.round(work.width * ratio));
    small.height = Math.max(1, Math.round(work.height * ratio));
    small.getContext('2d')?.drawImage(work, 0, 0, small.width, small.height);
    work = small;
  }
  return { blob: await canvasToBlob(work, 'image/jpeg', 0.2), canvas: work };
};

/** 把单张证件照按最多可容纳的行列排到相纸上，返回打印版画布。 */
export const buildPrintSheet = (
  photo: HTMLCanvasElement,
  paperW: number,
  paperH: number,
): HTMLCanvasElement => {
  const sheet = document.createElement('canvas');
  sheet.width = paperW; sheet.height = paperH;
  const ctx = sheet.getContext('2d');
  if (!ctx) return sheet;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, paperW, paperH);
  const margin = Math.round(Math.min(paperW, paperH) * 0.025);
  const gap = Math.round(Math.min(paperW, paperH) * 0.012);
  const cols = Math.max(1, Math.floor((paperW - margin * 2 + gap) / (photo.width + gap)));
  const rows = Math.max(1, Math.floor((paperH - margin * 2 + gap) / (photo.height + gap)));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = margin + c * (photo.width + gap);
      const y = margin + r * (photo.height + gap);
      ctx.drawImage(photo, 0, 0, photo.width, photo.height, x, y, photo.width, photo.height);
      ctx.strokeStyle = '#dddddd';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, photo.width, photo.height);
    }
  }
  return sheet;
};

const IdPhotoTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, show, copy } = useToast();
  const [source, setSource] = useState<{ img: HTMLImageElement; url: string; name: string } | null>(null);
  const [preset, setPreset] = useState<string>('one');
  const [customW, setCustomW] = useState<number>(295);
  const [customH, setCustomH] = useState<number>(413);
  const [bg, setBg] = useState<string>('none');
  const [customBg, setCustomBg] = useState<string>('#438edb');
  const [tolerance, setTolerance] = useState<number>(42);
  const [zoom, setZoom] = useState<number>(1);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [targetKB, setTargetKB] = useState<number>(0);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png'>('image/jpeg');
  const [paper, setPaper] = useState<string>('6inch');
  const [busy, setBusy] = useState<boolean>(false);
  const [result, setResult] = useState<{ url: string; blob: Blob; w: number; h: number } | null>(null);
  const resultCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const resultUrlRef = useRef<string>('');

  const size = useMemo(() => {
    const p = PHOTO_PRESETS.find((x) => x.id === preset);
    return p ? { w: p.w, h: p.h } : { w: Math.max(1, customW), h: Math.max(1, customH) };
  }, [preset, customW, customH]);

  useEffect(() => () => {
    if (source) URL.revokeObjectURL(source.url);
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
  }, [source]);

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) { show(tr('请选择图片文件'), 'error'); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setSource((prev) => { if (prev) URL.revokeObjectURL(prev.url); return { img, url, name: file.name }; });
      setResult(null);
      show(tr('已载入 {name}', { name: file.name }));
    };
    img.onerror = () => { URL.revokeObjectURL(url); show(tr('图片读取失败'), 'error'); };
    img.src = url;
  }, [show, tr]);

  const generate = useCallback(async () => {
    if (!source) { show(tr('请先上传照片'), 'error'); return; }
    setBusy(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = size.w; canvas.height = size.h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('no ctx');
      if (format === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, size.w, size.h); }
      drawCrop(ctx, source.img, source.img.naturalWidth, source.img.naturalHeight, size.w, size.h, zoom, offsetX, offsetY);
      if (bg !== 'none') {
        const hex = bg === 'custom' ? customBg : (BG_COLORS.find((c) => c.id === bg)?.hex ?? '#ffffff');
        const imageData = ctx.getImageData(0, 0, size.w, size.h);
        const replaced = replaceBackground(imageData.data, size.w, size.h, hexToRgb(hex), tolerance, Math.round(tolerance * 0.45));
        imageData.data.set(replaced);
        ctx.putImageData(imageData, 0, 0);
      }
      const { blob, canvas: finalCanvas } = await compressToTarget(canvas, targetKB, format);
      resultCanvasRef.current = finalCanvas;
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      const url = URL.createObjectURL(blob);
      resultUrlRef.current = url;
      setResult({ url, blob, w: finalCanvas.width, h: finalCanvas.height });
    } catch {
      show(tr('生成失败，请换一张图片重试'), 'error');
    } finally {
      setBusy(false);
    }
  }, [source, size, bg, customBg, tolerance, zoom, offsetX, offsetY, targetKB, format, show, tr]);

  const downloadBlob = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const downloadResult = () => {
    if (!result) return;
    const ext = format === 'image/png' ? 'png' : 'jpg';
    downloadBlob(result.blob, `id-photo-${result.w}x${result.h}.${ext}`);
  };

  const downloadSheet = async () => {
    if (!resultCanvasRef.current) { show(tr('请先生成证件照'), 'error'); return; }
    const p = PAPER_PRESETS.find((x) => x.id === paper) ?? PAPER_PRESETS[0];
    const sheet = buildPrintSheet(resultCanvasRef.current, p.w, p.h);
    const blob = await canvasToBlob(sheet, 'image/jpeg', 0.92);
    downloadBlob(blob, `id-photo-sheet-${p.id}.jpg`);
  };

  const downloadBundle = async () => {
    if (!result) { show(tr('请先生成证件照'), 'error'); return; }
    const zip = new JSZip();
    const ext = format === 'image/png' ? 'png' : 'jpg';
    zip.file(`id-photo-${result.w}x${result.h}.${ext}`, result.blob);
    const p = PAPER_PRESETS.find((x) => x.id === paper) ?? PAPER_PRESETS[0];
    if (resultCanvasRef.current) {
      const sheet = buildPrintSheet(resultCanvasRef.current, p.w, p.h);
      zip.file(`sheet-${p.id}.jpg`, await canvasToBlob(sheet, 'image/jpeg', 0.92));
    }
    downloadBlob(await zip.generateAsync({ type: 'blob' }), 'id-photo-bundle.zip');
  };

  const inputClass = 'rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/60 px-3 py-1.5 text-xs text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none';
  const ghostButton = 'flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors';

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('证件照制作与指定 KB 压缩')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('一寸、二寸等常用尺寸一键裁剪，可换底色并精确压到报名系统要求的 KB 以内，全程本地处理不上传。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-gray-200 dark:border-gray-700/50">
          <label className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-white cursor-pointer">
            <span className="material-symbols-outlined text-base">upload</span>{tr('选择照片')}
            <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }} />
          </label>
          {source && <span className="text-xs text-gray-500 dark:text-gray-400">{source.name} · {source.img.naturalWidth}×{source.img.naturalHeight}</span>}
          <div className="ml-auto flex items-center gap-2">
            <label className="flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-300">
              {tr('排版相纸')}
              <select value={paper} onChange={(e) => setPaper(e.target.value)} className={inputClass}>
                {PAPER_PRESETS.map((p) => <option key={p.id} value={p.id}>{tr(p.label)}</option>)}
              </select>
            </label>
            <button type="button" onClick={generate} disabled={busy || !source} className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy ? tr('处理中...') : tr('生成证件照')}</button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-4">
          {PHOTO_PRESETS.map((p) => (
            <button key={p.id} type="button" onClick={() => setPreset(p.id)} className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${preset === p.id ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-900/60 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800'}`}>
              {tr(p.label)} <span className="opacity-70">{p.w}×{p.h}</span>
            </button>
          ))}
          <button type="button" onClick={() => setPreset('custom')} className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${preset === 'custom' ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-900/60 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800'}`}>{tr('自定义')}</button>
        </div>

        <div className="mt-4 grid gap-5 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('原图')}</label>
              <div className="flex min-h-64 items-center justify-center overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60">
                {source ? <img src={source.url} alt="source" className="max-h-72 max-w-full object-contain" /> : <span className="text-xs text-gray-400">{tr('请先选择一张照片')}</span>}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('生成结果')} {result && `· ${result.w}×${result.h} · ${(result.blob.size / 1024).toFixed(1)} KB`}</label>
                {result && <button type="button" onClick={() => copy(`${result.w}×${result.h} / ${(result.blob.size / 1024).toFixed(1)} KB`, tr('已复制'), tr('复制失败'))} className={ghostButton}>{tr('复制规格')}</button>}
              </div>
              <div className="flex min-h-64 items-center justify-center overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 p-3">
                {result ? <img src={result.url} alt="result" className="max-h-72 max-w-full object-contain shadow" /> : <span className="text-xs text-gray-400">{tr('转换结果将显示在此处')}</span>}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-300">
                {tr('宽度 (px)')}
                <input type="number" min={1} max={4000} value={size.w} onChange={(e) => { setPreset('custom'); setCustomW(Number(e.target.value) || 1); }} className={inputClass} />
              </label>
              <label className="flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-300">
                {tr('高度 (px)')}
                <input type="number" min={1} max={4000} value={size.h} onChange={(e) => { setPreset('custom'); setCustomH(Number(e.target.value) || 1); }} className={inputClass} />
              </label>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('背景底色')}</label>
              <div className="flex flex-wrap items-center gap-2">
                {BG_COLORS.map((c) => (
                  <button key={c.id} type="button" onClick={() => setBg(c.id)} className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${bg === c.id ? 'border-primary bg-primary/10 text-primary' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'}`}>
                    {c.hex && <span className="h-3 w-3 rounded-full border border-gray-300" style={{ background: c.hex }} />}{tr(c.label)}
                  </button>
                ))}
                <button type="button" onClick={() => setBg('custom')} className={`rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${bg === 'custom' ? 'border-primary bg-primary/10 text-primary' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'}`}>{tr('自定义')}</button>
                {bg === 'custom' && <input type="color" value={customBg} onChange={(e) => setCustomBg(e.target.value)} className="h-8 w-10 cursor-pointer rounded border border-gray-200 dark:border-gray-700" />}
              </div>
              {bg !== 'none' && (
                <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                  {tr('换底容差')} <input type="range" min={10} max={110} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="flex-1 accent-primary" /> <span className="w-8 text-right font-mono">{tolerance}</span>
                </label>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('裁剪调整')}</label>
              <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">{tr('缩放')}<input type="range" min={1} max={2.5} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="flex-1 accent-primary" /><span className="w-10 text-right font-mono">{zoom.toFixed(2)}</span></label>
              <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">{tr('水平')}<input type="range" min={-0.5} max={0.5} step={0.02} value={offsetX} onChange={(e) => setOffsetX(Number(e.target.value))} className="flex-1 accent-primary" /><span className="w-10 text-right font-mono">{offsetX.toFixed(2)}</span></label>
              <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">{tr('垂直')}<input type="range" min={-0.5} max={0.5} step={0.02} value={offsetY} onChange={(e) => setOffsetY(Number(e.target.value))} className="flex-1 accent-primary" /><span className="w-10 text-right font-mono">{offsetY.toFixed(2)}</span></label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-300">
                {tr('目标体积 (KB，0 = 不限制)')}
                <input type="number" min={0} max={10000} value={targetKB} onChange={(e) => setTargetKB(Math.max(0, Number(e.target.value) || 0))} className={inputClass} />
              </label>
              <label className="flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-300">
                {tr('输出格式')}
                <select value={format} onChange={(e) => setFormat(e.target.value as 'image/jpeg' | 'image/png')} className={inputClass}>
                  <option value="image/jpeg">JPG</option>
                  <option value="image/png">PNG</option>
                </select>
              </label>
            </div>
            {targetKB > 0 && format === 'image/png' && <p className="text-xs text-amber-600 dark:text-amber-400">{tr('PNG 不支持质量压缩，指定体积时建议改用 JPG。')}</p>}

            <div className="flex flex-wrap gap-2 border-t border-gray-200 dark:border-gray-700/50 pt-4">
              <button type="button" onClick={downloadResult} disabled={!result} className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><span className="material-symbols-outlined text-base">download</span>{tr('下载证件照')}</button>
              <button type="button" onClick={downloadSheet} disabled={!result} className={ghostButton}>{tr('下载排版照')}</button>
              <button type="button" onClick={downloadBundle} disabled={!result} className={ghostButton}>{tr('打包下载 ZIP')}</button>
            </div>
          </div>
        </div>

        <p className="mt-5 border-t border-gray-200 dark:border-gray-700/50 pt-4 text-xs text-gray-500 dark:text-gray-400">{tr('像素按 300 DPI 常用规格预设；指定 KB 时用二分法自动寻找最高可用 JPG 质量，仍超标则等比缩小后重试。原图与结果都只在浏览器内存中处理。')}</p>
      </div>
    </div>
  );
};

export default IdPhotoTool;
