'use client';

import React, { useState } from 'react';
import { useTheme, AppTheme } from '../context/ThemeContext';

export const ThemeSwitcher: React.FC = () => {
  const { theme, setTheme, toggleLightDark, isLight } = useTheme();
  const [open, setOpen] = useState(false);

  const themeOptions: { id: AppTheme; label: string; icon: string; previewBg: string; desc: string }[] = [
    {
      id: 'dark',
      label: 'Midnight Dark',
      icon: '🌙',
      previewBg: 'bg-slate-950 border-cyan-500',
      desc: 'Sleek sports stadium dark theme'
    },
    {
      id: 'light',
      label: 'Stadium White',
      icon: '☀️',
      previewBg: 'bg-white border-slate-300',
      desc: 'Crisp bright day match theme'
    },
    {
      id: 'turf',
      label: 'Turf Green',
      icon: '🌿',
      previewBg: 'bg-emerald-950 border-emerald-500',
      desc: 'Lord\'s & MCG green cricket turf'
    },
    {
      id: 'royal',
      label: 'IPL Royal Blue',
      icon: '⚡',
      previewBg: 'bg-blue-950 border-cyan-400',
      desc: 'Electric IPL stadium night vibe'
    }
  ];

  return (
    <div className="relative">
      <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900/80 p-1 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-colors">
        {/* Quick 1-click Toggle */}
        <button
          onClick={toggleLightDark}
          className="w-8 h-8 rounded-xl flex items-center justify-center text-sm hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors text-slate-800 dark:text-slate-200"
          title={`Switch to ${isLight ? 'Dark' : 'Light'} Mode`}
        >
          {isLight ? '☀️' : '🌙'}
        </button>

        {/* Theme Palette Dropdown Button */}
        <button
          onClick={() => setOpen(!open)}
          className="px-2 py-1 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors flex items-center gap-1"
          title="Choose Color Theme"
        >
          <span className="text-xs">🎨</span>
          <span className="hidden sm:inline text-[11px] capitalize">{theme}</span>
          <span className="text-[9px] text-slate-400">▼</span>
        </button>
      </div>

      {/* Theme Picker Dropdown */}
      {open && (
        <div className="absolute right-0 mt-2 w-64 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl p-3 z-50 animate-in fade-in zoom-in-95 duration-150 space-y-2 text-slate-900 dark:text-slate-100">
          <div className="px-2 py-1 border-b border-slate-100 dark:border-slate-800 text-xs">
            <div className="font-bold text-slate-900 dark:text-white">Select App Theme</div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Backgrounds, text, and buttons adapt</div>
          </div>

          <div className="space-y-1">
            {themeOptions.map((opt) => (
              <button
                key={opt.id}
                onClick={() => {
                  setTheme(opt.id);
                  setOpen(false);
                }}
                className={`w-full text-left p-2.5 rounded-2xl transition-all flex items-center gap-3 ${
                  theme === opt.id
                    ? 'bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-300 dark:border-cyan-500/60 text-slate-950 dark:text-white font-bold'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs'
                }`}
              >
                <span className="text-lg">{opt.icon}</span>
                <div className="flex-1 overflow-hidden">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900 dark:text-white">{opt.label}</span>
                    {theme === opt.id && (
                      <span className="w-2 h-2 rounded-full bg-cyan-500"></span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{opt.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
