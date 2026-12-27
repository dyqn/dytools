import React, { useCallback, useState } from 'react';
import { useTr } from '../src/i18n/react';
import { useToast, Toast } from './Toast';

const PREFIX = 'DYTOOLS-AES-V1:';
const ITERATIONS = 210000;
const SALT_BYTES = 16;
const IV_BYTES = 12;

/** 复制为明确的 ArrayBuffer，兼容 TS 7 中 Uint8Array<ArrayBufferLike> 与 BufferSource 的差异 */
const toBuffer = (data: Uint8Array): ArrayBuffer => {
    const buffer = new ArrayBuffer(data.byteLength);
    new Uint8Array(buffer).set(data);
    return buffer;
};

const toBase64 = (bytes: Uint8Array): string => {
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
};

const fromBase64 = (value: string): Uint8Array => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));

const deriveKey = async (password: string, salt: Uint8Array): Promise<CryptoKey> => {
    const baseKey = await crypto.subtle.importKey(
        'raw',
        toBuffer(new TextEncoder().encode(password)),
        'PBKDF2',
        false,
        ['deriveKey'],
    );
    return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: toBuffer(salt), iterations: ITERATIONS, hash: 'SHA-256' },
        baseKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt'],
    );
};

const encryptText = async (plain: string, password: string): Promise<string> => {
    if (!crypto.subtle) throw new Error('SubtleCrypto unavailable');
    const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
    const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
    const key = await deriveKey(password, salt);
    const cipher = new Uint8Array(await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: toBuffer(iv) },
        key,
        toBuffer(new TextEncoder().encode(plain)),
    ));
    const combined = new Uint8Array(SALT_BYTES + IV_BYTES + cipher.length);
    combined.set(salt, 0);
    combined.set(iv, SALT_BYTES);
    combined.set(cipher, SALT_BYTES + IV_BYTES);
    return PREFIX + toBase64(combined);
};

const decryptText = async (payload: string, password: string): Promise<string> => {
    if (!crypto.subtle) throw new Error('SubtleCrypto unavailable');
    const raw = payload.trim();
    const body = raw.startsWith(PREFIX) ? raw.slice(PREFIX.length) : raw;
    const combined = fromBase64(body.replace(/\s/g, ''));
    if (combined.length < SALT_BYTES + IV_BYTES + 1) throw new Error('Ciphertext too short');
    const salt = combined.slice(0, SALT_BYTES);
    const iv = combined.slice(SALT_BYTES, SALT_BYTES + IV_BYTES);
    const cipher = combined.slice(SALT_BYTES + IV_BYTES);
    const key = await deriveKey(password, salt);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: toBuffer(iv) }, key, toBuffer(cipher));
    return new TextDecoder().decode(plain);
};

