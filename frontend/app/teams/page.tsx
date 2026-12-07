'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Team } from '../../types/cricket';
import { cricketApi } from '../../lib/api';

export default function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<number>(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const list = await cricketApi.getTeams();
      setTeams(list);
      if (list.length > 0) setSelectedTeamId(list[0].teamId);
      setLoading(false);
    }
    load();
  }, []);

  const selectedTeam = teams.find(t => t.teamId === selectedTeamId) || teams[0];

  return (
    <div className="max-w-5xl mx-auto space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
          Teams & Player Rosters
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Squad members, captaincy, batting styles, and bowling specialties.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Teams List */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Registered Teams
          </h3>
          <div className="space-y-2">
            {teams.map((t) => (
              <button
                key={t.teamId}
                onClick={() => setSelectedTeamId(t.teamId)}
                className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between shadow-sm ${
                  selectedTeamId === t.teamId
                    ? 'bg-slate-900 text-white dark:bg-gradient-to-r dark:from-cyan-950/60 dark:to-slate-900 border-slate-900 dark:border-cyan-500/80 shadow-md'
                    : 'bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{t.logoUrl || '🏏'}</span>
                  <div>
                    <div className="font-bold text-sm">{t.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">{t.shortName} • {t.players.length} Players</div>
                  </div>
                </div>
                <span className="text-slate-400 text-xs">→</span>
              </button>
            ))}
          </div>
        </div>

        {/* Selected Team Squad Details */}
        <div className="md:col-span-2 bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-5 shadow-sm">
          {selectedTeam ? (
            <>
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <span className="text-4xl">{selectedTeam.logoUrl || '🏏'}</span>
                  <div>
                    <h2 className="text-2xl font-black text-slate-900 dark:text-white">{selectedTeam.name}</h2>
                    <span className="text-xs text-cyan-600 dark:text-cyan-400 font-mono uppercase tracking-wider font-bold">
                      Squad Roster ({selectedTeam.players.length} Players)
                    </span>
                  </div>
                </div>

                <Link
                  href="/matches/new"
                  className="px-3.5 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-md"
                >
                  Schedule Match
                </Link>
              </div>

              {/* Player Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selectedTeam.players.map((p) => (
                  <div
                    key={p.playerId}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 space-y-2 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>{p.name}</span>
                          {p.isCaptain && (
                            <span className="text-[10px] uppercase font-black bg-amber-500 text-slate-950 px-1.5 py-0.2 rounded">
                              (C)
                            </span>
                          )}
                          {p.isWicketKeeper && (
                            <span className="text-[10px] uppercase font-black bg-cyan-500 text-slate-950 px-1.5 py-0.2 rounded">
                              (WK)
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{p.playerRole}</span>
                      </div>
                      {p.jerseyNo && (
                        <span className="font-mono font-bold text-xs text-slate-500 bg-slate-200 dark:bg-slate-900 px-2 py-0.5 rounded border border-slate-300 dark:border-slate-800">
                          #{p.jerseyNo}
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5 pt-1 border-t border-slate-200 dark:border-slate-900">
                      <div>🏏 {p.battingStyle}</div>
                      <div>⚾ {p.bowlingStyle}</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-center text-slate-500 py-8">Select a team to view players</p>
          )}
        </div>
      </div>
    </div>
  );
}
