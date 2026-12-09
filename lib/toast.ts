export type ToastType = 'success' | 'error' | 'info';

export interface ToastEvent {
  id: string;
  message: string;
  type: ToastType;
}

type ToastListener = (toast: ToastEvent) => void;
const listeners = new Set<ToastListener>();

export function showToast(message: string, type: ToastType = 'info') {
  const event: ToastEvent = {
    id: `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    message,
    type
  };
  listeners.forEach((fn) => fn(event));
}

export function subscribeToasts(listener: ToastListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
