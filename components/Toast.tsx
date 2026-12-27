import React, { useCallback, useEffect, useRef, useState } from 'react';

type ToastKind = 'success' | 'error';

interface ToastState {
    message: string;
    kind: ToastKind;
}

/**
 * 顶部居中的全局提示气泡，与现有工具内的「已复制」提示样式保持一致。
 * 多个新工具共用，避免每个组件重复一份计时器逻辑。
 */
export const useToast = () => {
    const [toast, setToast] = useState<ToastState | null>(null);
    const [isFadingOut, setIsFadingOut] = useState<boolean>(false);
    const timersRef = useRef<number[]>([]);

    useEffect(() => () => {
        timersRef.current.forEach((id) => clearTimeout(id));
    }, []);

    const show = useCallback((message: string, kind: ToastKind = 'success') => {
        timersRef.current.forEach((id) => clearTimeout(id));
        setToast({ message, kind });
        setIsFadingOut(false);
        // 1.7 秒后开始淡出，2 秒后完全隐藏
        timersRef.current = [
            window.setTimeout(() => setIsFadingOut(true), 1700),
            window.setTimeout(() => {
                setToast(null);
                setIsFadingOut(false);
            }, 2000),
        ];
    }, []);

    const copy = useCallback(async (text: string, successMessage: string, errorMessage: string): Promise<boolean> => {
        try {
            await navigator.clipboard.writeText(text);
            show(successMessage);
            return true;
        } catch {
            show(errorMessage, 'error');
            return false;
        }
    }, [show]);

    return { toast, isFadingOut, show, copy };
};

export const Toast: React.FC<{ toast: ToastState | null; isFadingOut: boolean }> = ({ toast, isFadingOut }) => {
    if (!toast) return null;
    const isSuccess = toast.kind === 'success';
    return (
        <div className={`fixed top-8 left-1/2 -translate-x-1/2 z-50 ${isFadingOut ? 'animate-fade-out-up' : 'animate-fade-in-down'}`}>
            <div className={`${isSuccess ? 'bg-green-500' : 'bg-red-500'} text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-2`}>
                <span className="material-symbols-outlined text-xl">{isSuccess ? 'check_circle' : 'error'}</span>
                <span className="font-medium">{toast.message}</span>
            </div>
        </div>
    );
};

export default Toast;
