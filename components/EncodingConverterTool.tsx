import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

type EncodingId = 'utf-8' | 'utf-16le' | 'utf-16be' | 'gb18030' | 'big5' | 'windows-1252';

const ENCODINGS: { id: EncodingId; label: string }[] = [
  { id: 'utf-8', label: 'UTF-8' },
  { id: 'gb18030', label: 'GB18030 / GBK / GB2312' },
  { id: 'utf-16le', label: 'UTF-16LE' },
  { id: 'utf-16be', label: 'UTF-16BE' },
  { id: 'big5', label: 'Big5' },
  { id: 'windows-1252', label: 'Windows-1252' },
];

const formatSize = (size: number): string =>
  size < 1024 ? `${size} B` : size < 1024 * 1024 ? `${(size / 1024).toFixed(1)} KB` : `${(size / 1024 / 1024).toFixed(2)} MB`;

const tryDecode = (bytes: Uint8Array, encoding: EncodingId): string | null => {
  try {
    return new TextDecoder(encoding, { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
};

const detectEncoding = (bytes: Uint8Array): { encoding: EncodingId; note: string } => {
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return { encoding: 'utf-8', note: 'BOM' };
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return { encoding: 'utf-16le', note: 'BOM' };
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return { encoding: 'utf-16be', note: 'BOM' };
  }
  const utf8 = tryDecode(bytes, 'utf-8');
  if (utf8 !== null) return { encoding: 'utf-8', note: 'UTF-8 严格校验通过' };

  const nulCount = bytes.reduce((sum, b) => sum + (b === 0 ? 1 : 0), 0);
  if (nulCount > bytes.length * 0.2) {
    const evenNul = bytes.filter((_, i) => i % 2 === 0 && bytes[i] === 0).length;
    const oddNul = bytes.filter((_, i) => i % 2 === 1 && bytes[i] === 0).length;
    return { encoding: oddNul > evenNul ? 'utf-16le' : 'utf-16be', note: 'NUL 字节分布' };
  }

  const gb = tryDecode(bytes, 'gb18030');
  if (gb !== null && /[\u4e00-\u9fa5]/.test(gb)) return { encoding: 'gb18030', note: 'GB18030 严格校验通过' };
  const big5 = tryDecode(bytes, 'big5');
  if (big5 !== null && /[\u4e00-\u9fa5]/.test(big5)) return { encoding: 'big5', note: 'Big5 严格校验通过' };
  return { encoding: 'windows-1252', note: '兜底解码' };
};

/** 把浏览器按 latin1 读出的乱码字符串还原为原始字节，再用目标编码重新解码 */
const recoverMojibake = (text: string, encoding: EncodingId): string => {
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i) & 0xff;
  return new TextDecoder(encoding).decode(bytes);
};

const EncodingConverterTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, show, copy } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<'file' | 'mojibake'>('file');
  const [fileName, setFileName] = useState<string>('');
  const [fileSize, setFileSize] = useState<number>(0);
  const [rawBytes, setRawBytes] = useState<Uint8Array | null>(null);
  const [detected, setDetected] = useState<{ encoding: EncodingId; note: string } | null>(null);
  const [sourceEncoding, setSourceEncoding] = useState<EncodingId>('gb18030');
  const [mojibakeInput, setMojibakeInput] = useState<string>('');
  const [outputText, setOutputText] = useState<string>('');
  const [withBom, setWithBom] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);

  const handleFile = useCallback(async (file: File) => {
    setBusy(true);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const result = detectEncoding(bytes);
      setRawBytes(bytes);
      setDetected(result);
      setSourceEncoding(result.encoding);
      setFileName(file.name);
      setFileSize(file.size);
      setOutputText(new TextDecoder(result.encoding).decode(bytes));
      show(tr('检测为 {name}（{note}）', { name: result.encoding.toUpperCase(), note: result.note }));
    } catch {
      show(tr('读取文件失败'), 'error');
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }, [show, tr]);

  const reDecode = useCallback((encoding: EncodingId) => {
    setSourceEncoding(encoding);
    if (mode === 'file' && rawBytes) {
      setOutputText(new TextDecoder(encoding).decode(rawBytes));
    } else if (mode === 'mojibake' && mojibakeInput) {
      setOutputText(recoverMojibake(mojibakeInput, encoding));
    }
  }, [mode, rawBytes, mojibakeInput]);

  const handleMojibake = useCallback((text: string) => {
    setMojibakeInput(text);
    setOutputText(text ? recoverMojibake(text, sourceEncoding) : '');
  }, [sourceEncoding]);

  const handleDownload = useCallback(() => {
    const prefix = withBom ? '\ufeff' : '';
    const blob = new Blob([prefix + outputText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = mode === 'file' && fileName ? `${fileName.replace(/\.[^.]+$/, '')}_utf8.txt` : 'converted_utf8.txt';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [mode, fileName, outputText, withBom]);

  const stats = useMemo(() => ({
    chars: outputText.length,
    lines: outputText ? outputText.split(/\r?\n/).length : 0,
  }), [outputText]);

  const ghostButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors';
  const tabButtonClass = (active: boolean) => `px-4 py-2 text-sm font-medium rounded-lg transition-colors ${active ? 'bg-primary text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`;

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-5xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('编码检测与转码')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('自动识别 GBK / GB18030 / Big5 / UTF-16 文件并转为 UTF-8，也能修复中文乱码，全程本地处理。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-5xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
          <div className="flex items-center gap-1 rounded-lg bg-gray-100 dark:bg-gray-900/60 p-1">
            <button type="button" onClick={() => setMode('file')} className={tabButtonClass(mode === 'file')}>{tr('文件上传转码')}</button>
            <button type="button" onClick={() => setMode('mojibake')} className={tabButtonClass(mode === 'mojibake')}>{tr('粘贴乱码修复')}</button>
          </div>
          {mode === 'file' && (
            <button type="button" onClick={() => fileInputRef.current?.click()} disabled={busy} className={ghostButtonClass}>
              <span className="material-symbols-outlined text-base">upload_file</span>
              {tr('选择文件')}
            </button>
          )}
          <input ref={fileInputRef} type="file" className="hidden" onChange={(e) => { const file = e.target.files?.[0]; if (file) void handleFile(file); }} />
        </div>

        <div className="p-4 sm:p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/30 p-3">
            <div className="flex flex-col gap-1 min-w-[200px]">
              <label className="text-xs text-gray-500 dark:text-gray-400">{tr('源编码')}</label>
              <select value={sourceEncoding} onChange={(e) => reDecode(e.target.value as EncodingId)} className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/50 px-3 py-1.5 text-sm text-gray-900 dark:text-gray-100">
                {ENCODINGS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </div>
            {detected && mode === 'file' && (
              <span className="text-xs text-gray-400 dark:text-gray-500">
                {tr('自动检测：{name}（{note}） · {size}', { name: detected.encoding.toUpperCase(), note: detected.note, size: formatSize(fileSize) })}
              </span>
            )}
            <label className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-300 ml-auto">
              <input type="checkbox" checked={withBom} onChange={(e) => setWithBom(e.target.checked)} className="accent-primary" />
              {tr('下载时加 UTF-8 BOM')}
            </label>
          </div>

          {mode === 'file' ? (
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); const file = e.dataTransfer.files[0]; if (file) void handleFile(file); }}
              className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/30 py-10 text-center hover:border-primary/60 transition-colors"
            >
              <span className="material-symbols-outlined text-3xl text-gray-400">text_snippet</span>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-200">{fileName ? tr('当前文件：{name}', { name: fileName }) : tr('点击选择或拖入文本文件（CSV / TXT / JSON / 日志等）')}</p>
              <p className="text-xs text-gray-400 dark:text-gray-500">{tr('文件字节只在浏览器中读取和解码，不会上传')}</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{tr('粘贴乱码文本')}</label>
              <textarea
                value={mojibakeInput}
                onChange={(e) => handleMojibake(e.target.value)}
                placeholder={tr('例如从 GBK 文件按 UTF-8 读出的 ä½ å¥½，选择 GB18030 后即可还原为「你好」')}
                rows={4}
                className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 p-3 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
          )}

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">{tr('UTF-8 输出')}</h3>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-400 dark:text-gray-500">{tr('{chars} 字符 · {lines} 行', { chars: stats.chars, lines: stats.lines })}</span>
                <button type="button" onClick={() => void copy(outputText, tr('已复制到剪贴板!'), tr('复制失败'))} disabled={!outputText} className={ghostButtonClass}>
                  <span className="material-symbols-outlined text-base">content_copy</span>
                  {tr('复制')}
                </button>
                <button type="button" onClick={handleDownload} disabled={!outputText} className={ghostButtonClass}>
                  <span className="material-symbols-outlined text-base">download</span>
                  {tr('下载 UTF-8')}
                </button>
              </div>
            </div>
            <textarea
              readOnly
              value={outputText}
              placeholder={tr('转换结果将显示在此处')}
              rows={12}
              className="w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/30 p-4 text-sm leading-relaxed font-mono text-gray-900 dark:text-gray-100 focus:outline-0"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default EncodingConverterTool;