const AesEncryptTool: React.FC = () => {
    const tr = useTr();
    const { toast, isFadingOut, copy } = useToast();
    const [mode, setMode] = useState<'encrypt' | 'decrypt'>('encrypt');
    const [password, setPassword] = useState<string>('');
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [input, setInput] = useState<string>('');
    const [output, setOutput] = useState<string>('');
    const [error, setError] = useState<string>('');
    const [busy, setBusy] = useState<boolean>(false);

    const handleRun = useCallback(async () => {
        setError('');
        setOutput('');
        if (!input.trim()) { setError(tr('请输入需要处理的内容。')); return; }
        if (!password) { setError(tr('请先设置口令。')); return; }
        setBusy(true);
        try {
            const result = mode === 'encrypt'
                ? await encryptText(input, password)
                : await decryptText(input, password);
            setOutput(result);
        } catch (e) {
            const unavailable = e instanceof Error && e.message === 'SubtleCrypto unavailable';
            setError(unavailable ? tr('Web Crypto 需要 HTTPS 或 localhost 环境。') : tr('操作失败：口令错误或密文已损坏。'));
        } finally {
            setBusy(false);
        }
    }, [input, mode, password, tr]);

    const handleSwap = useCallback(() => {
        if (!output) return;
        setInput(output);
        setOutput('');
        setError('');
        setMode((prev) => (prev === 'encrypt' ? 'decrypt' : 'encrypt'));
    }, [output]);

    const baseButtonClass = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap';
    const ghostButtonClass = `${baseButtonClass} border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800`;

    return (
        <div className="flex w-full flex-col items-center px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex w-full max-w-6xl flex-col items-center gap-2 text-center mb-8">
                <p className="text-3xl font-black leading-tight tracking-tighter text-gray-900 dark:text-white sm:text-4xl">{tr('AES 文本加解密')}</p>
                <p className="text-base font-normal text-gray-500 dark:text-gray-400">{tr('使用口令在本地加密或解密文本，基于 Web Crypto 的 AES-GCM 算法。')}</p>
            </div>

            <Toast toast={toast} isFadingOut={isFadingOut} />

            <div className="w-full max-w-6xl rounded-xl border border-gray-200 dark:border-gray-700/50 bg-white dark:bg-gray-800/20 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-700/50 p-4">
                    <div className="inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-1">
                        {(['encrypt', 'decrypt'] as const).map((item) => (
                            <button
                                key={item}
                                type="button"
                                onClick={() => { setMode(item); setOutput(''); setError(''); }}
                                className={`${baseButtonClass} ${mode === item ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                            >
                                <span className="material-symbols-outlined text-base">{item === 'encrypt' ? 'lock' : 'lock_open'}</span>
                                <span>{item === 'encrypt' ? tr('加密') : tr('解密')}</span>
                            </button>
                        ))}
                    </div>
                    <span className="text-xs text-gray-400 dark:text-gray-500">{tr('AES-GCM 256 位 · PBKDF2 口令派生 · 本地运行')}</span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2">
                    <div className="flex flex-col p-4 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-gray-700/50">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">key</span>
                                {tr('口令')}
                            </h3>
                            <span className="text-xs text-gray-400 dark:text-gray-500">{tr('解密必须使用与加密相同的口令')}</span>
                        </div>
                        <div className="flex items-center gap-2 mb-3">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="flex-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary px-3 py-2.5 text-sm"
                                placeholder={tr('输入加密口令...')}
                                autoComplete="off"
                            />
                            <button type="button" onClick={() => setShowPassword((v) => !v)} className={`${ghostButtonClass} px-3 py-2.5`} aria-label={tr('显示或隐藏口令')}>
                                <span className="material-symbols-outlined text-base">{showPassword ? 'visibility_off' : 'visibility'}</span>
                            </button>
                        </div>
                        <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2 mb-3">
                            <span className="material-symbols-outlined text-xl">input</span>
                            {mode === 'encrypt' ? tr('明文内容') : tr('密文内容')}
                        </h3>
                        <textarea
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            className="flex-1 resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-gray-100 focus:outline-0 focus:ring-2 focus:ring-primary/20 focus:border-primary min-h-[240px] placeholder:text-gray-400 dark:placeholder:text-gray-500 p-4 text-sm leading-relaxed font-mono"
                            placeholder={mode === 'encrypt' ? tr('在此输入需要加密的文本...') : tr('在此粘贴以 DYTOOLS-AES-V1 开头的密文...')}
                            spellCheck={false}
                        ></textarea>
                    </div>

                    <div className="flex flex-col p-4 bg-gray-50/50 dark:bg-gray-800/30">
                        <div className="flex items-center justify-between mb-3 min-h-[36px]">
                            <h3 className="text-gray-900 dark:text-white text-base font-semibold leading-normal flex items-center gap-2">
                                <span className="material-symbols-outlined text-xl">output</span>
                                {tr('处理结果')}
                            </h3>
                            <button
                                type="button"
                                onClick={() => { void copy(output, tr('已复制到剪贴板!'), tr('复制失败')); }}
                                disabled={!output}
                                className={`${ghostButtonClass} disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                                <span className="material-symbols-outlined text-base">content_copy</span>
                                {tr('复制结果')}
                            </button>
                        </div>
                        {error ? (
                            <div className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/20 p-3 mb-3">
                                <span className="material-symbols-outlined text-lg text-red-500">error</span>
                                <p className="text-sm text-red-600 dark:text-red-400 break-all">{error}</p>
                            </div>
                        ) : null}
                        <textarea
                            value={output}
                            readOnly
                            className="flex-1 resize-none rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-0 min-h-[240px] placeholder:text-gray-400 dark:placeholder:text-gray-500 p-4 text-sm leading-relaxed font-mono"
                            placeholder={tr('结果将显示在此处')}
                            spellCheck={false}
                        ></textarea>
                        <div className="flex flex-wrap gap-2 mt-3">
                            <button
                                type="button"
                                onClick={() => { void handleRun(); }}
                                disabled={busy}
                                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium bg-primary text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                            >
                                <span className="material-symbols-outlined text-base">{mode === 'encrypt' ? 'enhanced_encryption' : 'decrypt'}</span>
                                {busy ? tr('处理中...') : mode === 'encrypt' ? tr('开始加密') : tr('开始解密')}
                            </button>
                            <button type="button" onClick={handleSwap} disabled={!output} className={`${ghostButtonClass} disabled:opacity-50 disabled:cursor-not-allowed`}>
                                <span className="material-symbols-outlined text-base">swap_vert</span>
                                {tr('用结果反向验证')}
                            </button>
                            <button type="button" onClick={() => { setInput(''); setOutput(''); setError(''); }} className={ghostButtonClass}>
                                <span className="material-symbols-outlined text-base">delete</span>
                                {tr('清空')}
                            </button>
                        </div>
                    </div>
                </div>

                <div className="border-t border-gray-200 dark:border-gray-700/50 p-4">
                    <h3 className="text-gray-900 dark:text-white text-sm font-semibold flex items-center gap-2 mb-2">
                        <span className="material-symbols-outlined text-lg">info</span>
                        {tr('算法与格式说明')}
                    </h3>
                    <p className="text-xs leading-relaxed text-gray-500 dark:text-gray-400">
                        {tr('口令经 PBKDF2-SHA256 迭代 210000 次派生出 256 位 AES-GCM 密钥；每次加密随机生成 16 字节 salt 与 12 字节 IV，与密文拼接后做 Base64 编码并加上版本前缀。AES-GCM 自带完整性校验，口令错误或密文被篡改都会解密失败。')}
                    </p>
                    <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">{tr('请妥善保存口令：工具不保存口令，也不提供找回功能，遗忘后密文无法恢复。')}</p>
                </div>
            </div>
        </div>
    );
};

export default AesEncryptTool;
