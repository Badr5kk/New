'use client';

import * as RadixToast from '@radix-ui/react-toast';
import { useEffect, useState } from 'react';
import { toast as toastEmitter } from '@/lib/toast';
import { CheckCircle, XCircle, Info, X } from 'lucide-react';

interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

const ICONS = {
  success: <CheckCircle size={16} className="text-green-600 flex-shrink-0" />,
  error:   <XCircle    size={16} className="text-red-600 flex-shrink-0"   />,
  info:    <Info       size={16} className="text-blue-600 flex-shrink-0"  />,
};

export function Toaster() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const unsub = toastEmitter._subscribe((event) => {
      setToasts((prev) => [...prev, event]);
    });
    return unsub;
  }, []);

  function dismiss(id: string) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  return (
    <RadixToast.Provider swipeDirection="right">
      {toasts.map((t) => (
        <RadixToast.Root
          key={t.id}
          open
          onOpenChange={(open) => { if (!open) dismiss(t.id); }}
          duration={3500}
          className="flex items-center gap-3 bg-white rounded-xl shadow-lg border border-gray-100 px-4 py-3 text-sm text-gray-800 min-w-[260px] max-w-sm animate-in slide-in-from-right-5"
        >
          {ICONS[t.type]}
          <RadixToast.Description className="flex-1">{t.message}</RadixToast.Description>
          <RadixToast.Close asChild>
            <button
              onClick={() => dismiss(t.id)}
              className="text-gray-400 hover:text-gray-600 transition-colors ml-1"
            >
              <X size={14} />
            </button>
          </RadixToast.Close>
        </RadixToast.Root>
      ))}
      <RadixToast.Viewport className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 outline-none" />
    </RadixToast.Provider>
  );
}
