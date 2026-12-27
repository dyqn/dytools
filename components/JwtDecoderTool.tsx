import React, { useMemo, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

interface ParsedJwt {
    header: string;
    payload: string;
    signature: string;
    claims: Record<string, unknown>;
}

const decodeBase64Url = (part: string): string => {
    const normalized = part.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
};

const encodeBase64Url = (text: string): string =>
    btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const makeSampleToken = (): string => {
    const now = Math.floor(Date.now() / 1000);
    const header = encodeBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = encodeBase64Url(JSON.stringify({
        sub: '1234567890',
        name: 'Demo User',
        iss: 'https://tools.dyqn.com',
        iat: now - 3600,
        exp: now + 30 * 86400,
    }));
    return `${header}.${payload}.demo-signature-not-verified`;
};

const CLAIM_LABELS: { key: string; label: string }[] = [
    { key: 'iss', label: '签发者 (iss)' },
    { key: 'sub', label: '主题 (sub)' },
    { key: 'aud', label: '受众 (aud)' },
    { key: 'exp', label: '过期时间 (exp)' },
    { key: 'nbf', label: '生效时间 (nbf)' },
    { key: 'iat', label: '签发时间 (iat)' },
    { key: 'jti', label: '唯一标识 (jti)' },
];

const JwtDecoderTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();
    const [token, setToken] = useState<string>('');

    const result = useMemo<{ data: ParsedJwt | null; error: string }>(() => {
        const raw = token.trim();
        if (!raw) return { data: null, error: '' };
        const parts = raw.split('.');
        if (parts.length < 2 || parts.length > 3) {
            return { data: null, error: tr('JWT 应由 2 或 3 段以 . 分隔的内容组成。') };
        }
        try {
            const header = JSON.stringify(JSON.parse(decodeBase64Url(parts[0])), null, 2);
            const claims = JSON.parse(decodeBase64Url(parts[1])) as Record<string, unknown>;
            return {
                data: {
                    header,
                    payload: JSON.stringify(claims, null, 2),
                    signature: parts[2] ?? '',
                    claims,
                },
                error: '',
            };
        } catch (e) {
            return { data: null, error: tr('解析失败：{msg}', { msg: (e as Error).message }) };
        }
    }, [token, tr]);

    const expInfo = useMemo(() => {
        const exp = result.data?.claims.exp;
        if (typeof exp !== 'number') return null;
        const diff = exp * 1000 - Date.now();
        const date = new Date(exp * 1000);
        return { diff, date, valid: diff > 0 };
    }, [result.data]);

    const nbfInfo = useMemo(() => {
        const nbf = result.data?.claims.nbf;
        if (typeof nbf !== 'number') return null;
        return { date: new Date(nbf * 1000), pending: nbf * 1000 > Date.now() };
    }, [result.data]);

    const formatRemaining = (ms: number): string => {
        const minutes = Math.floor(ms / 60000);
        if (minutes < 60) return tr('剩余 {n} 分钟', { n: Math.max(1, minutes) });
        const hours = Math.floor(minutes / 60);
        if (hours < 48) return tr('剩余 {n} 小时', { n: hours });
        return tr('剩余 {n} 天', { n: Math.floor(hours / 24) });
    };

    const displayClaim = (key: string, value: unknown): string => {
        if ((key === 'exp' || key === 'nbf' || key === 'iat') && typeof value === 'number') {
            return `${new Date(value * 1000).toLocaleString()} (${value})`;
        }
        return Array.isArray(value) ? value.join(', ') : String(value);
    };

    const baseButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap';
    const ghostButtonClass = `${baseButtonClass} border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800`;

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('JWT 解析器')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('粘贴 JWT Token，即时查看 Header、Payload 与过期状态。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="grid grid-cols-1 lg:grid-cols-2">
                    <div className="flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">key</span>
                                {tr('JWT Token')}
                            </h3>
                            <button type="button" onClick={() => setToken(makeSampleToken())} className={ghostButtonClass}>
                                <span className="material-symbols-outlined text-base">auto_fix_high</span>
                                <span>{tr('填入示例')}</span>
                            </button>
                        </div>
                        <textarea
                            value={token}
                            onChange={(e) => setToken(e.target.value)}
                            className="flex-1 resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[360px] placeholder:text-gray-400 dark:placeholder:text-gray-500 p-4 text-sm leading-relaxed font-mono break-all"
                            placeholder={tr('在此粘贴 JWT Token...')}
                            spellCheck={false}
                        ></textarea>
                        <div className="flex flex-wrap justify-end gap-2 mt-3">
                            <button type="button" onClick={() => setToken('')} disabled={!token} className={`${ghostButtonClass} disabled:opacity-50 disabled:cursor-not-allowed`}>
                                <span className="material-symbols-outlined text-base">delete</span>
                                <span>{tr('清空')}</span>
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">data_object</span>
                                {tr('解析结果')}
                            </h3>
                            {result.data && (
                                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${expInfo ? (expInfo.valid ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300') : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'}`}>
                                    {expInfo ? (expInfo.valid ? formatRemaining(expInfo.diff) : tr('已过期')) : tr('无过期时间')}
                                </span>
                            )}
                        </div>

                        {result.error ? (
                            <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 min-h-[360px] p-6 text-center gap-2">
                                <span className="material-symbols-outlined text-5xl text-red-400">error</span>
                                <p className="text-sm text-red-500 dark:text-red-400 break-all">{result.error}</p>
                            </div>
                        ) : !result.data ? (
                            <div className="flex flex-1 items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 min-h-[360px] text-gray-400 dark:text-gray-500 text-sm">
                                {tr('解析结果将显示在此处')}
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col gap-3">
                                {[
                                    { title: tr('Header'), content: result.data.header },
                                    { title: tr('Payload'), content: result.data.payload },
                                ].map((block) => (
                                    <div key={block.title} className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 overflow-hidden">
                                        <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 px-4 py-2">
                                            <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">{block.title}</span>
                                            <button
                                                type="button"
                                                onClick={() => copy(block.content, tr('已复制到剪贴板!'), tr('复制失败'))}
                                                className={`${baseButtonClass} bg-primary/10 text-primary hover:bg-primary/20`}
                                            >
                                                <span className="material-symbols-outlined text-base">content_copy</span>
                                                <span>{tr('复制')}</span>
                                            </button>
                                        </div>
                                        <pre className="p-4 text-xs font-mono leading-relaxed text-gray-800 dark:text-gray-200 overflow-auto max-h-48 whitespace-pre-wrap break-all">{block.content}</pre>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {result.data && (
                    <div className="border-t border-gray-200 dark:border-gray-700/50 p-4">
                        <h3 className="text-gray-900 dark:text-white text-sm font-semibold flex items-center gap-2 mb-3">
                            <span className="material-symbols-outlined text-lg">list_alt</span>
                            {tr('标准声明')}
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {CLAIM_LABELS.filter((item) => result.data!.claims[item.key] !== undefined).map((item) => (
                                <div key={item.key} className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-3 py-2 text-xs">
                                    <p className="text-gray-500 dark:text-gray-400 mb-0.5">{tr(item.label)}</p>
                                    <p className="font-mono text-gray-900 dark:text-gray-100 break-all">{displayClaim(item.key, result.data!.claims[item.key])}</p>
                                </div>
                            ))}
                            {expInfo && (
                                <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-3 py-2 text-xs">
                                    <p className="text-gray-500 dark:text-gray-400 mb-0.5">{tr('过期日期')}</p>
                                    <p className="font-mono text-gray-900 dark:text-gray-100">{expInfo.date.toLocaleString()}</p>
                                </div>
                            )}
                            {nbfInfo?.pending && (
                                <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 px-3 py-2 text-xs">
                                    <p className="text-amber-700 dark:text-amber-300 mb-0.5">{tr('尚未生效')}</p>
                                    <p className="font-mono text-amber-800 dark:text-amber-200">{nbfInfo.date.toLocaleString()}</p>
                                </div>
                            )}
                        </div>
                        <div className="mt-4 flex items-start gap-1.5 rounded-lg bg-gray-100 dark:bg-gray-800/60 p-3 text-xs text-gray-600 dark:text-gray-400">
                            <span className="material-symbols-outlined text-base shrink-0">lock</span>
                            <span>{tr('本工具只做 Base64URL 解码与 JSON 展示，不校验签名，也不会上传 Token。请勿在此粘贴包含敏感信息的生产环境密钥。')}</span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default JwtDecoderTool;
