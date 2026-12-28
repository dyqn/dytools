import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

interface Segment {
  id: string;
  start: number;
  end: number;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const sliceChannels = (
  channels: Float32Array[],
  sampleRate: number,
  start: number,
  end: number,
  gain: number,
  fadeIn: number,
  fadeOut: number,
): Float32Array[] => {
  const from = clamp(Math.floor(start * sampleRate), 0, channels[0]?.length ?? 0);
  const to = clamp(Math.ceil(end * sampleRate), from, channels[0]?.length ?? 0);
  const len = to - from;
  const fadeInSamples = Math.min(len, Math.max(0, Math.floor(fadeIn * sampleRate)));
  const fadeOutSamples = Math.min(len, Math.max(0, Math.floor(fadeOut * sampleRate)));
  return channels.map((ch) => {
    const out = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      let env = gain;
      if (fadeInSamples > 0 && i < fadeInSamples) env *= i / fadeInSamples;
      if (fadeOutSamples > 0 && i >= len - fadeOutSamples) env *= (len - 1 - i) / fadeOutSamples;
      out[i] = clamp(ch[from + i] * env, -1, 1);
    }
    return out;
  });
};

const concatSegments = (segments: Float32Array[][], channelCount: number): Float32Array[] => {
  const total = segments.reduce((sum, seg) => sum + (seg[0]?.length ?? 0), 0);
  const out = Array.from({ length: channelCount }, () => new Float32Array(total));
  let offset = 0;
  for (const seg of segments) {
    const len = seg[0]?.length ?? 0;
    for (let c = 0; c < channelCount; c++) out[c].set(seg[c] ?? new Float32Array(len), offset);
    offset += len;
  }
  return out;
};

/** 输出 16-bit PCM WAV，浏览器与常见播放器通用 */
const encodeWav = (channels: Float32Array[], sampleRate: number): Blob => {
  const ch = channels.length;
  const frames = channels[0]?.length ?? 0;
  const bytes = frames * ch * 2;
  const buffer = new ArrayBuffer(44 + bytes);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + bytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, ch, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * ch * 2, true);
  view.setUint16(32, ch * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, bytes, true);
  let pos = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < ch; c++) {
      const s = clamp(channels[c][i], -1, 1);
      view.setInt16(pos, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      pos += 2;
    }
  }
  return new Blob([buffer], { type: 'audio/wav' });
};

