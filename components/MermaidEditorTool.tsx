import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

/** 补全 SVG 命名空间与固定尺寸，保证导出后可独立打开与转 PNG。 */
export const normalizeSvg = (svg: string): string => {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  const el = doc.documentElement;
  if (!el) return svg;
  el.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const viewBox = el.getAttribute('viewBox')?.split(/[\s,]+/).map(Number);
  let w = viewBox && viewBox.length === 4 ? viewBox[2] : 0;
  let h = viewBox && viewBox.length === 4 ? viewBox[3] : 0;
  if (!w || !h) {
    w = parseFloat(el.getAttribute('width') || '') || 800;
    h = parseFloat(el.getAttribute('height') || '') || 600;
    el.setAttribute('viewBox', `0 0 ${w} ${h}`);
  }
  el.setAttribute('width', String(w));
  el.setAttribute('height', String(h));
  el.removeAttribute('style');
  return new XMLSerializer().serializeToString(el);
};

export const svgToPng = async (svg: string, scale: number): Promise<Blob> => {
  const normalized = normalizeSvg(svg);
  const doc = new DOMParser().parseFromString(normalized, 'image/svg+xml');
  const el = doc.documentElement;
  const w = parseFloat(el.getAttribute('width') || '800');
  const h = parseFloat(el.getAttribute('height') || '600');
  const url = URL.createObjectURL(new Blob([normalized], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('svg load failed'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no ctx');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('png failed'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
};

const TEMPLATES: { id: string; label: string; code: string }[] = [
  {
    id: 'flow', label: '流程图', code: `flowchart TD
    A[开始] --> B{是否登录?}
    B -- 是 --> C[进入工作台]
    B -- 否 --> D[跳转登录页]
    D --> E[校验账号密码]
    E --> C
    C --> F[结束]`,
  },
  {
    id: 'sequence', label: '时序图', code: `sequenceDiagram
    participant U as 用户
    participant F as 前端
    participant S as 服务端
    U->>F: 点击提交
    F->>S: POST /api/order
    S-->>F: 200 OK
    F-->>U: 显示成功提示`,
  },
  {
    id: 'class', label: '类图', code: `classDiagram
    class User {
      +String name
      +String email
      +login()
    }
    class Order {
      +int id
      +Decimal amount
    }
    User "1" --> "*" Order : 创建`,
  },
  {
    id: 'state', label: '状态图', code: `stateDiagram-v2
    [*] --> 草稿
    草稿 --> 待审核 : 提交
    待审核 --> 已发布 : 通过
    待审核 --> 草稿 : 驳回
    已发布 --> [*]`,
  },
  {
    id: 'gantt', label: '甘特图', code: `gantt
    title 项目排期
    dateFormat YYYY-MM-DD
    section 设计
    需求评审 :done, a1, 2026-01-01, 3d
    视觉稿 :active, a2, after a1, 5d
    section 开发
    前端实现 : a3, after a2, 10d
    联调上线 : a4, after a3, 4d`,
  },
  {
    id: 'pie', label: '饼图', code: `pie showData
    title 流量来源占比
    "直接访问" : 42
    "搜索引擎" : 31
    "社交媒体" : 18
    "外部引荐" : 9`,
  },
  {
    id: 'er', label: 'ER 图', code: `erDiagram
    CUSTOMER ||--o{ ORDER : places
    ORDER ||--|{ LINE_ITEM : contains
    CUSTOMER {
      string name
      string email
    }
    ORDER {
      int id
      date created_at
    }`,
  },
];

type Theme = 'default' | 'neutral' | 'dark' | 'forest';

const MermaidEditorTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, show, copy } = useToast();
  const [code, setCode] = useState<string>(TEMPLATES[0].code);
  const [activeTemplate, setActiveTemplate] = useState<string>('flow');
  const [theme, setTheme] = useState<Theme>('default');
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const engineRef = useRef<typeof import('mermaid').default | null>(null);
  const renderSeq = useRef<number>(0);

  const getEngine = useCallback(async () => {
    if (!engineRef.current) {
      const mod = await import('mermaid');
      engineRef.current = mod.default;
    }
    return engineRef.current as NonNullable<typeof engineRef.current>;
  }, []);

  const render = useCallback(async (text: string, nextTheme: Theme) => {
    const seq = ++renderSeq.current;
    setBusy(true);
    setError('');
    try {
      const engine = await getEngine();
      engine.initialize({ startOnLoad: false, theme: nextTheme, securityLevel: 'strict' });
      const result = await engine.render(`mermaid-preview-${seq}`, text);
      if (seq !== renderSeq.current) return;
      setSvg(result.svg);
    } catch (e) {
      if (seq !== renderSeq.current) return;
      setSvg('');
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (seq === renderSeq.current) setBusy(false);
    }
  }, [getEngine]);

  useEffect(() => {
    const id = window.setTimeout(() => { void render(code, theme); }, 350);
    return () => window.clearTimeout(id);
  }, [code, theme, render]);

  const download = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const exportSvg = () => {
    if (!svg) { show(tr('请先生成图表'), 'error'); return; }
    download(new Blob([normalizeSvg(svg)], { type: 'image/svg+xml;charset=utf-8' }), 'mermaid-diagram.svg');
  };

  const exportPng = async () => {
    if (!svg) { show(tr('请先生成图表'), 'error'); return; }
    try {
      download(await svgToPng(svg, 2), 'mermaid-diagram@2x.png');
    } catch {
      show(tr('导出 PNG 失败'), 'error');
    }
  };

  const inputClass = 'rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/60 px-3 py-1.5 text-xs text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none';
  const ghostButton = 'flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors';

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-7xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('Mermaid 图表编辑器')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('写几行文本就能生成流程图、时序图、甘特图与 ER 图，实时预览并导出高清 SVG / PNG，语法检查全在本地完成。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-7xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-gray-200 dark:border-gray-700/50">
          {TEMPLATES.map((t) => (
            <button key={t.id} type="button" onClick={() => { setActiveTemplate(t.id); setCode(t.code); }} className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${activeTemplate === t.id ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-900/60 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800'}`}>{tr(t.label)}</button>
          ))}
          <div className="ml-auto flex items-center gap-2">
            <label className="flex flex-col gap-1 text-xs text-gray-600 dark:text-gray-300">
              {tr('主题')}
              <select value={theme} onChange={(e) => setTheme(e.target.value as Theme)} className={inputClass}>
                <option value="default">default</option><option value="neutral">neutral</option><option value="forest">forest</option><option value="dark">dark</option>
              </select>
            </label>
            <button type="button" onClick={() => void render(code, theme)} className={`${ghostButton} mt-4`}><span className="material-symbols-outlined text-base">refresh</span>{tr('重新渲染')}</button>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('Mermaid 源码')}</label>
              <button type="button" onClick={() => copy(code, tr('已复制'), tr('复制失败'))} className={ghostButton}>{tr('复制源码')}</button>
            </div>
            <textarea value={code} onChange={(e) => { setCode(e.target.value); setActiveTemplate(''); }} spellCheck={false} className="min-h-[440px] w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 p-3 font-mono text-xs leading-relaxed text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none" />
            {error && <p className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 p-2 text-[11px] leading-relaxed break-words text-red-600 dark:text-red-400">{tr('语法错误')}：{error}</p>}
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('图表预览')} {busy && `· ${tr('处理中...')}`}</label>
              <div className="flex gap-2">
                <button type="button" onClick={exportSvg} disabled={!svg} className={ghostButton}>{tr('导出 SVG')}</button>
                <button type="button" onClick={() => void exportPng()} disabled={!svg} className={ghostButton}>{tr('导出 PNG')}</button>
              </div>
            </div>
            <div className="flex min-h-[440px] items-center justify-center overflow-auto rounded-lg border border-gray-200 dark:border-gray-700 bg-white p-4">
              {svg ? <div className="mermaid-output flex max-w-full items-center justify-center [&_svg]:max-w-full [&_svg]:h-auto" dangerouslySetInnerHTML={{ __html: svg }} /> : <span className="text-xs text-gray-400">{error ? tr('修正语法后自动生成') : tr('转换结果将显示在此处')}</span>}
            </div>
          </div>
        </div>

        <p className="mt-5 border-t border-gray-200 dark:border-gray-700/50 pt-4 text-xs text-gray-500 dark:text-gray-400">{tr('图表引擎按需加载，仅在首次打开本工具时下载；渲染与导出都在浏览器内完成，源码不会发送到任何服务。')}</p>
      </div>
    </div>
  );
};

export default MermaidEditorTool;
