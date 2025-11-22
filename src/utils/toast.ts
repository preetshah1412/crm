export type ToastType = 'success' | 'error' | 'info';

export interface ToastPayload {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  duration?: number;
}

type ToastListener = (payload: ToastPayload) => void;

const listeners = new Set<ToastListener>();

const notify = (payload: ToastPayload) => {
  listeners.forEach((listener) => listener(payload));
};

export const toast = {
  subscribe(listener: ToastListener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  push(payload: Omit<ToastPayload, 'id'> & { id?: string }) {
    const message: ToastPayload = {
      id: payload.id ?? (typeof crypto !== 'undefined' ? crypto.randomUUID() : `${Date.now()}`),
      duration: payload.duration ?? 4000,
      ...payload,
    };
    notify(message);
    return message.id;
  },
  success(input: Omit<ToastPayload, 'id' | 'type'>) {
    return toast.push({ ...input, type: 'success' });
  },
  error(input: Omit<ToastPayload, 'id' | 'type'>) {
    return toast.push({ ...input, type: 'error' });
  },
  info(input: Omit<ToastPayload, 'id' | 'type'>) {
    return toast.push({ ...input, type: 'info' });
  },
};
