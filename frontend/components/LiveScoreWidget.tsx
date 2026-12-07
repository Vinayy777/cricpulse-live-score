'use client';

import React from 'react';
import Link from 'next/link';
import { ScorecardResponseDto } from '../types/cricket';
import { BallBadge } from './BallBadge';

interface LiveScoreWidgetProps {
  scorecard: ScorecardResponseDto;
  compact?: boolean;
}

export const LiveScoreWidget: React.FC<LiveScoreWidgetProps> = ({ scorecard, compact = false }) => {
  const {
    match,
    currentInnings,
    allInnings,
    currentStriker,
    currentNonStriker,
    currentBowler,
    recentDeliveries,
    currentRunRate,
    requiredRunRate,
    statusSummary,
  } = scorecard;

  const isLive = match.status === 'Live';
  const isBreak = match.status === 'InningsBreak';
  const isCompleted = match.status === 'Completed';

  // Extract innings for both teams
  const innings1 = (allInnings || []).find(i => i.inningsNumber === 1) || (currentInnings.inningsNumber === 1 ? currentInnings : null);
  const innings2 = (allInnings || []).find(i => i.inningsNumber === 2) || (currentInnings.inningsNumber === 2 ? currentInnings : null);

  // Determine team scores
  const getTeamScore = (teamId: number) => {
    const inn = (allInnings || []).find(i => i.battingTeamId === teamId);
    if (!inn) return null;
    return {
      runs: inn.totalRuns,
      wickets: inn.totalWickets,
      overs: inn.totalOvers.toFixed(1),
      isCompleted: inn.isCompleted
    };
  };

  const team1Score = getTeamScore(match.team1Id);
  const team2Score = getTeamScore(match.team2Id);

  return (
    <div className="w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden text-slate-900 dark:text-slate-100 transition-colors">
      {/* 1. GOOGLE SPORTS TOP MATCH SUMMARY BANNER */}
      <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/30">
        {/* Match Header Info */}
        <div className="text-center space-y-1 mb-3">
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {isLive && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-600 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-800">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span> LIVE
              </span>
            )}
            {isBreak && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800">
                INNINGS BREAK
              </span>
            )}
            {isCompleted && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800">
                COMPLETED
              </span>
            )}
            <span className="text-xs font-semibold text-slate-900 dark:text-white">
              {statusSummary || (isCompleted ? 'Match Finished' : 'Live In Play')}
            </span>
          </div>

          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
            {match.matchType} • {match.venueName || 'Turf Ground'}, {match.city} • {match.oversLimit} Overs
          </p>
        </div>

        {/* Dual Team Scoreboard Row */}
        <div className="flex items-center justify-between gap-4 pt-2">
          {/* Team 1 (Left) */}
          <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
            <div
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-lg sm:text-xl font-bold shrink-0 border border-slate-200 dark:border-slate-700 shadow-sm"
              style={{ backgroundColor: `${match.team1?.primaryColor || '#3b82f6'}15` }}
            >
              <span>{match.team1?.logoUrl || '🏏'}</span>
            </div>
            <div className="min-w-0">
              <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 truncate block">
                {match.team1?.name}
              </span>
              <div className="font-mono text-base sm:text-xl font-black text-slate-900 dark:text-white">
                {team1Score ? (
                  <span>
                    {team1Score.runs}/{team1Score.wickets}{' '}
                    <span className="text-xs sm:text-sm font-normal text-slate-500 dark:text-slate-400">
                      ({team1Score.overs})
                    </span>
                  </span>
                ) : (
                  <span className="text-xs sm:text-sm text-slate-400 font-normal">Yet to bat</span>
                )}
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-300 dark:text-slate-700 font-bold px-1 select-none">
            VS
          </div>

          {/* Team 2 (Right) */}
          <div className="flex items-center justify-end gap-2.5 sm:gap-3 flex-1 min-w-0 text-right">
            <div className="min-w-0">
              <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 truncate block">
                {match.team2?.name}
              </span>
              <div className="font-mono text-base sm:text-xl font-black text-slate-900 dark:text-white">
                {team2Score ? (
                  <span>
                    {team2Score.runs}/{team2Score.wickets}{' '}
                    <span className="text-xs sm:text-sm font-normal text-slate-500 dark:text-slate-400">
                      ({team2Score.overs})
                    </span>
                  </span>
                ) : (
                  <span className="text-xs sm:text-sm text-slate-400 font-normal">Yet to bat</span>
                )}
              </div>
            </div>
            <div
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-lg sm:text-xl font-bold shrink-0 border border-slate-200 dark:border-slate-700 shadow-sm"
              style={{ backgroundColor: `${match.team2?.primaryColor || '#ef4444'}15` }}
            >
              <span>{match.team2?.logoUrl || '⚡'}</span>
            </div>
          </div>
        </div>

        {/* Live Run Rate Bar */}
        {isLive && (
          <div className="mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-xs font-mono text-slate-600 dark:text-slate-400">
            <span>
              CRR: <strong className="text-slate-900 dark:text-cyan-400 font-bold">{currentRunRate.toFixed(2)}</strong>
            </span>
            {requiredRunRate != null && requiredRunRate > 0 && (
              <span>
                RRR: <strong className="text-amber-600 dark:text-amber-400 font-bold">{requiredRunRate.toFixed(2)}</strong>
              </span>
            )}
            {currentInnings.targetRuns && (
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                Target: {currentInnings.targetRuns}
              </span>
            )}
          </div>
        )}
      </div>

      {/* 2. ON-CREASE BATSMEN & CURRENT BOWLER MINI STRIP */}
      {isLive && (
        <div className="p-4 sm:p-5 bg-white dark:bg-slate-900 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Batter in crease */}
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 p-3.5 border border-slate-200/80 dark:border-slate-800 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Batting
              </span>

              {/* Striker */}
              <div className="flex justify-between items-center text-xs sm:text-sm">
                <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1">
                  {currentStriker?.playerName || 'Striker'}
                  <span className="text-amber-500 font-black">*</span>
                </span>
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  <strong className="text-slate-900 dark:text-white">{currentStriker?.runsScored ?? 0}</strong> ({currentStriker?.ballsFaced ?? 0}) • {currentStriker?.fours ?? 0}x4 • {currentStriker?.sixes ?? 0}x6
                </span>
              </div>

              {/* Non-Striker or LMS Solo */}
              {match.allowLastManStanding && !currentNonStriker ? (
                <div className="flex justify-between items-center px-2 py-1 rounded-lg text-amber-700 bg-amber-50 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800 text-[11px]">
                  <span>🏏 Solo Batsman (LMS Rule)</span>
                  <span className="font-mono text-[10px]">Batting Alone</span>
                </div>
              ) : (
                <div className="flex justify-between items-center text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  <span>{currentNonStriker?.playerName || 'Non-Striker'}</span>
                  <span className="font-mono">
                    <strong className="text-slate-800 dark:text-slate-200">{currentNonStriker?.runsScored ?? 0}</strong> ({currentNonStriker?.ballsFaced ?? 0}) • {currentNonStriker?.fours ?? 0}x4 • {currentNonStriker?.sixes ?? 0}x6
                  </span>
                </div>
              )}
            </div>

            {/* Bowler */}
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/60 p-3.5 border border-slate-200/80 dark:border-slate-800 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Bowling
              </span>

              <div className="flex justify-between items-center text-xs sm:text-sm">
                <span className="font-semibold text-slate-900 dark:text-white">
                  {currentBowler?.playerName || 'Bowler'}
                </span>
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  {(currentBowler?.oversBowled ?? 0).toFixed(1)} ov • {currentBowler?.maidens ?? 0}m • {currentBowler?.runsConceded ?? 0}r • <strong className="text-emerald-600 dark:text-emerald-400">{currentBowler?.wickets ?? 0}w</strong>
                </span>
              </div>

              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                Econ: {((currentBowler?.economy ?? 0)).toFixed(2)}
              </div>
            </div>
          </div>

          {/* Recent Deliveries */}
          {recentDeliveries && recentDeliveries.length > 0 && (
            <div className="pt-2 flex items-center justify-between gap-3 flex-wrap border-t border-slate-100 dark:border-slate-800/60">
              <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">Recent:</span>
                <div className="flex items-center gap-1.5">
                  {recentDeliveries.slice(0, 10).map((d, i) => (
                    <BallBadge key={d.deliveryId || i} delivery={d} isLatest={i === 0} />
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <Link
                  href={`/scorer/${match.matchId}`}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm transition"
                >
                  Scorer Console 📱
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
