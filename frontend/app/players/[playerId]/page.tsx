'use client';

import React, { use, useState, useEffect } from 'react';
import Link from 'next/link';
import { Player } from '../../../types/cricket';
import { cricketApi } from '../../../lib/api';

interface PlayerPageProps {
  params: Promise<{ playerId: string }>;
}

export default function PlayerProfilePage({ params }: PlayerPageProps) {
  const resolvedParams = use(params);
  const playerId = Number(resolvedParams.playerId || 1);
  const [player, setPlayer] = useState<Player | null>(null);

  useEffect(() => {
    async function load() {
      const teams = await cricketApi.getTeams();
      for (const t of teams) {
        const found = t.players.find(p => p.playerId === playerId);
        if (found) {
          setPlayer(found);
          break;
        }
      }
    }
    load();
  }, [playerId]);

  if (!player) {
    return (
      <div className="text-center py-16 space-y-3">
        <p className="text-slate-400">Loading player profile...</p>
        <Link href="/teams" className="text-xs text-cyan-400 underline">Back to Teams</Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      <Link href="/teams" className="text-xs text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 flex items-center gap-1.5 transition-colors">
        ← Back to Teams & Rosters
      </Link>

      {/* Player Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-cyan-950/40 to-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 flex items-center justify-between flex-wrap gap-6 shadow-xl">
        <div className="flex items-center gap-5">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-cyan-600 to-emerald-500 flex items-center justify-center text-4xl shadow-xl shadow-cyan-500/20 text-white">
            👤
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-black text-white">{player.name}</h1>
              {player.isCaptain && <span className="bg-amber-500 text-slate-950 font-black px-2 py-0.5 rounded text-xs">Captain</span>}
              {player.isWicketKeeper && <span className="bg-cyan-500 text-slate-950 font-black px-2 py-0.5 rounded text-xs">Wicket-Keeper</span>}
            </div>
            <div className="text-xs text-cyan-300 font-semibold">{player.playerRole}</div>
            <div className="text-xs text-slate-400 font-mono">Jersey #{player.jerseyNo || '—'}</div>
          </div>
        </div>

        <div className="bg-slate-950/70 p-4 rounded-2xl border border-slate-800 text-xs space-y-1">
          <div><strong className="text-slate-400">Batting:</strong> <span className="text-white">{player.battingStyle}</span></div>
          <div><strong className="text-slate-400">Bowling:</strong> <span className="text-white">{player.bowlingStyle}</span></div>
        </div>
      </div>

      {/* Career Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {/* Batting Career */}
        <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-sm">
          <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400 flex items-center gap-2">
            <span>🏏</span> Batting Career Records
          </h3>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Matches</div>
              <div className="text-xl font-black font-mono text-slate-900 dark:text-white">18</div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Total Runs</div>
              <div className="text-xl font-black font-mono text-cyan-600 dark:text-cyan-300">542</div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">High Score</div>
              <div className="text-xl font-black font-mono text-amber-600 dark:text-amber-300">88*</div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Average</div>
              <div className="text-xl font-black font-mono text-slate-900 dark:text-white">41.6</div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Strike Rate</div>
              <div className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-300">148.2</div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">50s / 100s</div>
              <div className="text-xl font-black font-mono text-slate-900 dark:text-white">4 / 0</div>
            </div>
          </div>
        </div>

        {/* Bowling Career */}
        <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-4 shadow-sm">
          <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
            <span>⚾</span> Bowling Career Records
          </h3>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Overs</div>
              <div className="text-xl font-black font-mono text-slate-900 dark:text-white">42.4</div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Wickets</div>
              <div className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-300">22</div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Best Figures</div>
              <div className="text-xl font-black font-mono text-amber-600 dark:text-amber-300">4/16</div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Economy</div>
              <div className="text-xl font-black font-mono text-slate-900 dark:text-white">6.85</div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Avg</div>
              <div className="text-xl font-black font-mono text-slate-900 dark:text-white">13.2</div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-950/60 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Maidens</div>
              <div className="text-xl font-black font-mono text-slate-900 dark:text-white">3</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
