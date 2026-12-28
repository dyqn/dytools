import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

interface SqlJsDatabase {
  exec: (sql: string) => { columns: string[]; values: unknown[][] }[];
  close: () => void;
}
interface SqlJsStatic {
  Database: new (data?: Uint8Array) => SqlJsDatabase;
}
declare global {
  interface Window {
    initSqlJs?: (config: { locateFile: (file: string) => string }) => Promise<SqlJsStatic>;
  }
}

interface QueryResult {
  columns: string[];
  values: unknown[][];
  sql: string;
}

let sqlLoader: Promise<SqlJsStatic> | null = null;
const loadSqlJs = (): Promise<SqlJsStatic> => {
  if (sqlLoader) return sqlLoader;
  sqlLoader = new Promise<SqlJsStatic>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/libs/sql.js/sql-wasm.js';
    script.async = true;
    script.onload = async () => {
      try {
        if (!window.initSqlJs) throw new Error('initSqlJs unavailable');
        const SQL = await window.initSqlJs({ locateFile: () => '/libs/sql.js/sql-wasm.wasm' });
        resolve(SQL);
      } catch (err) {
        reject(err);
      }
    };
    script.onerror = () => reject(new Error('sql-wasm.js load failed'));
    document.head.appendChild(script);
  });
  return sqlLoader;
};

const isReadOnly = (sql: string): boolean => {
  const cleaned = sql.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/;+\s*$/, '');
  if (!cleaned || cleaned.includes(';')) return false;
  return /^(SELECT|WITH|PRAGMA|EXPLAIN)\b/i.test(cleaned);
};

const quoteIdent = (name: string) => `"${name.replace(/"/g, '""')}"`;

