'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { cricketApi } from '../../../lib/api';
import { CricketMatch } from '../../../types/cricket';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import {
  Activity,
  Plus,
  Play,
  Eye,
  Calendar,
  MapPin,
  Clock,
  Loader2,
  AlertTriangle,
  X,
  CheckCircle2,
  Ban
} from 'lucide-react';

export default function AdminMatchesPage() {
  const { isAdmin } = useAuth();
  const { toast } = useToast();
  const [matches, setMatches] = useState<CricketMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // Expire Modal
  const [expiringMatch, setExpiringMatch] = useState<CricketMatch | null>(null);
  const [expireReason, setExpireReason] = useState('Turf Slot Expired / Time Limit Exceeded');
  const [customReason, setCustomReason] = useState('');
  const [isExpiring, setIsExpiring] = useState(false);

  // Schedule Modal
  const [schedulingMatch, setSchedulingMatch] = useState<CricketMatch | null>(null);
  const [newEndTime, setNewEndTime] = useState('');
  const [isUpdatingSchedule, setIsUpdatingSchedule] = useState(false);

  const loadMatches = async () => {
    try {
      setLoading(true);
      const data = await cricketApi.getMatches();
      setMatches(data || []);
    } catch (err: any) {
      toast.error('Load Error', 'Failed to load matches list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMatches();
  }, []);

  const handleExpireSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expiringMatch) return;

    const reasonToSave = (expireReason === 'Other' ? customReason : expireReason).trim();
    if (!reasonToSave) {
      toast.warning('Reason Required', 'Please provide an expiration reason.');
      return;
    }

    setIsExpiring(true);
    try {
      await cricketApi.expireMatch(expiringMatch.matchId, reasonToSave);
      toast.success('Match Expired', `Match #${expiringMatch.matchId} marked as Expired.`);
      setExpiringMatch(null);
      setCustomReason('');
      await loadMatches();
    } catch (err: any) {
      toast.error('Failed to Expire', err.message);
    } finally {
      setIsExpiring(false);
    }
  };

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulingMatch || !newEndTime) return;

    setIsUpdatingSchedule(true);
    try {
      await cricketApi.updateMatchSchedule(schedulingMatch.matchId, new Date(newEndTime).toISOString());
      toast.success('Schedule Updated', 'Scheduled end time saved to database.');
      setSchedulingMatch(null);
      await loadMatches();
    } catch (err: any) {
      toast.error('Update Failed', err.message);
    } finally {
      setIsUpdatingSchedule(false);
    }
  };

  const filteredMatches = matches.filter(m => {
    if (filterStatus === 'all') return true;
    return m.status.toLowerCase() === filterStatus.toLowerCase();
  });

  return (
    <div className="min-h-screen text-slate-900 dark:text-slate-100 py-6 space-y-6 pb-24 transition-colors">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
            <Link href="/admin" className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">Admin</Link>
            <span>/</span>
            <span className="text-cyan-600 dark:text-cyan-400 font-medium">Matches</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
            <span>⚡ Matches Command Control</span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
            Monitor live matches, manage scheduled turf games, set time limits, or expire matches
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/admin/umpires"
            className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl border border-slate-200 dark:border-slate-700 transition"
          >
            Manage Umpires 👤
          </Link>
          <Link
            href="/matches/new"
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-100 dark:text-slate-950 font-bold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" /> Schedule New Match
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { key: 'all', label: 'All Matches' },
          { key: 'live', label: '🔴 Live Now' },
          { key: 'scheduled', label: '📅 Scheduled' },
          { key: 'completed', label: '🏆 Completed' },
          { key: 'expired', label: '⏱️ Expired' }
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setFilterStatus(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
              filterStatus === tab.key
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 border-slate-900 dark:border-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Matches List */}
      {loading ? (
        <div className="py-20 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-cyan-500 animate-spin" />
          <p className="text-xs">Loading matches from database...</p>
        </div>
      ) : filteredMatches.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8">
          <Activity className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">No matches found</h3>
          <p className="text-slate-500 text-xs mt-1 mb-4">
            No matches match the selected filter. Create a new turf or box cricket match.
          </p>
          <Link
            href="/matches/new"
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-100 dark:text-slate-950 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Start Match Now
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredMatches.map(m => {
            const isCompleted = m.status === 'Completed';
            const isExpired = m.status === 'Expired';
            const isLive = m.status === 'Live';

            return (
              <div
                key={m.matchId}
                className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between transition hover:border-slate-300 dark:hover:border-slate-700"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      isLive
                        ? 'bg-rose-50 text-rose-600 border border-rose-200 dark:bg-rose-950 dark:text-rose-400 dark:border-rose-800 animate-pulse'
                        : isCompleted
                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-800'
                        : isExpired
                        ? 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950 dark:text-amber-400 dark:border-amber-800'
                        : 'bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                    }`}>
                      {m.status}
                    </span>
                    <span className="text-xs text-slate-500 font-mono">
                      Match #{m.matchId} • {m.oversLimit} Overs
                    </span>
                  </div>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center justify-between text-base font-bold text-slate-900 dark:text-white">
                      <span className="flex items-center gap-2">
                        <span>{m.team1?.logoUrl || '🏏'}</span> {m.team1?.name}
                      </span>
                      <span className="text-xs text-slate-400 font-normal">Host</span>
                    </div>
                    <div className="flex items-center justify-between text-base font-bold text-slate-900 dark:text-white">
                      <span className="flex items-center gap-2">
                        <span>{m.team2?.logoUrl || '🏏'}</span> {m.team2?.name}
                      </span>
                      <span className="text-xs text-slate-400 font-normal">Opponent</span>
                    </div>
                  </div>

                  {/* Expiration Reason Banner */}
                  {isExpired && m.expiredReason && (
                    <div className="mb-3 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                      <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">Match Expired: </span>
                        <span>{m.expiredReason}</span>
                      </div>
                    </div>
                  )}

                  {/* Result Summary */}
                  {isCompleted && m.resultSummary && (
                    <div className="mb-3 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                      🏆 {m.resultSummary}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 py-2 border-t border-slate-100 dark:border-slate-800">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {m.venueName || 'Turf Arena'}, {m.city || 'Ground'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {m.matchDate ? new Date(m.matchDate).toLocaleDateString() : 'Today'}
                    </span>
                    {m.scheduledEndTime && (
                      <span className="flex items-center gap-1 font-mono text-[11px] text-cyan-600 dark:text-cyan-400">
                        <Clock className="w-3 h-3" />
                        Ends: {new Date(m.scheduledEndTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 mt-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    {/* Schedule / Extend Button */}
                    {!isCompleted && (
                      <button
                        onClick={() => {
                          setSchedulingMatch(m);
                          setNewEndTime(m.scheduledEndTime ? new Date(m.scheduledEndTime).toISOString().slice(0, 16) : '');
                        }}
                        className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        title="Adjust scheduled end time"
                      >
                        ⏱️ Schedule Time
                      </button>
                    )}

                    {/* Expire Match Button */}
                    {!isCompleted && !isExpired && (
                      <button
                        onClick={() => setExpiringMatch(m)}
                        className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition flex items-center gap-1"
                      >
                        <Ban className="w-3.5 h-3.5" /> Expire Match
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/matches/${m.matchId}`}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <Eye className="w-3.5 h-3.5" /> Center
                    </Link>

                    {!isCompleted && !isExpired ? (
                      <Link
                        href={`/scorer/${m.matchId}`}
                        className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-100 dark:text-slate-950 text-xs font-bold flex items-center gap-1.5 transition shadow-sm"
                      >
                        <Play className="w-3.5 h-3.5" /> Scorer Console
                      </Link>
                    ) : (
                      <Link
                        href={`/matches/${m.matchId}`}
                        className="px-3.5 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold"
                      >
                        {isCompleted ? 'Completed 🏆' : 'Expired ⏱️'}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* EXPIRE MATCH MODAL */}
      {expiringMatch && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-rose-600 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-500" />
                <span>Expire Match #{expiringMatch.matchId}</span>
              </h3>
              <button
                onClick={() => setExpiringMatch(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Expiring this match will end scoring and mark it as expired. Please choose a reason why this match is being expired:
            </p>

            <form onSubmit={handleExpireSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Reason for Expiration
                </label>
                <select
                  value={expireReason}
                  onChange={(e) => setExpireReason(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white"
                >
                  <option value="Turf Slot Expired / Time Limit Exceeded">Turf Slot Expired / Time Limit Exceeded</option>
                  <option value="Bad Weather / Rain / Pitch Unfit">Bad Weather / Rain / Pitch Unfit</option>
                  <option value="Opponent Forfeit / Walkover">Opponent Forfeit / Walkover</option>
                  <option value="Mutual Agreement between Teams">Mutual Agreement between Teams</option>
                  <option value="Abandoned due to Light / Technical issue">Abandoned due to Light / Technical issue</option>
                  <option value="Other">Other Custom Reason</option>
                </select>
              </div>

              {expireReason === 'Other' && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Custom Reason
                  </label>
                  <input
                    type="text"
                    placeholder="Describe reason..."
                    value={customReason}
                    onChange={(e) => setCustomReason(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white"
                    required
                  />
                </div>
              )}

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setExpiringMatch(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isExpiring}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  {isExpiring ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm Expiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SCHEDULE MODAL */}
      {schedulingMatch && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-cyan-500" />
                <span>Scheduled End Time</span>
              </h3>
              <button
                onClick={() => setSchedulingMatch(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Adjust or extend the allotted turf slot time for Match #{schedulingMatch.matchId}.
            </p>

            <form onSubmit={handleScheduleSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Scheduled End Time
                </label>
                <input
                  type="datetime-local"
                  value={newEndTime}
                  onChange={(e) => setNewEndTime(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setSchedulingMatch(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingSchedule}
                  className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-100 dark:text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  {isUpdatingSchedule ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save End Time'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
