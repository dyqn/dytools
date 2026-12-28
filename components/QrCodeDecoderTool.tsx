import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

interface DecodedItem {
  id: string;
  source: string;
  value: string;
  kind: 'url' | 'wifi' | 'email' | 'phone' | 'text';
  domain: string;
  warnings: string[];
}

interface BarcodeDetectorLike {
  detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]>;
}

type DetectorConstructor = new (options: { formats: string[] }) => BarcodeDetectorLike;

const getDetector = (): BarcodeDetectorLike | null => {
  const ctor = (window as unknown as { BarcodeDetector?: DetectorConstructor }).BarcodeDetector;
  if (!ctor) return null;
  try {
    return new ctor({ formats: ['qr_code'] });
  } catch {
    return null;
  }
};

const analyzeContent = (value: string, tr: (key: string, vars?: Record<string, string | number>) => string) => {
  const warnings: string[] = [];
  let kind: DecodedItem['kind'] = 'text';
  let domain = '';

  if (/^WIFI:/i.test(value)) {
    kind = 'wifi';
  } else if (/^mailto:/i.test(value)) {
    kind = 'email';
  } else if (/^tel:/i.test(value)) {
    kind = 'phone';
  } else if (/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value)) {
    kind = 'email';
  } else {
    try {
      const url = new URL(value);
      if (['http:', 'https:'].includes(url.protocol)) {
        kind = 'url';
        domain = url.hostname;
        if (url.protocol === 'http:') warnings.push(tr('使用非加密的 http 协议'));
        if (/^\d{1,3}(\.\d{1,3}){3}$/.test(url.hostname)) warnings.push(tr('直接指向 IP 地址，非域名'));
        if (url.username || url.password) warnings.push(tr('链接中包含账号密码，疑似钓鱼伪装'));
        if (url.port && !['80', '443'].includes(url.port)) warnings.push(tr('使用非常规端口 {port}', { port: url.port }));
        if (url.hostname.startsWith('xn--')) warnings.push(tr('使用 Punycode 国际化域名，请仔细核对'));
      } else {
        warnings.push(tr('非 http/https 协议（{protocol}），请勿随意打开', { protocol: url.protocol }));
      }
    } catch {
      kind = 'text';
    }
  }
  return { kind, domain, warnings };
};

const decodeCanvas = async (canvas: HTMLCanvasElement, detector: BarcodeDetectorLike | null): Promise<string[]> => {
  if (detector) {
    try {
      const found = await detector.detect(canvas);
      if (found.length) return found.map((item) => item.rawValue);
    } catch {
      // 回退到 jsQR
    }
  }
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const result = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
  return result ? [result.data] : [];
};

const decodeFile = async (file: File, detector: BarcodeDetectorLike | null): Promise<string[]> => {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const maxEdge = 1600;
    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return [];
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await decodeCanvas(canvas, detector);
  } finally {
    URL.revokeObjectURL(url);
  }
};

const QrCodeDecoderTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, show, copy } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const [items, setItems] = useState<DecodedItem[]>([]);
  const [busy, setBusy] = useState<boolean>(false);
  const [cameraOn, setCameraOn] = useState<boolean>(false);

  const stopCamera = useCallback(() => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOn(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const addResults = useCallback((values: string[], source: string) => {
    if (!values.length) return;
    setItems((prev) => {
      const next = [...prev];
      for (const value of values) {
        if (next.some((item) => item.value === value)) continue;
        const { kind, domain, warnings } = analyzeContent(value, tr);
        next.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, source, value, kind, domain, warnings });
      }
      return next;
    });
  }, [tr]);

  const handleFiles = useCallback(async (fileList: FileList | File[]) => {
    const list = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (!list.length) {
      show(tr('请选择包含二维码的图片'), 'error');
      return;
    }
    setBusy(true);
    const detector = getDetector();
    try {
      let found = 0;
      for (const file of list) {
        const values = await decodeFile(file, detector).catch(() => []);
        found += values.length;
        addResults(values, file.name);
      }
      if (found) show(tr('识别到 {n} 个二维码', { n: found }));
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }, [addResults, show, tr]);

  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      show(tr('当前浏览器不支持摄像头访问'), 'error');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraOn(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 0);
      const detector = getDetector();
      timerRef.current = window.setInterval(() => {
        const video = videoRef.current;
        if (!video || video.readyState < 2) return;
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(video, 0, 0);
        void decodeCanvas(canvas, detector).then((values) => {
          if (values.length) {
            addResults(values, tr('摄像头'));
            stopCamera();
            show(tr('已识别 {n} 个二维码', { n: values.length }));
          }
        });
      }, 400);
    } catch {
      show(tr('无法打开摄像头，请检查权限'), 'error');
    }
  }, [addResults, show, stopCamera, tr]);

  const ghostButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors';

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-5xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('二维码解码与安全预检')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('上传二维码图片或用摄像头扫描，本地解析链接与文本，并提示可疑协议、IP 直连与伪装域名。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-5xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => fileInputRef.current?.click()} disabled={busy} className={ghostButtonClass}>
              <span className="material-symbols-outlined text-base">upload_file</span>
              {tr('选择图片（可多选）')}
            </button>
            <button type="button" onClick={() => void (cameraOn ? stopCamera() : startCamera())} className={ghostButtonClass}>
              <span className="material-symbols-outlined text-base">{cameraOn ? 'videocam_off' : 'qr_code_scanner'}</span>
              {cameraOn ? tr('关闭摄像头') : tr('摄像头扫码')}
            </button>
            {items.length > 0 && (
              <button type="button" onClick={() => setItems([])} className={ghostButtonClass}>
                <span className="material-symbols-outlined text-base">delete</span>
                {tr('清空')}
              </button>
            )}
          </div>
          <span className="text-xs text-gray-400 dark:text-gray-500">{tr('识别与检测均在本地完成')}</span>
          <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { if (e.target.files) void handleFiles(e.target.files); }} />
        </div>

        <div className="p-4 sm:p-6 flex flex-col gap-5">
          {cameraOn && (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/30 p-3">
              <video ref={videoRef} muted playsInline className="max-h-72 w-full max-w-md rounded object-contain" />
              <p className="text-xs text-gray-400 dark:text-gray-500">{tr('将二维码对准摄像头，识别后自动停止')}</p>
            </div>
          )}

          {items.length === 0 ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) void handleFiles(e.dataTransfer.files); }}
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/30 py-20 text-center hover:border-primary/60 transition-colors"
            >
              <span className="material-symbols-outlined text-4xl text-gray-400">qr_code_2</span>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-200">{tr('点击选择或拖入二维码图片')}</p>
              <p className="text-xs text-gray-400 dark:text-gray-500">{tr('支持一张图片中多个二维码；不会上传图片或跳转链接')}</p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {items.map((item, index) => (
                <div key={item.id} className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/30 p-4 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">#{index + 1}</span>
                      <span className="text-xs text-gray-400 dark:text-gray-500">{tr('来源：{name}', { name: item.source })}</span>
                      <span className="rounded bg-gray-200 dark:bg-gray-700 px-2 py-0.5 text-xs text-gray-600 dark:text-gray-300">{item.kind.toUpperCase()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => void copy(item.value, tr('已复制到剪贴板!'), tr('复制失败'))} className={ghostButtonClass}>
                        <span className="material-symbols-outlined text-base">content_copy</span>
                        {tr('复制内容')}
                      </button>
                      {item.kind === 'url' && item.warnings.length === 0 && (
                        <a href={item.value} target="_blank" rel="noopener noreferrer" className={ghostButtonClass}>
                          <span className="material-symbols-outlined text-base">open_in_new</span>
                          {tr('打开链接')}
                        </a>
                      )}
                    </div>
                  </div>
                  <p className="break-all rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/50 px-3 py-2 font-mono text-sm text-gray-900 dark:text-gray-100">{item.value}</p>
                  {item.domain && (
                    <p className="text-xs text-gray-500 dark:text-gray-400">{tr('目标域名：{domain}', { domain: item.domain })}</p>
                  )}
                  {item.warnings.length > 0 ? (
                    <div className="flex flex-col gap-1 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-300">
                        <span className="material-symbols-outlined text-base">warning</span>
                        {tr('安全提示（{n} 项）', { n: item.warnings.length })}
                      </p>
                      {item.warnings.map((warning) => (
                        <p key={warning} className="text-xs text-red-600 dark:text-red-300">· {warning}</p>
                      ))}
                    </div>
                  ) : item.kind === 'url' ? (
                    <p className="flex items-center gap-1.5 text-xs text-green-700 dark:text-green-400">
                      <span className="material-symbols-outlined text-base">verified_user</span>
                      {tr('未发现常见可疑特征，仍请核对域名是否为预期站点')}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default QrCodeDecoderTool;
