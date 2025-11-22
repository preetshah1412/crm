import { useEffect, useState } from 'react';
import clsx from 'clsx';

import { toast, type ToastPayload } from '@/utils/toast';

const ToastViewport = () => {
  const [messages, setMessages] = useState<ToastPayload[]>([]);

  useEffect(() => {
    const unsubscribe = toast.subscribe((payload) => {
      setMessages((prev) => [...prev, payload]);
      window.setTimeout(() => {
        setMessages((prev) => prev.filter((message) => message.id !== payload.id));
      }, payload.duration ?? 4000);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 flex flex-col items-center gap-2 px-4">
      {messages.map((message) => (
        <div
          key={message.id}
          className={clsx(
            'pointer-events-auto w-full max-w-sm rounded-xl border bg-white px-4 py-3 text-sm shadow-lg',
            message.type === 'success' && 'border-emerald-100 text-emerald-800',
            message.type === 'error' && 'border-red-100 text-red-700',
            message.type === 'info' && 'border-slate-200 text-slate-700'
          )}
        >
          <p className="font-semibold">{message.title}</p>
          {message.description && <p className="text-xs text-slate-500">{message.description}</p>}
          {message.action && (
            <button
              type="button"
              onClick={message.action.onClick}
              className="mt-2 text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              {message.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
};

export default ToastViewport;
