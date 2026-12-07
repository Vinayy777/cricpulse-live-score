'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { ScorecardResponseDto } from '../../../types/cricket';
import { cricketApi } from '../../../lib/api';
import { signalRManager } from '../../../lib/signalr';
import { LiveScoreWidget } from '../../../components/LiveScoreWidget';
import { ScoreCard } from '../../../components/ScoreCard';
import { useAuth } from '../../../context/AuthContext';
import {
  Play,
  Filter,
  ArrowLeft,
  Calendar,
  MapPin,
  Clock,
  ShieldAlert
} from 'lucide-react';

interface MatchPageProps {
  params: Promise<{ matchId: string }>;
}

export default function MatchDetailPage({ params }: MatchPageProps) {
  const resolvedParams = use(params);
  const matchId = Number(resolvedParams.matchId || 1);
  const { isScorer, isAdmin } = useAuth();

  const [scorecard, setScorecard] = useState<ScorecardResponseDto | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'scorecard' | 'commentary' | 'squads'>('scorecard');
  const [commentaryFilter, setCommentaryFilter] = useState<'all' | 'boundaries' | 'wickets'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      setLoading(true);
      const data = await cricketApi.getScorecard(matchId);
      if (isMounted && data) {
        setScorecard(data);
      }
      setLoading(false);
    }

    loadData();

    signalRManager.start(matchId.toString(), (updated) => {
      if (isMounted) {
        setScorecard(updated);
      }
    });

    return () => {
      isMounted = false;
      signalRManager.stop();
    };
  }, [matchId]);

  if (loading || !scorecard) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-slate-500">
        <div className="w-10 h-10 border-4 border-slate-300 border-t-cyan-500 rounded-full animate-spin"></div>
        <p className="text-sm font-semibold">Loading Match Center...</p>
      </div>
    );
  }

  const { match, currentInnings, recentDeliveries } = scorecard;

  // Filter commentary
  const filteredDeliveries = (recentDeliveries || []).filter(del => {
    if (commentaryFilter === 'boundaries') return del.runsScored === 4 || del.runsScored === 6;
    if (commentaryFilter === 'wickets') return del.isWicket;
    return true;
  });

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-24 text-slate-900 dark:text-slate-100 py-2 sm:py-4 transition-colors">
      {/* Top Breadcrumb & Scorer Action */}
      <div className="flex items-center justify-between px-1">
        <Link
          href="/"
          className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Matches</span>
        </Link>

        {(isAdmin || isScorer) && (
          <Link
            href={`/scorer/${matchId}`}
            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Scorer Console</span>
          </Link>
        )}
      </div>

      {/* Main Google Sports Top Scorecard Header Widget */}
      <LiveScoreWidget scorecard={scorecard} />

      {/* GOOGLE SPORTS SEGMENTED PILL NAVIGATION (Horizontal Scrolling) */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        {[
          { key: 'scorecard', label: 'Scorecard' },
          { key: 'overview', label: 'Overview' },
          { key: 'commentary', label: `Commentary (${recentDeliveries?.length || 0})` },
          { key: 'squads', label: 'Squads & Info' },
        ].map(tab => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`px-5 py-2 rounded-full text-xs sm:text-sm whitespace-nowrap transition-all select-none font-medium ${
                isActive
                  ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white font-bold border border-slate-300 dark:border-slate-700 shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: FULL SCORECARD (Google Sports White / Dark Card) */}
      {activeTab === 'scorecard' && (
        <div className="space-y-6">
          <ScoreCard scorecard={scorecard} />
        </div>
      )}

      {/* TAB 2: OVERVIEW (Key Highlights & Quick Stats) */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          <ScoreCard scorecard={scorecard} />
        </div>
      )}

      {/* TAB 3: BALL-BY-BALL COMMENTARY */}
      {activeTab === 'commentary' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6 space-y-4 shadow-sm text-slate-900 dark:text-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-white">
              Ball-by-Ball Timeline
            </h3>

            {/* Filter Chips */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs text-slate-500 mr-1 flex items-center gap-1">
                <Filter className="w-3 h-3" /> Filter:
              </span>
              {[
                { key: 'all', label: 'All' },
                { key: 'boundaries', label: 'Boundaries (4s/6s)' },
                { key: 'wickets', label: 'Wickets' }
              ].map(f => (
                <button
                  key={f.key}
                  onClick={() => setCommentaryFilter(f.key as any)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                    commentaryFilter === f.key
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredDeliveries && filteredDeliveries.length > 0 ? (
              filteredDeliveries.map((del) => (
                <div
                  key={del.deliveryId}
                  className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 text-sm"
                >
                  <div className="font-mono text-xs font-bold text-slate-800 dark:text-cyan-300 bg-white dark:bg-slate-900 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 shrink-0 shadow-sm">
                    {del.overNumber}.{del.ballNumber}
                  </div>
                  <div className="flex-1 space-y-0.5">
                    <p className="text-slate-800 dark:text-slate-200 text-sm leading-snug">
                      {del.commentary || 'Delivery completed'}
                    </p>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {del.batsmanName} facing {del.bowlerName}
                    </div>
                  </div>
                  <div className="shrink-0 font-mono font-bold">
                    {del.isWicket ? (
                      <span className="text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/80 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-800 text-xs font-bold">
                        WICKET
                      </span>
                    ) : del.runsScored === 4 ? (
                      <span className="text-cyan-700 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/80 px-2.5 py-1 rounded-lg border border-cyan-200 dark:border-cyan-800 text-xs font-bold">
                        FOUR
                      </span>
                    ) : del.runsScored === 6 ? (
                      <span className="text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/80 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800 text-xs font-bold">
                        SIX
                      </span>
                    ) : (
                      <span className="text-slate-700 dark:text-slate-300 text-xs px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        {del.runsScored}r
                      </span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center text-slate-500 py-10 text-sm">
                No deliveries match the selected filter.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: SQUADS & MATCH INFO */}
      {activeTab === 'squads' && (
        <div className="space-y-5 text-slate-900 dark:text-slate-100">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Team 1 Squad */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-3 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>{match.team1?.logoUrl || '🏏'}</span> {match.team1?.name}
                </h3>
                <span className="text-xs text-slate-500">Host Team</span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                {match.team1?.players && match.team1.players.length > 0 ? (
                  match.team1.players.map((p, idx) => (
                    <div key={p.playerId} className="py-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 font-mono w-4">{idx + 1}</span>
                        <span className="font-semibold text-slate-800 dark:text-white">{p.name}</span>
                        {p.playerId === match.team1CaptainId && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-white font-bold text-[10px] border border-slate-300 dark:border-slate-700">
                            C
                          </span>
                        )}
                        {p.playerId === match.team1WicketKeeperId && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-bold text-[10px] border border-amber-200 dark:border-amber-800">
                            WK
                          </span>
                        )}
                      </div>
                      <span className="text-slate-500 dark:text-slate-400">{p.playerRole}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-500 py-4 text-center">No squad data available</p>
                )}
              </div>
            </div>

            {/* Team 2 Squad */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-3 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>{match.team2?.logoUrl || '⚡'}</span> {match.team2?.name}
                </h3>
                <span className="text-xs text-slate-500">Opponent Team</span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                {match.team2?.players && match.team2.players.length > 0 ? (
                  match.team2.players.map((p, idx) => (
                    <div key={p.playerId} className="py-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 font-mono w-4">{idx + 1}</span>
                        <span className="font-semibold text-slate-800 dark:text-white">{p.name}</span>
                        {p.playerId === match.team2CaptainId && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-white font-bold text-[10px] border border-slate-300 dark:border-slate-700">
                            C
                          </span>
                        )}
                        {p.playerId === match.team2WicketKeeperId && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-bold text-[10px] border border-amber-200 dark:border-amber-800">
                            WK
                          </span>
                        )}
                      </div>
                      <span className="text-slate-500 dark:text-slate-400">{p.playerRole}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-slate-500 py-4 text-center">No squad data available</p>
                )}
              </div>
            </div>
          </div>

          {/* Ground & Format Info */}
          <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-3 shadow-sm">
            <h4 className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Ground & Match Specifications</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-500 block">Ground Arena</span>
                <span className="font-semibold text-slate-900 dark:text-white">{match.venueName || 'Turf'}</span>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-500 block">Location</span>
                <span className="font-semibold text-slate-900 dark:text-white">{match.city || 'Mumbai'}</span>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-500 block">Match Format</span>
                <span className="font-semibold text-slate-900 dark:text-cyan-400">{match.oversLimit} Overs Limit</span>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-500 block">Special Rule</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  {match.allowLastManStanding ? 'Last Man Standing (LMS)' : 'Standard All-Out'}
                </span>
              </div>
            </div>
          </div>

          {/* Match Officials / Umpires */}
          {match.umpires && match.umpires.length > 0 && (
            <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs space-y-3 shadow-sm">
              <h4 className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <span>👨‍⚖️ Match Officials & Umpires</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                {match.umpires.map((u, idx) => (
                  <div key={idx} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-500 block uppercase font-bold tracking-wider">
                        {u.umpireRole === 'First' ? '1st On-Field Umpire' : u.umpireRole === 'Second' ? '2nd On-Field Umpire' : '3rd / TV Umpire'}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white text-xs">{u.umpireName || 'Official'}</span>
                    </div>
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
