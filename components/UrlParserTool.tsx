import React, { useCallback, useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

export interface QueryParam {
  id: number;
  key: string;
  value: string;
  enabled: boolean;
}

export interface UrlParts {
  scheme: string;
  username: string;
  password: string;
  host: string;
  hostname: string;
  port: string;
  path: string;
  query: string;
  hash: string;
  valid: boolean;
}

export const normalizeInput = (raw: string): string => {
  const s = raw.trim();
  if (!s) return '';
  return /^[a-zA-Z][a-zA-Z\d+.-]*:\/\//.test(s) || /^[a-zA-Z][a-zA-Z\d+.-]*:/.test(s) ? s : `https://${s}`;
};

export const parseUrlParts = (raw: string): UrlParts => {
  const empty: UrlParts = { scheme: '', username: '', password: '', host: '', hostname: '', port: '', path: '', query: '', hash: '', valid: false };
  if (!raw.trim()) return empty;
  try {
    const u = new URL(normalizeInput(raw));
    return {
      scheme: u.protocol.replace(/:$/, ''),
      username: u.username,
      password: u.password,
      host: u.host,
      hostname: u.hostname,
      port: u.port,
      path: u.pathname,
      query: u.search.replace(/^\?/, ''),
      hash: u.hash.replace(/^#/, ''),
      valid: true,
    };
  } catch {
    return empty;
  }
};

/** 保留重复键与顺序，URLSearchParams 会自动解码百分号编码。 */
export const parseQuery = (query: string): QueryParam[] => {
  if (!query) return [];
  const sp = new URLSearchParams(query.replace(/^\?/, ''));
  const out: QueryParam[] = [];
  let id = 1;
  sp.forEach((value, key) => out.push({ id: id++, key, value, enabled: true }));
  return out;
};

export const buildQuery = (params: QueryParam[], spaceAsPlus: boolean): string => {
  const sp = new URLSearchParams();
  params.filter((p) => p.enabled && p.key !== '').forEach((p) => sp.append(p.key, p.value));
  const s = sp.toString();
  return spaceAsPlus ? s : s.replace(/\+/g, '%20');
};

export const rebuildUrl = (parts: UrlParts, query: string, spaceAsPlus = true): string => {
  if (!parts.valid && !parts.host) return '';
  const auth = parts.username ? `${parts.username}${parts.password ? `:${parts.password}` : ''}@` : '';
  const scheme = parts.scheme || 'https';
  const host = parts.host || [parts.hostname, parts.port].filter(Boolean).join(':');
  const q = buildQuery(parseQuery(query), spaceAsPlus);
  return `${scheme}://${auth}${host}${parts.path || '/'}${q ? `?${q}` : ''}${parts.hash ? `#${parts.hash}` : ''}`;
};

export const appendUtm = (raw: string, source: string, medium: string, campaign: string): string => {
  if (!raw.trim()) return '';
  try {
    const u = new URL(normalizeInput(raw));
    if (source) u.searchParams.set('utm_source', source);
    if (medium) u.searchParams.set('utm_medium', medium);
    if (campaign) u.searchParams.set('utm_campaign', campaign);
    return u.toString();
  } catch {
    return '';
  }
};

let nextId = 1000;
const newId = () => ++nextId;

const SAMPLE = 'https://user:pass@example.com:8443/docs/search?q=%E4%B8%AD%E6%96%87%20test&page=1&page=2&tag=a+b&tag=cli#results';

const UrlParserTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, copy, show } = useToast();
  const [raw, setRaw] = useState<string>(SAMPLE);
  const [params, setParams] = useState<QueryParam[]>(() => parseQuery(parseUrlParts(SAMPLE).query));
  const [spaceAsPlus, setSpaceAsPlus] = useState<boolean>(true);
  const [skipEmpty, setSkipEmpty] = useState<boolean>(false);
  const [utmSource, setUtmSource] = useState<string>('wechat');
  const [utmMedium, setUtmMedium] = useState<string>('social');
  const [utmCampaign, setUtmCampaign] = useState<string>('launch');
  const [batch, setBatch] = useState<string>('https://example.com/a\nhttps://example.com/b?x=1');

  const parts = useMemo(() => parseUrlParts(raw), [raw]);
  const output = useMemo(() => {
    const active = params.filter((p) => p.enabled && (!skipEmpty || p.value !== ''));
    const q = buildQuery(active, spaceAsPlus);
    const auth = parts.username ? `${parts.username}${parts.password ? `:${parts.password}` : ''}@` : '';
    if (!parts.valid && !parts.host) return '';
    return `${parts.scheme || 'https'}://${auth}${parts.host}${parts.path || '/'}${q ? `?${q}` : ''}${parts.hash ? `#${parts.hash}` : ''}`;
  }, [params, spaceAsPlus, skipEmpty, parts]);

  const applyRaw = useCallback((value: string) => {
    setRaw(value);
    setParams(parseQuery(parseUrlParts(value).query));
  }, []);

  const update = (id: number, patch: Partial<QueryParam>) => setParams((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const move = (index: number, delta: number) => setParams((prev) => {
    const next = [...prev];
    const j = index + delta;
    if (j < 0 || j >= next.length) return prev;
    [next[index], next[j]] = [next[j], next[index]];
    return next;
  });
  const batchOut = useMemo(() => batch.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => appendUtm(l, utmSource, utmMedium, utmCampaign) || `# ${tr('无效链接')}: ${l}`).join('\n'), [batch, utmSource, utmMedium, utmCampaign, tr]);

  const inputClass = 'w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/60 px-3 py-1.5 text-xs text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none';
  const ghostButton = 'flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors';
  const fieldRows: { key: keyof UrlParts; label: string }[] = [
    { key: 'scheme', label: '协议' }, { key: 'host', label: '主机' }, { key: 'port', label: '端口' },
    { key: 'path', label: '路径' }, { key: 'hash', label: '片段' }, { key: 'username', label: '用户名' },
  ];

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('URL 解析与查询参数编辑器')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('把链接拆成协议、主机、路径与参数表格，可视化增删改查、排序并自动编码重建，还能批量追加 UTM 参数。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
        <textarea value={raw} onChange={(e) => applyRaw(e.target.value)} spellCheck={false} placeholder={tr('粘贴需要解析的 URL...')} className="min-h-20 w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 p-3 font-mono text-xs leading-relaxed text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none" />
        {!parts.valid && raw.trim() && <p className="mt-2 text-xs text-red-500">{tr('无法解析该链接，请检查格式')}</p>}

        <div className="mt-5 grid gap-5 lg:grid-cols-[260px_1fr]">
          <div className="flex flex-col gap-2">
            <p className="text-xs font-bold text-gray-700 dark:text-gray-200">{tr('链接组成')}</p>
            <div className="rounded-lg border border-gray-200 dark:border-gray-700/50 divide-y divide-gray-100 dark:divide-gray-800">
              {fieldRows.map((f) => (
                <div key={f.key} className="flex items-start justify-between gap-2 px-3 py-2">
                  <span className="shrink-0 text-[11px] text-gray-500 dark:text-gray-400">{tr(f.label)}</span>
                  <span className="break-all text-right font-mono text-[11px] text-gray-800 dark:text-gray-200">{String(parts[f.key] || '—')}</span>
                </div>
              ))}
            </div>
            {parts.password && <p className="text-[11px] text-amber-600 dark:text-amber-400">{tr('链接内包含密码，分享前请注意脱敏。')}</p>}
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-gray-700 dark:text-gray-200">{tr('查询参数')} · {params.filter((p) => p.enabled).length} {tr('项')}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setParams((p) => [...p, { id: newId(), key: '', value: '', enabled: true }])} className={ghostButton}><span className="material-symbols-outlined text-base">add</span>{tr('添加参数')}</button>
                <button type="button" onClick={() => setParams((p) => [...p].sort((a, b) => a.key.localeCompare(b.key)))} className={ghostButton}>{tr('按键排序')}</button>
              </div>
            </div>

            <div className="max-h-72 overflow-auto rounded-lg border border-gray-200 dark:border-gray-700/50">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-gray-50 dark:bg-gray-900/80 text-gray-600 dark:text-gray-300">
                  <tr><th className="w-10 px-2 py-2"></th><th className="w-1/3 px-2 py-2 font-semibold">{tr('参数名')}</th><th className="px-2 py-2 font-semibold">{tr('参数值（已解码）')}</th><th className="w-24 px-2 py-2 font-semibold">{tr('操作')}</th></tr>
                </thead>
                <tbody>
                  {params.length === 0 && <tr><td colSpan={4} className="px-3 py-6 text-center text-gray-400">{tr('暂无查询参数')}</td></tr>}
                  {params.map((p, i) => (
                    <tr key={p.id} className={`border-t border-gray-100 dark:border-gray-800 ${p.enabled ? '' : 'opacity-45'}`}>
                      <td className="px-2 py-1.5"><input type="checkbox" checked={p.enabled} onChange={(e) => update(p.id, { enabled: e.target.checked })} className="accent-primary" /></td>
                      <td className="px-2 py-1.5"><input value={p.key} onChange={(e) => update(p.id, { key: e.target.value })} className="w-full rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/60 px-2 py-1 font-mono text-[11px] focus:border-primary focus:outline-none" /></td>
                      <td className="px-2 py-1.5"><input value={p.value} onChange={(e) => update(p.id, { value: e.target.value })} className="w-full rounded border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900/60 px-2 py-1 font-mono text-[11px] focus:border-primary focus:outline-none" /></td>
                      <td className="px-2 py-1.5">
                        <div className="flex gap-0.5">
                          <button type="button" onClick={() => move(i, -1)} title={tr('上移')} className="rounded p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"><span className="material-symbols-outlined text-sm">arrow_upward</span></button>
                          <button type="button" onClick={() => move(i, 1)} title={tr('下移')} className="rounded p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"><span className="material-symbols-outlined text-sm">arrow_downward</span></button>
                          <button type="button" onClick={() => setParams((prev) => prev.filter((x) => x.id !== p.id))} title={tr('删除')} className="rounded p-1 text-gray-400 hover:text-red-500"><span className="material-symbols-outlined text-sm">delete</span></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-gray-600 dark:text-gray-300">
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={spaceAsPlus} onChange={(e) => setSpaceAsPlus(e.target.checked)} className="accent-primary" />{tr('空格编码为 +')}</label>
              <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={skipEmpty} onChange={(e) => setSkipEmpty(e.target.checked)} className="accent-primary" />{tr('忽略空值参数')}</label>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('重建后的 URL')}</label>
                <button type="button" onClick={() => copy(output, tr('已复制'), tr('复制失败'))} className={ghostButton}>{tr('复制')}</button>
              </div>
              <textarea value={output} readOnly spellCheck={false} className="min-h-20 w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-primary/5 p-3 font-mono text-xs leading-relaxed text-gray-900 dark:text-gray-100 focus:outline-none" />
              <button type="button" onClick={() => { applyRaw(output); show(tr('已用重建结果重新解析')); }} className={`${ghostButton} self-start`}>{tr('用结果覆盖输入')}</button>
            </div>
          </div>
        </div>

        <div className="mt-6 border-t border-gray-200 dark:border-gray-700/50 pt-5">
          <p className="text-xs font-bold text-gray-700 dark:text-gray-200">{tr('批量追加 UTM 参数')}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {[
              { label: 'utm_source', value: utmSource, set: setUtmSource },
              { label: 'utm_medium', value: utmMedium, set: setUtmMedium },
              { label: 'utm_campaign', value: utmCampaign, set: setUtmCampaign },
            ].map((f) => <label key={f.label} className="flex flex-col gap-1 text-[11px] text-gray-600 dark:text-gray-300">{f.label}<input value={f.value} onChange={(e) => f.set(e.target.value)} className={inputClass} /></label>)}
          </div>
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            <textarea value={batch} onChange={(e) => setBatch(e.target.value)} spellCheck={false} placeholder={tr('每行一个链接...')} className="min-h-28 w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 p-3 font-mono text-[11px] text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none" />
            <div className="relative">
              <textarea value={batchOut} readOnly spellCheck={false} className="min-h-28 w-full resize-y rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 p-3 font-mono text-[11px] text-gray-900 dark:text-gray-100 focus:outline-none" />
              <button type="button" onClick={() => copy(batchOut, tr('已复制'), tr('复制失败'))} className={`${ghostButton} absolute right-2 bottom-2 bg-white dark:bg-gray-800`}>{tr('复制全部')}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UrlParserTool;
