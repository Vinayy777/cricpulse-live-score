'use client';

import React from 'react';
import { Delivery } from '../types/cricket';

interface BallBadgeProps {
  delivery: Delivery;
  isLatest?: boolean;
}

export const BallBadge: React.FC<BallBadgeProps> = ({ delivery, isLatest }) => {
  let label = `${delivery.runsScored}`;
  let bgClass = 'bg-slate-800 text-slate-200 border-slate-700';

  if (delivery.isWicket) {
    label = 'W';
    bgClass = 'bg-red-600 text-white border-red-500 font-bold shadow-md shadow-red-600/30';
  } else if (delivery.extraType === 'Wide') {
    label = delivery.extraRuns > 1 ? `${delivery.extraRuns}wd` : 'wd';
    bgClass = 'bg-amber-600/90 text-amber-100 border-amber-500 font-semibold';
  } else if (delivery.extraType === 'NoBall') {
    label = delivery.extraRuns > 1 ? `${delivery.extraRuns}nb` : 'nb';
    bgClass = 'bg-rose-600 text-rose-100 border-rose-500 font-semibold';
  } else if (delivery.extraType === 'Bye' || delivery.extraType === 'LegBye') {
    label = `${delivery.extraRuns}${delivery.extraType === 'Bye' ? 'b' : 'lb'}`;
    bgClass = 'bg-indigo-600/80 text-indigo-100 border-indigo-500';
  } else if (delivery.runsScored === 4) {
    label = '4';
    bgClass = 'bg-cyan-600 text-white border-cyan-400 font-bold shadow-md shadow-cyan-500/30';
  } else if (delivery.runsScored === 6) {
    label = '6';
    bgClass = 'bg-emerald-500 text-slate-950 border-emerald-300 font-black shadow-md shadow-emerald-500/40 ring-1 ring-emerald-300';
  } else if (delivery.runsScored === 0) {
    label = '•';
    bgClass = 'bg-slate-900 text-slate-400 border-slate-800 font-black';
  }

  return (
    <div
      title={delivery.commentary || `${label}`}
      className={`relative inline-flex items-center justify-center min-w-[30px] h-[30px] px-1.5 rounded-full border text-xs tracking-tight transition-all duration-200 ${bgClass} ${
        isLatest ? 'ball-animate scale-105 ring-2 ring-white/40' : ''
      }`}
    >
      {label}
    </div>
  );
};
