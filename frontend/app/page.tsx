'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ScorecardResponseDto, CricketMatch } from '../types/cricket';
import { cricketApi } from '../lib/api';
import { signalRManager } from '../lib/signalr';
import { LiveScoreWidget } from '../components/LiveScoreWidget';

type DateFilterType = 'all' | 'live' | 'today' | 'upcoming' | 'past';

export default function HomePage() {
  const [liveScorecards, setLiveScorecards] = useState<ScorecardResponseDto[]>([]);
  const [matches, setMatches] = useState<CricketMatch[]>([]);
  const [dateFilter, setDateFilter] = useState<DateFilterType>('all');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const fetchMatches = async () => {
    setLoading(true);
    const statusParam = dateFilter === 'live' ? 'Live' : undefined;
    const filterParam = dateFilter !== 'all' && dateFilter !== 'live' ? dateFilter : undefined;
    const list = await cricketApi.getMatches(statusParam, filterParam, fromDate || undefined, toDate || undefined);
    setMatches(list);

    // Fetch scorecards for live matches
    const liveMatches = list.filter(m => m.status === 'Live' || m.status === 'InningsBreak');
    const scList: ScorecardResponseDto[] = [];
    for (const m of liveMatches) {
      const sc = await cricketApi.getScorecard(m.matchId);
      if (sc) scList.push(sc);
    }
    setLiveScorecards(scList);
    setLoading(false);
  };

  useEffect(() => {
    fetchMatches();

    // Subscribe to SignalR
    signalRManager.start('1', (updated) => {
      setLiveScorecards(prev => {
        const index = prev.findIndex(s => s.match.matchId === updated.match.matchId);
        if (index >= 0) {
          const next = [...prev];
          next[index] = updated;
          return next;
        }
        return [updated, ...prev];
      });
    });
  }, [dateFilter, fromDate, toDate]);

  const formatMatchTime = (isoString?: string) => {
    if (!isoString) return 'Time TBA';
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    } catch {
      return isoString;
    }
  };

  const formatMatchDate = (isoString?: string) => {
    if (!isoString) return 'Date TBA';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-slate-900 via-cyan-950/40 to-slate-900 border border-slate-800/80 p-6 sm:p-10 shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-bold tracking-wide uppercase">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
            Real-Time Scoring Platform
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">
            Follow & Score Local Cricket <br />
            <span className="bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 bg-clip-text text-transparent">
              Like International Matches
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300">
            Ball-by-ball live scoring, instant 1-tap undo, dynamic Cricbuzz-style scorecards, scheduled start/end dates & times, and local tournament stats.
          </p>

          <div className="flex items-center gap-3 pt-2 flex-wrap">
            <Link
              href="/scorer/1"
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-sm shadow-lg shadow-emerald-500/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
            >
              <span>📱</span>
              <span>Open Scorer Console</span>
            </Link>
            <Link
              href="/matches/new"
              className="px-5 py-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-white font-bold text-sm hover:scale-105 active:scale-95 transition-all"
            >
              + Create New Match
            </Link>
          </div>
        </div>
      </div>

      {/* DATE FILTERS & TIMELINE TABS BAR */}
      <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 space-y-4 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-3">
          {/* Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {[
              { id: 'all', label: 'All Matches', icon: '🏏' },
              { id: 'live', label: '🔴 Live Now', icon: '⚡' },
              { id: 'today', label: '📅 Today', icon: '☀️' },
              { id: 'upcoming', label: '⏳ Upcoming', icon: '📆' },
              { id: 'past', label: '🏆 Past Results', icon: '🏁' },
            ].map(f => (
              <button
                key={f.id}
                onClick={() => {
                  setDateFilter(f.id as DateFilterType);
                  setFromDate('');
                  setToDate('');
                }}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
                  dateFilter === f.id
                    ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                    : 'bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Date Range Inputs */}
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Filter by Date:</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setDateFilter('all');
              }}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white font-mono focus:outline-none focus:border-cyan-500"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setDateFilter('all');
              }}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-slate-900 dark:text-white font-mono focus:outline-none focus:border-cyan-500"
            />
            {(fromDate || toDate) && (
              <button
                onClick={() => {
                  setFromDate('');
                  setToDate('');
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-xs font-semibold"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* MATCHES LIST / FEED */}
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <span>Matches Feed</span>
            <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-900 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-800">
              {matches.length} Matches Found
            </span>
          </h2>
        </div>

        {loading ? (
          <div className="p-8 text-center bg-white dark:bg-slate-900/40 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">Filtering matches...</p>
          </div>
        ) : matches.length > 0 ? (
          <div className="space-y-6">
            {/* Live Widgets for In-Progress Matches */}
            {liveScorecards.map((sc) => (
              <LiveScoreWidget key={sc.match.matchId} scorecard={sc} />
            ))}

            {/* Match Cards List (Upcoming, Completed, Scheduled) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {matches
                .filter(m => !liveScorecards.some(sc => sc.match.matchId === m.matchId))
                .map((m) => (
                  <div
                    key={m.matchId}
                    className="p-5 rounded-3xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800/90 shadow-sm hover:shadow-md space-y-4 hover:border-cyan-500/50 transition-all text-slate-900 dark:text-slate-100"
                  >
                    {/* Card Header with Timestamps */}
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 text-xs">
                      <div className="flex items-center gap-2">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                          m.status === 'Completed' ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30' :
                          m.status === 'Scheduled' ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-500/30' :
                          'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}>
                          {m.status}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 font-mono">
                          {m.matchType} • {m.oversLimit} Overs
                        </span>
                      </div>

                      <span className="font-mono text-cyan-600 dark:text-cyan-400 font-bold">
                        #{m.matchId}
                      </span>
                    </div>

                    {/* Teams */}
                    <div className="space-y-2">
                      <div className="text-lg font-bold text-slate-900 dark:text-white flex items-center justify-between">
                        <span>{m.team1?.name}</span>
                        <span className="text-xs text-slate-500 font-mono font-normal">Host</span>
                      </div>
                      <div className="text-lg font-bold text-slate-900 dark:text-white flex items-center justify-between">
                        <span>{m.team2?.name}</span>
                        <span className="text-xs text-slate-500 font-mono font-normal">Opponent</span>
                      </div>
                    </div>

                    {/* Result or Scheduled Date/Time */}
                    {m.resultSummary ? (
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 px-3 py-1.5 rounded-xl">
                        🏆 {m.resultSummary}
                      </p>
                    ) : (
                      <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 text-xs space-y-1">
                        <div className="text-slate-800 dark:text-slate-300 font-semibold flex items-center gap-1.5">
                          <span>📅</span>
                          <span>{formatMatchDate(m.matchDate)} at {formatMatchTime(m.matchDate)}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                          <span>📍</span>
                          <span>{m.venueName || 'Turf Arena'}, {m.city}</span>
                        </div>
                      </div>
                    )}

                    {/* Timestamps Footer (Created / Started / Ended) */}
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 font-mono">
                      <span>
                        {m.startedAt ? `Started: ${formatMatchTime(m.startedAt)}` : `Created: ${formatMatchDate(m.createdAt || m.matchDate)}`}
                      </span>
                      <Link
                        href={`/matches/${m.matchId}`}
                        className="text-cyan-600 dark:text-cyan-400 hover:text-cyan-500 dark:hover:text-cyan-300 font-bold"
                      >
                        Match Center →
                      </Link>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        ) : (
          <div className="p-12 text-center bg-white dark:bg-slate-900/40 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
            <div className="text-3xl">📅</div>
            <p className="text-slate-500 dark:text-slate-400 text-sm">No matches found for the selected date filter.</p>
            <button
              onClick={() => {
                setDateFilter('all');
                setFromDate('');
                setToDate('');
              }}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
