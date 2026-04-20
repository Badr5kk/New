type ToastType = 'success' | 'error' | 'info';

interface ToastEvent {
  id: string;
  message: string;
  type: ToastType;
}

type Listener = (event: ToastEvent) => void;

const listeners = new Set<Listener>();

function emit(message: string, type: ToastType) {
  const event: ToastEvent = { id: `${Date.now()}-${Math.random()}`, message, type };
  listeners.forEach((l) => l(event));
}

export const toast = {
  success: (message: string) => emit(message, 'success'),
  error:   (message: string) => emit(message, 'error'),
  info:    (message: string) => emit(message, 'info'),
  _subscribe: (fn: Listener) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
