import React, { useCallback, useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { loadGifJs } from '../utils/loadGifJs.mts';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

declare global {
  interface Window {
    GIF: any;
  }
}

type Mode = 'gif' | 'frames';

interface FrameItem {
  url: string;
  name: string;
  time: number;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const seekVideo = (video: HTMLVideoElement, time: number): Promise<void> => new Promise((resolve, reject) => {
  const target = clamp(time, 0, Math.max(0, video.duration - 0.02));
  if (Math.abs(video.currentTime - target) < 0.001) {
    resolve();
    return;
  }
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    video.removeEventListener('seeked', finish);
    video.removeEventListener('error', fail);
    resolve();
  };
  const fail = () => {
    if (done) return;
    done = true;
    video.removeEventListener('seeked', finish);
    video.removeEventListener('error', fail);
    reject(new Error('seek failed'));
  };
  video.addEventListener('seeked', finish);
  video.addEventListener('error', fail);
  video.currentTime = target;
  window.setTimeout(fail, 5000);
});

const drawFrame = (video: HTMLVideoElement, canvas: HTMLCanvasElement, maxWidth: number) => {
  const srcW = video.videoWidth;
  const srcH = video.videoHeight;
  const scale = maxWidth > 0 ? Math.min(1, maxWidth / srcW) : 1;
  canvas.width = Math.max(1, Math.round(srcW * scale));
  canvas.height = Math.max(1, Math.round(srcH * scale));
  const ctx = canvas.getContext('2d');
  if (ctx) ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  return ctx;
};

const formatSec = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${String(Math.floor((s % 1) * 10))}`;

const VideoToGifTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, show } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const urlRef = useRef<string>('');

  const [videoUrl, setVideoUrl] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [duration, setDuration] = useState<number>(0);
  const [sizeW, setSizeW] = useState<number>(0);
  const [sizeH, setSizeH] = useState<number>(0);
  const [fileSize, setFileSize] = useState<number>(0);

  const [mode, setMode] = useState<Mode>('gif');
  const [start, setStart] = useState<number>(0);
  const [end, setEnd] = useState<number>(3);
  const [fps, setFps] = useState<number>(10);
  const [maxWidth, setMaxWidth] = useState<number>(480);
  const [colors, setColors] = useState<number>(128);
  const [loop, setLoop] = useState<number>(0);
  const [frameCount, setFrameCount] = useState<number>(8);

  const [busy, setBusy] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [gifUrl, setGifUrl] = useState<string>('');
  const [gifSize, setGifSize] = useState<number>(0);
  const [frames, setFrames] = useState<FrameItem[]>([]);

  useEffect(() => () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    if (gifUrl) URL.revokeObjectURL(gifUrl);
    frames.forEach((f) => URL.revokeObjectURL(f.url));
  }, [gifUrl, frames]);

  const clearOutputs = useCallback(() => {
    setGifUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return ''; });
    setGifSize(0);
    setFrames((prev) => { prev.forEach((f) => URL.revokeObjectURL(f.url)); return []; });
  }, []);

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('video/')) {
      show(tr('请选择视频文件'), 'error');
      return;
    }
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    clearOutputs();
    const url = URL.createObjectURL(file);
    urlRef.current = url;
    setVideoUrl(url);
    setFileName(file.name);
    setFileSize(file.size);
    setStart(0);
    setProgress(0);
    if (fileRef.current) fileRef.current.value = '';
  }, [clearOutputs, show, tr]);

  const onMeta = useCallback(() => {
    const v = videoRef.current;
    if (!v || !Number.isFinite(v.duration) || v.duration <= 0) return;
    setDuration(v.duration);
    setSizeW(v.videoWidth);
    setSizeH(v.videoHeight);
    setEnd(Number(Math.min(v.duration, 3).toFixed(2)));
  }, []);

  const totalFrames = Math.min(120, Math.max(1, Math.round(clamp(end - start, 0.1, 60) * fps)));

  const runGif = useCallback(async () => {
    const v = videoRef.current;
    if (!v) return;
    const span = end - start;
    if (span <= 0) { show(tr('结束时间必须大于开始时间'), 'error'); return; }
    setBusy(true);
    setProgress(0);
    clearOutputs();
    try {
      await loadGifJs();
      if (!window.GIF) throw new Error('GIF.js not loaded');
      const canvas = document.createElement('canvas');
      const firstCtx = drawFrame(v, canvas, maxWidth);
      if (!firstCtx) throw new Error('canvas unavailable');
      const delay = Math.max(20, Math.round(1000 / fps));
      const gif = new window.GIF({
        workers: 2,
        quality: 10,
        workerScript: '/gif.worker.js',
        width: canvas.width,
        height: canvas.height,
        repeat: loop,
        colors,
        dither: false,
      });
      const count = Math.min(120, Math.max(1, Math.round(span * fps)));
      for (let i = 0; i < count; i++) {
        const t = start + (i / count) * span;
        await seekVideo(v, t);
        const ctx = drawFrame(v, canvas, maxWidth);
        if (ctx) gif.addFrame(ctx, { copy: true, delay });
        setProgress(Math.round(((i + 1) / count) * 90));
      }
      const blob: Blob = await new Promise((resolve, reject) => {
        gif.on('progress', (p: number) => setProgress(90 + Math.round(p * 10)));
        gif.on('finished', (b: Blob) => resolve(b));
        gif.on('abort', () => reject(new Error('aborted')));
        gif.render();
      });
      const url = URL.createObjectURL(blob);
      setGifUrl(url);
      setGifSize(blob.size);
      setProgress(100);
      show(tr('GIF 生成完成'));
    } catch {
      show(tr('生成失败，请尝试缩短片段或降低帧率'), 'error');
    } finally {
      setBusy(false);
    }
  }, [clearOutputs, colors, end, fps, loop, maxWidth, show, start, tr]);

  const captureFrames = useCallback(async (downloadZip: boolean) => {
    const v = videoRef.current;
    if (!v) return;
    const span = end - start;
    if (span <= 0) { show(tr('结束时间必须大于开始时间'), 'error'); return; }
    setBusy(true);
    setProgress(0);
    try {
      const canvas = document.createElement('canvas');
      const count = frameCount;
      const items: FrameItem[] = [];
      const zip = new JSZip();
      for (let i = 0; i < count; i++) {
        const t = count === 1 ? start : start + (i / (count - 1)) * span;
        await seekVideo(v, t);
        drawFrame(v, canvas, maxWidth);
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (!blob) continue;
        const name = `frame-${String(i + 1).padStart(3, '0')}-${t.toFixed(2)}s.png`;
        items.push({ url: URL.createObjectURL(blob), name, time: t });
        if (downloadZip) zip.file(name, blob);
        setProgress(Math.round(((i + 1) / count) * 100));
      }
      setFrames((prev) => { prev.forEach((f) => URL.revokeObjectURL(f.url)); return items; });
      if (downloadZip) {
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(zipBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${fileName.replace(/\.[^.]+$/, '') || 'frames'}-frames.zip`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      show(tr('已抽取 {n} 帧', { n: items.length }));
    } catch {
      show(tr('抽帧失败，请更换视频或缩短片段'), 'error');
    } finally {
      setBusy(false);
    }
  }, [end, fileName, frameCount, maxWidth, show, start, tr]);

  const downloadGif = () => {
    if (!gifUrl) return;
    const link = document.createElement('a');
    link.href = gifUrl;
    link.download = `${fileName.replace(/\.[^.]+$/, '') || 'video'}.gif`;
    link.click();
  };

  const inputClass = 'w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/60 px-3 py-1.5 text-sm text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none';
  const labelClass = 'flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-300';
  const primaryButton = 'flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity';
  const ghostButton = 'flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors';
  const tabClass = (active: boolean) => `px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${active ? 'bg-primary text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`;

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('视频转 GIF 与抽帧')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('截取视频片段生成 GIF 动图，或按等间隔批量抽帧导出 PNG，全部在浏览器本地完成。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-200 dark:border-gray-700/50">
          <div className="flex items-center gap-1 rounded-lg bg-gray-100 dark:bg-gray-900/60 p-1">
            <button type="button" onClick={() => setMode('gif')} className={tabClass(mode === 'gif')}>{tr('视频转 GIF')}</button>
            <button type="button" onClick={() => setMode('frames')} className={tabClass(mode === 'frames')}>{tr('视频抽帧')}</button>
          </div>
          <button type="button" onClick={() => fileRef.current?.click()} className={ghostButton}>
            <span className="material-symbols-outlined text-base">upload_file</span>{tr('选择视频')}
          </button>
          <input ref={fileRef} type="file" accept="video/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
        </div>

        {videoUrl ? (
          <div className="grid gap-6 pt-5 lg:grid-cols-[1.1fr_1fr]">
            <div className="flex flex-col gap-3">
              <video
                ref={videoRef}
                src={videoUrl}
                onLoadedMetadata={onMeta}
                controls
                playsInline
                className="w-full rounded-lg bg-black max-h-80"
              />
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                <span>{fileName}</span>
                <span>{sizeW} × {sizeH}</span>
                <span>{tr('时长')} {duration.toFixed(2)}s</span>
                <span>{(fileSize / 1024 / 1024).toFixed(2)} MB</span>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <label className={labelClass}>{tr('开始时间（秒）')}
                  <input type="number" min={0} max={Math.max(0, duration - 0.1)} step={0.1} value={start} onChange={(e) => setStart(clamp(Number(e.target.value) || 0, 0, Math.max(0, duration - 0.1)))} className={inputClass} />
                </label>
                <label className={labelClass}>{tr('结束时间（秒）')}
                  <input type="number" min={0} max={duration} step={0.1} value={end} onChange={(e) => setEnd(clamp(Number(e.target.value) || 0, 0, duration))} className={inputClass} />
                </label>
              </div>

              <label className={labelClass}>{tr('输出最大宽度（0 = 原尺寸）')}
                <input type="number" min={0} max={1920} step={10} value={maxWidth} onChange={(e) => setMaxWidth(clamp(Number(e.target.value) || 0, 0, 1920))} className={inputClass} />
              </label>

              {mode === 'gif' ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <label className={labelClass}>{tr('帧率（fps）')}
                      <input type="number" min={1} max={20} value={fps} onChange={(e) => setFps(clamp(Number(e.target.value) || 1, 1, 20))} className={inputClass} />
                    </label>
                    <label className={labelClass}>{tr('颜色数')}
                      <select value={colors} onChange={(e) => setColors(Number(e.target.value))} className={inputClass}>
                        <option value={32}>32</option>
                        <option value={64}>64</option>
                        <option value={128}>128</option>
                        <option value={256}>256</option>
                      </select>
                    </label>
                  </div>
                  <label className={labelClass}>{tr('循环次数（0 = 无限）')}
                    <input type="number" min={0} max={100} value={loop} onChange={(e) => setLoop(clamp(Number(e.target.value) || 0, 0, 100))} className={inputClass} />
                  </label>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {tr('预计生成 {n} 帧（上限 120 帧，超出请缩短片段或降低帧率）。', { n: totalFrames })}
                  </p>
                  <button type="button" onClick={runGif} disabled={busy} className={primaryButton}>
                    <span className="material-symbols-outlined text-lg">movie_creation</span>
                    {busy ? tr('处理中...') : tr('生成 GIF')}
                  </button>
                </>
              ) : (
                <>
                  <label className={labelClass}>{tr('等间隔抽取帧数（1-30）')}
                    <input type="number" min={1} max={30} value={frameCount} onChange={(e) => setFrameCount(clamp(Number(e.target.value) || 1, 1, 30))} className={inputClass} />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => captureFrames(false)} disabled={busy} className={primaryButton}>
                      <span className="material-symbols-outlined text-lg">photo_library</span>
                      {busy ? tr('处理中...') : tr('抽帧预览')}
                    </button>
                    <button type="button" onClick={() => captureFrames(true)} disabled={busy} className={ghostButton}>
                      <span className="material-symbols-outlined text-base">download</span>{tr('打包下载 ZIP')}
                    </button>
                  </div>
                </>
              )}

              {busy && (
                <div className="flex flex-col gap-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                    <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
                  </div>
                  <span className="text-xs text-gray-500">{progress}%</span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) handleFile(f); }}
            onClick={() => fileRef.current?.click()}
            className="flex min-h-56 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-primary/60 transition-colors"
          >
            <span className="material-symbols-outlined text-4xl">video_file</span>
            <p className="text-sm font-medium">{tr('点击或拖入视频文件')}</p>
            <p className="text-xs">{tr('支持浏览器可播放的 MP4 / WebM / MOV 等格式，文件不上传')}</p>
          </div>
        )}

        {gifUrl && (
          <div className="mt-6 border-t border-gray-200 dark:border-gray-700/50 pt-5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">{tr('生成结果')} · {(gifSize / 1024).toFixed(0)} KB</p>
              <button type="button" onClick={downloadGif} className={ghostButton}><span className="material-symbols-outlined text-base">download</span>{tr('下载 GIF')}</button>
            </div>
            <img src={gifUrl} alt="GIF result" className="max-h-80 self-start rounded-lg border border-gray-200 dark:border-gray-700" />
          </div>
        )}

        {frames.length > 0 && (
          <div className="mt-6 border-t border-gray-200 dark:border-gray-700/50 pt-5">
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 mb-3">{tr('抽帧结果')} · {frames.length} {tr('帧')}</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {frames.map((item) => (
                <a key={item.name} href={item.url} download={item.name} className="group flex flex-col gap-1 rounded-lg border border-gray-200 dark:border-gray-700 p-1.5 hover:border-primary/60">
                  <img src={item.url} alt={item.name} className="w-full rounded object-contain bg-gray-50 dark:bg-gray-900" />
                  <span className="text-[11px] text-gray-500 truncate">{formatSec(item.time)} · PNG</span>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoToGifTool;
