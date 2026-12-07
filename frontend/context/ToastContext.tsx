'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToastContextType {
  toast: {
    success: (title: string, message?: string, duration?: number) => void;
    error: (title: string, message?: string, duration?: number) => void;
    warning: (title: string, message?: string, duration?: number) => void;
    info: (title: string, message?: string, duration?: number) => void;
  };
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const addToast = useCallback((type: ToastType, title: string, message?: string, duration = 3500) => {
    const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const newToast: ToastMessage = { id, type, title, message, duration };

    setToasts(prev => [...prev.slice(-3), newToast]); // keep max 4 at once

    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  }, [removeToast]);

  const toast = {
    success: (title: string, message?: string, duration?: number) => addToast('success', title, message, duration),
    error: (title: string, message?: string, duration?: number) => addToast('error', title, message, duration),
    warning: (title: string, message?: string, duration?: number) => addToast('warning', title, message, duration),
    info: (title: string, message?: string, duration?: number) => addToast('info', title, message, duration),
  };

  const getStyle = (type: ToastType) => {
    switch (type) {
      case 'success':
        return {
          border: 'border-emerald-500/40',
          bg: 'bg-slate-900/95 text-white',
          glow: 'shadow-[0_12px_36px_rgba(16,185,129,0.28)]',
          iconColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
          accent: 'from-emerald-400 via-teal-400 to-emerald-600',
          Icon: CheckCircle2,
        };
      case 'error':
        return {
          border: 'border-rose-500/40',
          bg: 'bg-slate-900/95 text-white',
          glow: 'shadow-[0_12px_36px_rgba(244,63,94,0.28)]',
          iconColor: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
          accent: 'from-rose-500 via-red-500 to-rose-700',
          Icon: AlertCircle,
        };
      case 'warning':
        return {
          border: 'border-amber-500/40',
          bg: 'bg-slate-900/95 text-white',
          glow: 'shadow-[0_12px_36px_rgba(245,158,11,0.28)]',
          iconColor: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
          accent: 'from-amber-400 via-yellow-400 to-orange-500',
          Icon: AlertTriangle,
        };
      case 'info':
      default:
        return {
          border: 'border-cyan-500/40',
          bg: 'bg-slate-900/95 text-white',
          glow: 'shadow-[0_12px_36px_rgba(6,182,212,0.28)]',
          iconColor: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
          accent: 'from-cyan-400 via-blue-400 to-indigo-500',
          Icon: Info,
        };
    }
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}

      {/* Cloud Toast Container - Fixed on the bottom right */}
      <div 
        aria-live="polite"
        className="fixed bottom-6 right-6 z-[99999] flex flex-col gap-3 pointer-events-none max-w-sm w-full px-4 sm:px-0"
      >
        {toasts.map(t => {
          const conf = getStyle(t.type);
          const ToastIcon = conf.Icon;

          return (
            <div
              key={t.id}
              className={`pointer-events-auto relative overflow-hidden backdrop-blur-2xl border ${conf.border} ${conf.bg} ${conf.glow} rounded-2xl p-4 shadow-2xl flex items-start gap-3.5 transition-all duration-300 transform translate-y-0 opacity-100 hover:scale-[1.02]`}
              style={{
                background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.94) 0%, rgba(30, 41, 59, 0.98) 100%)',
              }}
            >
              {/* Glowing cloud accent bar on top */}
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${conf.accent}`} />

              {/* Icon Pill */}
              <div className={`mt-0.5 p-2 rounded-xl border ${conf.iconColor} shrink-0`}>
                <ToastIcon className="w-5 h-5" />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0 pr-1">
                <h4 className="text-xs sm:text-sm font-bold text-slate-100 leading-tight">
                  {t.title}
                </h4>
                {t.message && (
                  <p className="text-[11px] sm:text-xs text-slate-300 mt-1 leading-relaxed break-words font-medium">
                    {t.message}
                  </p>
                )}
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                className="shrink-0 p-1 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-white/10 transition-colors"
                aria-label="Close notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