const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${String(Math.floor((s % 1) * 10))}`;

const AudioCutterTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, show } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const urlRef = useRef<string>('');

  const [fileName, setFileName] = useState<string>('');
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [start, setStart] = useState<number>(0);
  const [end, setEnd] = useState<number>(0);
  const [gain, setGain] = useState<number>(1);
  const [fadeIn, setFadeIn] = useState<number>(0);
  const [fadeOut, setFadeOut] = useState<number>(0);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [resultUrl, setResultUrl] = useState<string>('');
  const [resultSize, setResultSize] = useState<number>(0);
  const [busy, setBusy] = useState<boolean>(false);

  useEffect(() => () => {
    sourceRef.current?.stop();
    audioCtxRef.current?.close();
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
  }, []);

  const drawWave = useCallback((buffer: AudioBuffer, s: number, e: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.width;
    const h = canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    const data = buffer.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / w));
    ctx.fillStyle = '#94a3b8';
    for (let x = 0; x < w; x++) {
      let peak = 0;
      const from = x * step;
      for (let i = from; i < Math.min(from + step, data.length); i++) peak = Math.max(peak, Math.abs(data[i]));
      const bar = Math.max(1, peak * (h / 2));
      ctx.fillRect(x, h / 2 - bar, 1, bar * 2);
    }
    const x1 = clamp(s / buffer.duration, 0, 1) * w;
    const x2 = clamp(e / buffer.duration, 0, 1) * w;
    ctx.fillStyle = 'rgba(59, 130, 246, 0.16)';
    ctx.fillRect(x1, 0, Math.max(1, x2 - x1), h);
    ctx.strokeStyle = '#3b82f6';
    ctx.beginPath();
    ctx.moveTo(x1, 0); ctx.lineTo(x1, h);
    ctx.moveTo(x2, 0); ctx.lineTo(x2, h);
    ctx.stroke();
  }, []);

  useEffect(() => {
    if (audioBuffer) drawWave(audioBuffer, start, end);
  }, [audioBuffer, start, end, drawWave]);

  const handleFile = useCallback(async (file: File) => {
    setBusy(true);
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) throw new Error('Web Audio unavailable');
      if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
      const data = await file.arrayBuffer();
      const decoded = await audioCtxRef.current.decodeAudioData(data.slice(0));
      setAudioBuffer(decoded);
      setFileName(file.name);
      setStart(0);
      setEnd(decoded.duration);
      setSegments([]);
      setResultUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return ''; });
      setResultSize(0);
      show(tr('已载入 {name}（{sec} 秒）', { name: file.name, sec: decoded.duration.toFixed(1) }));
      if (fileRef.current) fileRef.current.value = '';
    } catch {
      show(tr('音频解码失败，请更换 MP3 / WAV / OGG / M4A 文件'), 'error');
    } finally {
      setBusy(false);
    }
  }, [show, tr]);

  const stopPlayback = useCallback(() => {
    try { sourceRef.current?.stop(); } catch { /* already stopped */ }
    sourceRef.current = null;
  }, []);

  const previewSelection = async () => {
    if (!audioBuffer || !audioCtxRef.current) return;
    stopPlayback();
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') await ctx.resume();
    const src = ctx.createBufferSource();
    src.buffer = audioBuffer;
    const g = ctx.createGain();
    g.gain.value = clamp(gain, 0, 2);
    src.connect(g).connect(ctx.destination);
    src.start(0, start, Math.max(0.01, end - start));
    sourceRef.current = src;
    src.onended = () => { if (sourceRef.current === src) sourceRef.current = null; };
  };

  const addSegment = () => {
    if (!audioBuffer) return;
    if (end - start < 0.05) { show(tr('请先在波形上选择至少 0.05 秒的片段'), 'error'); return; }
    setSegments((prev) => [...prev, { id: `${Date.now()}-${prev.length}`, start, end }]);
  };

  const exportAudio = useCallback((useSegments: boolean) => {
    const buffer = audioBuffer;
    if (!buffer) return;
    const parts = useSegments && segments.length
      ? segments
      : [{ id: 'single', start, end }];
    if (!parts.length) return;
    const rendered = parts.map((seg) => sliceChannels(
      Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c)),
      buffer.sampleRate,
      seg.start,
      seg.end,
      gain,
      fadeIn,
      fadeOut,
    ));
    const channels = concatSegments(rendered, buffer.numberOfChannels);
    if (!channels[0]?.length) { show(tr('片段长度为空'), 'error'); return; }
    const blob = encodeWav(channels, buffer.sampleRate);
    const url = URL.createObjectURL(blob);
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = url;
    setResultUrl(url);
    setResultSize(blob.size);
    show(tr('导出完成，共 {n} 段', { n: parts.length }));
  }, [audioBuffer, end, fadeIn, fadeOut, gain, segments, show, start, tr]);

  const download = () => {
    if (!resultUrl) return;
    const link = document.createElement('a');
    link.href = resultUrl;
    link.download = `${fileName.replace(/\.[^.]+$/, '') || 'audio'}-edited.wav`;
    link.click();
  };

  const inputClass = 'w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/60 px-3 py-1.5 text-sm text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none';
  const ghostButton = 'flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors';

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('音频剪切与合并')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('在浏览器本地裁剪片段、按顺序拼接、调节音量与淡入淡出，导出无损 WAV 文件，音频不上传。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-200 dark:border-gray-700/50">
          <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className={ghostButton + ' !bg-primary !text-white !border-primary'}>
            <span className="material-symbols-outlined text-base">upload_file</span>{tr('选择音频')}
          </button>
          <input ref={fileRef} type="file" accept="audio/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
          {audioBuffer && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
              <span>{fileName}</span>
              <span>{fmtTime(audioBuffer.duration)}</span>
              <span>{audioBuffer.sampleRate} Hz · {audioBuffer.numberOfChannels} {tr('声道')}</span>
            </div>
          )}
        </div>

        {audioBuffer ? (
          <div className="grid gap-6 pt-5 lg:grid-cols-[1.2fr_1fr]">
            <div className="flex flex-col gap-3">
              <canvas ref={canvasRef} width={720} height={140} className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60" />
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-300">
                  {tr('开始时间（秒）')}
                  <input type="number" min={0} max={audioBuffer.duration} step={0.1} value={Number(start.toFixed(2))} onChange={(e) => setStart(clamp(Number(e.target.value) || 0, 0, Math.max(0, end - 0.05)))} className={inputClass} />
                </label>
                <label className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-300">
                  {tr('结束时间（秒）')}
                  <input type="number" min={0} max={audioBuffer.duration} step={0.1} value={Number(end.toFixed(2))} onChange={(e) => setEnd(clamp(Number(e.target.value) || 0, start + 0.05, audioBuffer.duration))} className={inputClass} />
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={previewSelection} className={ghostButton}><span className="material-symbols-outlined text-base">play_arrow</span>{tr('试听选区')}</button>
                <button type="button" onClick={stopPlayback} className={ghostButton}><span className="material-symbols-outlined text-base">stop</span>{tr('停止')}</button>
                <button type="button" onClick={addSegment} className={ghostButton}><span className="material-symbols-outlined text-base">add</span>{tr('加入拼接列表')}</button>
              </div>

              {segments.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('拼接列表')} · {segments.length} {tr('段')}</p>
                    <button type="button" onClick={() => setSegments([])} className="text-xs text-gray-400 hover:text-red-500">{tr('清空')}</button>
                  </div>
                  <div className="flex max-h-36 flex-col gap-1 overflow-auto">
                    {segments.map((seg, i) => (
                      <div key={seg.id} className="flex items-center justify-between rounded bg-gray-50 dark:bg-gray-900/60 px-2.5 py-1 text-xs text-gray-600 dark:text-gray-300">
                        <span>#{i + 1} · {fmtTime(seg.start)} → {fmtTime(seg.end)} ({(seg.end - seg.start).toFixed(2)}s)</span>
                        <button type="button" onClick={() => setSegments((prev) => prev.filter((s) => s.id !== seg.id))} className="text-gray-400 hover:text-red-500">×</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-4">
              <label className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-300">
                {tr('音量')}：{gain.toFixed(2)}×
                <input type="range" min={0} max={2} step={0.05} value={gain} onChange={(e) => setGain(Number(e.target.value))} className="accent-primary" />
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-300">
                {tr('淡入（秒）')}：{fadeIn.toFixed(2)}
                <input type="range" min={0} max={3} step={0.05} value={fadeIn} onChange={(e) => setFadeIn(Number(e.target.value))} className="accent-primary" />
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium text-gray-600 dark:text-gray-300">
                {tr('淡出（秒）')}：{fadeOut.toFixed(2)}
                <input type="range" min={0} max={3} step={0.05} value={fadeOut} onChange={(e) => setFadeOut(Number(e.target.value))} className="accent-primary" />
              </label>

              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => exportAudio(false)} className={ghostButton + ' !bg-primary !text-white !border-primary'}>
                  <span className="material-symbols-outlined text-base">content_cut</span>{tr('导出当前选区 WAV')}
                </button>
                <button type="button" onClick={() => exportAudio(true)} disabled={!segments.length} className={ghostButton}>
                  <span className="material-symbols-outlined text-base">join</span>{tr('拼接并导出 WAV')}
                </button>
              </div>

              {resultUrl && (
                <div className="flex flex-col gap-2 rounded-lg border border-gray-200 dark:border-gray-700 p-3">
                  <p className="text-xs text-gray-600 dark:text-gray-300">{tr('导出成功')} · {(resultSize / 1024 / 1024).toFixed(2)} MB</p>
                  <audio src={resultUrl} controls className="w-full" />
                  <button type="button" onClick={download} className={ghostButton}><span className="material-symbols-outlined text-base">download</span>{tr('下载 WAV')}</button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) handleFile(f); }}
            onClick={() => fileRef.current?.click()}
            className="mt-4 flex min-h-56 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-primary/60 transition-colors"
          >
            <span className="material-symbols-outlined text-4xl">audio_file</span>
            <p className="text-sm font-medium">{tr('点击或拖入音频文件')}</p>
            <p className="text-xs">{tr('支持浏览器可解码的 MP3 / WAV / OGG / M4A 等格式，导出 16-bit WAV')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AudioCutterTool;
