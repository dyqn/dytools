import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type RGB = [number, number, number];

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** 从四角各取一块区域的中位色，避免单点噪点影响 */
const sampleCorners = (data: Uint8ClampedArray, w: number, h: number, bg: RGB): RGB => {
  const size = Math.max(2, Math.min(12, Math.floor(Math.min(w, h) * 0.03)));
  const channels: number[][] = [[], [], []];
  const corners: [number, number][] = [
    [0, 0], [w - size, 0], [0, h - size], [w - size, h - size],
  ];
  for (const [x0, y0] of corners) {
    for (let y = y0; y < y0 + size && y < h; y++) {
      for (let x = x0; x < x0 + size && x < w; x++) {
        const i = (y * w + x) * 4;
        if (data[i + 3] < 128) continue;
        channels[0].push(data[i]);
        channels[1].push(data[i + 1]);
        channels[2].push(data[i + 2]);
      }
    }
  }
  const median = (arr: number[], fallback: number) => {
    if (!arr.length) return fallback;
    arr.sort((a, b) => a - b);
    return arr[Math.floor(arr.length / 2)];
  };
  return [median(channels[0], bg[0]), median(channels[1], bg[1]), median(channels[2], bg[2])];
};

const colorDistance = (r: number, g: number, b: number, bg: RGB): number =>
  Math.sqrt((r - bg[0]) ** 2 + (g - bg[1]) ** 2 + (b - bg[2]) ** 2) / Math.sqrt(3);

/** 按色差计算 alpha 并做边缘去污染，返回新 RGBA 数据 */
const removeBackground = (
  source: Uint8ClampedArray,
  w: number,
  h: number,
  bg: RGB,
  tolerance: number,
  softness: number,
  defringe: boolean,
  smooth: boolean,
): Uint8ClampedArray => {
  const out = new Uint8ClampedArray(source.length);
  const soft = Math.max(1, softness);
  for (let i = 0; i < source.length; i += 4) {
    const r = source[i];
    const g = source[i + 1];
    const b = source[i + 2];
    const d = colorDistance(r, g, b, bg);
    const a = d <= tolerance ? 0 : d >= tolerance + soft ? 255 : ((d - tolerance) / soft) * 255;
    out[i] = r;
    out[i + 1] = g;
    out[i + 2] = b;
    out[i + 3] = a;
    if (defringe && a > 0 && a < 255) {
      const na = a / 255;
      if (na > 0.25) {
        out[i] = clamp((r - (1 - na) * bg[0]) / na, 0, 255);
        out[i + 1] = clamp((g - (1 - na) * bg[1]) / na, 0, 255);
        out[i + 2] = clamp((b - (1 - na) * bg[2]) / na, 0, 255);
      }
    }
  }
  if (smooth) {
    const alpha = new Uint8ClampedArray(w * h);
    for (let p = 0; p < w * h; p++) alpha[p] = out[p * 4 + 3];
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        const cur = alpha[p];
        if (cur === 0 || cur === 255) continue;
        const sum = alpha[p - w - 1] + alpha[p - w] + alpha[p - w + 1]
          + alpha[p - 1] + cur + alpha[p + 1]
          + alpha[p + w - 1] + alpha[p + w] + alpha[p + w + 1];
        out[p * 4 + 3] = sum / 9;
      }
    }
  }
  return out;
};

const rgbToHex = (bg: RGB) => '#' + bg.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const hexToRgb = (hex: string): RGB => {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [
    parseInt(full.slice(0, 2), 16) || 0,
    parseInt(full.slice(2, 4), 16) || 0,
    parseInt(full.slice(4, 6), 16) || 0,
  ];
};

const BackgroundRemoverTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, show } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [fileName, setFileName] = useState<string>('');
  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [resultUrl, setResultUrl] = useState<string>('');
  const [sourceData, setSourceData] = useState<{ data: Uint8ClampedArray; w: number; h: number } | null>(null);
  const [bg, setBg] = useState<RGB>([255, 255, 255]);
  const [tolerance, setTolerance] = useState<number>(38);
  const [softness, setSoftness] = useState<number>(22);
  const [defringe, setDefringe] = useState<boolean>(true);
  const [smooth, setSmooth] = useState<boolean>(true);
  const [showOriginal, setShowOriginal] = useState<boolean>(false);
  const [transparentRatio, setTransparentRatio] = useState<number>(0);

  useEffect(() => () => {
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    if (resultUrl) URL.revokeObjectURL(resultUrl);
  }, [sourceUrl, resultUrl]);

  const render = useCallback((src: { data: Uint8ClampedArray; w: number; h: number }, color: RGB, tol: number, soft: number, df: boolean, sm: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = src.w;
    canvas.height = src.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const out = removeBackground(src.data, src.w, src.h, color, tol, soft, df, sm);
    const imageData = ctx.createImageData(src.w, src.h);
    imageData.data.set(out);
    ctx.putImageData(imageData, 0, 0);
    let transparent = 0;
    for (let i = 3; i < out.length; i += 4) if (out[i] < 16) transparent++;
    setTransparentRatio(transparent / (src.w * src.h));
    const url = canvas.toDataURL('image/png');
    setResultUrl((prev) => { if (prev.startsWith('blob:')) URL.revokeObjectURL(prev); return url; });
  }, []);

  useEffect(() => {
    if (sourceData) render(sourceData, bg, tolerance, softness, defringe, smooth);
  }, [sourceData, bg, tolerance, softness, defringe, smooth, render]);

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) { show(tr('请选择图片文件'), 'error'); return; }
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      if (!ctx) throw new Error('canvas unavailable');
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      const sampled = sampleCorners(data, w, h, [255, 255, 255]);
      setSourceUrl(url);
      setFileName(file.name);
      setSourceData({ data, w, h });
      setBg(sampled);
      setShowOriginal(false);
      show(tr('已采样四角背景色，可继续微调'));
      if (fileRef.current) fileRef.current.value = '';
    } catch {
      URL.revokeObjectURL(url);
      show(tr('图片读取失败'), 'error');
    }
  }, [show, tr]);

  const pickColor = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!sourceData) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = clamp(Math.floor((e.clientX - rect.left) / rect.width * sourceData.w), 0, sourceData.w - 1);
    const y = clamp(Math.floor((e.clientY - rect.top) / rect.height * sourceData.h), 0, sourceData.h - 1);
    const i = (y * sourceData.w + x) * 4;
    setBg([sourceData.data[i], sourceData.data[i + 1], sourceData.data[i + 2]]);
  };

  const resample = () => {
    if (!sourceData) return;
    setBg(sampleCorners(sourceData.data, sourceData.w, sourceData.h, bg));
    show(tr('已重新采样四角背景色'));
  };

  const download = () => {
    if (!resultUrl) return;
    const link = document.createElement('a');
    link.href = resultUrl;
    link.download = `${fileName.replace(/\.[^.]+$/, '') || 'image'}-no-bg.png`;
    link.click();
  };

  const inputClass = 'w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/60 px-3 py-1.5 text-sm text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none';
  const ghostButton = 'flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors';
  const checker = 'repeating-conic-gradient(#e5e7eb 0% 25%, #ffffff 0% 50%) 50% / 20px 20px';

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('本地抠图去背景')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('自动识别纯色背景并输出透明 PNG，点击图片即可吸取背景色，无需上传、无需下载模型。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-200 dark:border-gray-700/50">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} className={ghostButton}>
              <span className="material-symbols-outlined text-base">upload_file</span>{tr('选择图片')}
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
            {sourceData && (
              <>
                <button type="button" onClick={resample} className={ghostButton}>{tr('重新采样四角')}</button>
                <button type="button" onClick={() => setShowOriginal((v) => !v)} className={ghostButton}>{showOriginal ? tr('查看抠图结果') : tr('查看原图')}</button>
                <button type="button" onClick={download} className={ghostButton + ' !bg-primary !text-white !border-primary'}>
                  <span className="material-symbols-outlined text-base">download</span>{tr('下载透明 PNG')}
                </button>
              </>
            )}
          </div>
          {sourceData && <span className="text-xs text-gray-500 dark:text-gray-400">{fileName} · {sourceData.w} × {sourceData.h}</span>}
        </div>

        <div className="grid gap-6 pt-5 lg:grid-cols-[1fr_320px]">
          <div className="flex min-h-72 items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 overflow-auto" style={{ background: checker }}>
            {sourceData ? (
              showOriginal && sourceUrl ? (
                <img src={sourceUrl} alt="original" className="max-w-full max-h-[520px] object-contain" />
              ) : (
                <canvas
                  ref={canvasRef}
                  onClick={pickColor}
                  title={tr('点击图片吸取背景色')}
                  className="max-w-full max-h-[520px] cursor-crosshair object-contain"
                />
              )
            ) : (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) handleFile(f); }}
                onClick={() => fileRef.current?.click()}
                className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 py-16 text-gray-500 dark:text-gray-400"
              >
                <span className="material-symbols-outlined text-4xl">content_cut</span>
                <p className="text-sm font-medium">{tr('点击或拖入图片')}</p>
                <p className="text-xs">{tr('适合白底证件照、纯色商品图、图标与截图，图片不上传')}</p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-gray-600 dark:text-gray-300">{tr('背景色')}</span>
              <div className="flex items-center gap-2">
                <input type="color" value={rgbToHex(bg)} onChange={(e) => setBg(hexToRgb(e.target.value))} className="h-8 w-10 cursor-pointer rounded border border-gray-200 dark:border-gray-700 bg-transparent" />
                <span className="font-mono text-xs text-gray-500">{rgbToHex(bg)}</span>
              </div>
            </div>
            <p className="text-xs text-gray-400">{tr('也可直接点击左侧画面吸取背景色')}</p>

            <label className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-300">
              {tr('颜色容差')}：{tolerance}
              <input type="range" min={0} max={120} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="accent-primary" />
            </label>

            <label className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-300">
              {tr('边缘羽化')}：{softness}
              <input type="range" min={1} max={80} value={softness} onChange={(e) => setSoftness(Number(e.target.value))} className="accent-primary" />
            </label>

            <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300 cursor-pointer">
              <input type="checkbox" checked={defringe} onChange={(e) => setDefringe(e.target.checked)} className="accent-primary" />
              {tr('去除边缘白边 / 色边')}
            </label>
            <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300 cursor-pointer">
              <input type="checkbox" checked={smooth} onChange={(e) => setSmooth(e.target.checked)} className="accent-primary" />
              {tr('平滑边缘锯齿')}
            </label>

            <div className="rounded-lg bg-gray-50 dark:bg-gray-900/60 p-3 text-xs text-gray-500 dark:text-gray-400 flex flex-col gap-1">
              <span>{tr('已去除背景占比')}：{(transparentRatio * 100).toFixed(1)}%</span>
              <span>{tr('提示：复杂背景请先用纯色布/白墙拍摄，或配合图片编辑器手工擦除。')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BackgroundRemoverTool;