const toCsvCell = (value: unknown): string => {
  const s = value === null || value === undefined ? '' : String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const resultToCsv = (result: QueryResult): string =>
  [result.columns.map(toCsvCell).join(','), ...result.values.map((row) => row.map(toCsvCell).join(','))].join('\r\n');

const SqliteViewerTool: React.FC = () => {
  const tr = useTr();
  const { toast, isFadingOut, show } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const dbRef = useRef<SqlJsDatabase | null>(null);

  const [fileName, setFileName] = useState<string>('');
  const [tables, setTables] = useState<string[]>([]);
  const [activeTable, setActiveTable] = useState<string>('');
  const [sql, setSql] = useState<string>('');
  const [result, setResult] = useState<QueryResult | null>(null);
  const [busy, setBusy] = useState<boolean>(false);

  useEffect(() => () => {
    dbRef.current?.close();
    dbRef.current = null;
  }, []);

  const runQuery = useCallback((query: string, label?: string) => {
    const db = dbRef.current;
    if (!db) return;
    if (!isReadOnly(query)) {
      show(tr('只允许执行单条只读查询（SELECT / WITH / PRAGMA / EXPLAIN）'), 'error');
      return;
    }
    try {
      const statements = db.exec(query);
      const last = statements[statements.length - 1];
      if (!last) {
        setResult({ columns: [], values: [], sql: query });
        show(tr('查询没有返回结果'));
      } else {
        setResult({ columns: last.columns, values: last.values.slice(0, 500), sql: label ?? query });
        show(tr('查询完成，共 {n} 行', { n: last.values.length }));
      }
    } catch (err) {
      show(tr('查询失败：{msg}', { msg: err instanceof Error ? err.message : String(err) }), 'error');
    }
  }, [show, tr]);

  const openFile = useCallback(async (file: File) => {
    setBusy(true);
    try {
      const SQL = await loadSqlJs();
      dbRef.current?.close();
      dbRef.current = new SQL.Database(new Uint8Array(await file.arrayBuffer()));
      const meta = dbRef.current.exec("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")[0];
      const list = meta ? meta.values.map((row) => String(row[0])) : [];
      setFileName(file.name);
      setTables(list);
      setActiveTable('');
      setResult(null);
      setSql('');
      if (list.length) {
        setActiveTable(list[0]);
        const q = `SELECT * FROM ${quoteIdent(list[0])} LIMIT 500`;
        setSql(q);
        runQuery(q, list[0]);
      } else {
        show(tr('未在文件中找到数据表'));
      }
      if (fileRef.current) fileRef.current.value = '';
    } catch {
      show(tr('无法打开数据库，请确认是有效的 SQLite 文件'), 'error');
    } finally {
      setBusy(false);
    }
  }, [runQuery, show, tr]);

  const selectTable = (name: string) => {
    setActiveTable(name);
    const q = `SELECT * FROM ${quoteIdent(name)} LIMIT 500`;
    setSql(q);
    runQuery(q, name);
  };

  const downloadCsv = () => {
    if (!result) return;
    const blob = new Blob(['\ufeff' + resultToCsv(result)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeTable || 'query'}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const ghostButton = 'flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors';

  return (
    <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
        <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('SQLite 本地查看器')}</p>
        <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('在浏览器里直接打开 SQLite 数据库，浏览表数据、执行只读 SELECT 查询并导出 CSV，无需安装客户端、不上传文件。')}</p>
      </div>

      <Toast toast={toast} isFadingOut={isFadingOut} />

      <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-200 dark:border-gray-700/50">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className={ghostButton + ' !bg-primary !text-white !border-primary'}>
              <span className="material-symbols-outlined text-base">upload_file</span>{tr('打开 SQLite 文件')}
            </button>
            <input ref={fileRef} type="file" accept=".db,.sqlite,.sqlite3,.db3,application/x-sqlite3" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) openFile(f); }} />
            {fileName && <span className="text-xs text-gray-500 dark:text-gray-400">{fileName} · {tables.length} {tr('张表')}</span>}
          </div>
          {result && (
            <button type="button" onClick={downloadCsv} className={ghostButton}><span className="material-symbols-outlined text-base">download</span>{tr('导出 CSV')}</button>
          )}
        </div>

        {!fileName ? (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) openFile(f); }}
            onClick={() => fileRef.current?.click()}
            className="mt-4 flex min-h-60 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-primary/60 transition-colors"
          >
            <span className="material-symbols-outlined text-4xl">database</span>
            <p className="text-sm font-medium">{tr('点击或拖入 .db / .sqlite / .sqlite3 文件')}</p>
            <p className="text-xs">{tr('首次使用会加载本地 SQLite WASM 引擎，数据库不会离开浏览器')}</p>
          </div>
        ) : (
          <div className="grid gap-5 pt-5 lg:grid-cols-[200px_1fr]">
            <div className="flex flex-col gap-1">
              <p className="text-xs font-semibold text-gray-700 dark:text-gray-200 mb-1">{tr('数据表')}</p>
              <div className="flex max-h-80 flex-col gap-1 overflow-auto rounded-lg border border-gray-200 dark:border-gray-700 p-1">
                {tables.map((name) => (
                  <button key={name} type="button" onClick={() => selectTable(name)} className={`truncate rounded px-2 py-1.5 text-left text-xs transition-colors ${activeTable === name ? 'bg-primary text-white' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
                    {name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-gray-700 dark:text-gray-200">{tr('只读 SQL 查询')}</label>
                <div className="flex gap-2">
                  <input
                    value={sql}
                    onChange={(e) => setSql(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') runQuery(sql); }}
                    spellCheck={false}
                    className="min-w-0 flex-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/60 px-3 py-1.5 font-mono text-xs text-gray-900 dark:text-gray-100 focus:border-primary focus:outline-none"
                  />
                  <button type="button" onClick={() => runQuery(sql)} className={ghostButton + ' !bg-primary !text-white !border-primary'}>{tr('执行')}</button>
                </div>
              </div>

              {result && (
                <div className="flex flex-col gap-2">
                  <p className="text-xs text-gray-500 dark:text-gray-400">{result.columns.length} {tr('列')} · {result.values.length} {tr('行')}{result.values.length === 500 ? ` (${tr('最多显示 500 行')})` : ''}</p>
                  <div className="max-h-96 overflow-auto rounded-lg border border-gray-200 dark:border-gray-700">
                    <table className="w-full border-collapse text-left font-mono text-xs">
                      <thead className="sticky top-0 bg-gray-100 dark:bg-gray-900">
                        <tr>{result.columns.map((col, i) => <th key={i} className="border-b border-gray-200 dark:border-gray-700 px-2.5 py-1.5 font-semibold text-gray-700 dark:text-gray-200 whitespace-nowrap">{col}</th>)}</tr>
                      </thead>
                      <tbody>
                        {result.values.map((row, r) => (
                          <tr key={r} className="even:bg-gray-50 dark:even:bg-gray-900/40">
                            {row.map((cell, c) => <td key={c} className="border-b border-gray-100 dark:border-gray-800 px-2.5 py-1.5 text-gray-700 dark:text-gray-300 whitespace-nowrap max-w-xs truncate" title={cell === null ? 'NULL' : String(cell)}>{cell === null || cell === undefined ? <span className="text-gray-400 italic">NULL</span> : String(cell)}</td>)}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SqliteViewerTool;
