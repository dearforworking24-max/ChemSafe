"use client";

import { useEffect, useState } from 'react';
import { X, MessageCircle } from 'lucide-react';
import { LineFlexAlertPayload } from '@/lib/line-oa-client';

interface ToastItem extends LineFlexAlertPayload {
  id: string;
  timestamp: string;
}

export default function LineDemoToast() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<ToastItem>;
      if (!custom.detail) return;
      setItems(prev => [custom.detail, ...prev].slice(0, 3));
      const targetId = custom.detail.id;
      setTimeout(() => {
        setItems(prev => prev.filter(x => x.id !== targetId));
      }, 7500);
    };

    window.addEventListener('chemsafe:line-preview', handler);
    return () => window.removeEventListener('chemsafe:line-preview', handler);
  }, []);

  if (items.length === 0) return null;

  const headerColorMap: Record<ToastItem['badgeColor'], string> = {
    emerald: 'bg-[#149b5f]',
    amber: 'bg-amber-600',
    red: 'bg-red-600',
    blue: 'bg-blue-600',
    purple: 'bg-purple-600',
  };

  return (
    <div className="fixed bottom-4 right-4 z-[90] flex flex-col gap-3 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
      {items.map(item => (
        <div
          key={item.id}
          className="pointer-events-auto bg-white dark:bg-[#101520] border-2 border-[#06C755] rounded-2xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 duration-200 text-xs"
        >
          {/* LINE Official Account Top Strip */}
          <div className="bg-[#06C755] text-white px-3.5 py-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-bold">
              <MessageCircle size={14} className="fill-white" />
              <span>LINE OA • ChemSafe Alert</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] opacity-90">{item.timestamp}</span>
              <button
                type="button"
                onClick={() => setItems(prev => prev.filter(x => x.id !== item.id))}
                className="hover:opacity-80 cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Simulated Flex Message Bubble */}
          <div className="p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`${headerColorMap[item.badgeColor]} text-white text-[10px] font-bold px-2 py-0.5 rounded-md`}
              >
                {item.badge}
              </span>
              <span className="text-[10px] text-slate-400 truncate">
                ถึง: {item.recipientName}
              </span>
            </div>

            <p className="font-bold text-slate-900 dark:text-white text-sm leading-snug">
              {item.title}
            </p>

            <div className="bg-slate-50 dark:bg-[#171d2b] border border-slate-100 dark:border-slate-800 rounded-xl p-2.5 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
              {item.details.map((line, i) => (
                <p key={i} className="leading-relaxed">
                  {line}
                </p>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
