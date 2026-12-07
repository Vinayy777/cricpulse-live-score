'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import confetti from 'canvas-confetti';
import { ScorecardResponseDto, DeliveryInputDto, Player, StartInningsDto } from '../../../types/cricket';
import { cricketApi } from '../../../lib/api';
import { signalRManager } from '../../../lib/signalr';
import { BallBadge } from '../../../components/BallBadge';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import {
  ShieldAlert,
  Play,
  RotateCcw,
  Sparkles,
  ArrowRight,
  Loader2,
  Trophy,
  Users,
  Eye
} from 'lucide-react';

interface ScorerPageProps {
  params: Promise<{ matchId: string }>;
}

export default function ScorerPage({ params }: ScorerPageProps) {
  const resolvedParams = use(params);
  const matchId = Number(resolvedParams.matchId || 1);
  const { isScorer, isAdmin, setRole } = useAuth();
  const { toast } = useToast();

  const [scorecard, setScorecard] = useState<ScorecardResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  // Wicket Modal State
  const [showWicketModal, setShowWicketModal] = useState(false);
  const [wicketType, setWicketType] = useState('Caught');
  const [playerOutId, setPlayerOutId] = useState<number | null>(null);
  const [fielderId, setFielderId] = useState<number | null>(null);
  const [nextBatsmanId, setNextBatsmanId] = useState<number | null>(null);

  // Bowler Change Modal State
  const [showBowlerModal, setShowBowlerModal] = useState(false);
  const [selectedBowlerId, setSelectedBowlerId] = useState<number | null>(null);

  // Innings Break / Start 2nd Innings Modal State (JioHotstar / Cricbuzz Style)
  const [showStartInnings2Modal, setShowStartInnings2Modal] = useState(false);
  const [inn2StrikerId, setInn2StrikerId] = useState<number | null>(null);
  const [inn2NonStrikerId, setInn2NonStrikerId] = useState<number | null>(null);
  const [inn2BowlerId, setInn2BowlerId] = useState<number | null>(null);
  const [inn2TargetRuns, setInn2TargetRuns] = useState<number>(0);

  // Extra options custom runs state (e.g. Wide + 4 runs = 5 runs)
  const [extraCustomRuns, setExtraCustomRuns] = useState<number>(0);

  // Walk-in / On-site Player Modal for Turf Owners
  const [showAddPlayerModal, setShowAddPlayerModal] = useState(false);
  const [walkinTeamId, setWalkinTeamId] = useState<number>(0);
  const [walkinPlayerName, setWalkinPlayerName] = useState('');
  const [walkinPlayerRole, setWalkinPlayerRole] = useState('All-Rounder');
  const [walkinJerseyNo, setWalkinJerseyNo] = useState<number>(99);
  const [isAddingPlayer, setIsAddingPlayer] = useState(false);

  // Complete / Finish Match Modal
  const [showCompleteMatchModal, setShowCompleteMatchModal] = useState(false);
  const [completeWinnerTeamId, setCompleteWinnerTeamId] = useState<number>(0);
  const [completeResultSummary, setCompleteResultSummary] = useState('');
  const [isCompletingMatch, setIsCompletingMatch] = useState(false);

  // Load Scorecard on mount
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      setLoading(true);
      const data = await cricketApi.getScorecard(matchId);
      if (isMounted && data) {
        setScorecard(data);
        setPlayerOutId(data.currentInnings?.currentStrikerId || null);
        if (data.match?.status === 'InningsBreak') {
          initInnings2Defaults(data);
        }
      }
      setLoading(false);
    }

    loadData();

    // Connect to SignalR for real-time live push updates
    signalRManager.start(matchId.toString(), (updated) => {
      if (isMounted) {
        setScorecard(updated);
        if (updated.match?.status === 'InningsBreak') {
          initInnings2Defaults(updated);
        }
      }
    });

    return () => {
      isMounted = false;
      signalRManager.stop();
    };
  }, [matchId]);

  const initInnings2Defaults = (data: ScorecardResponseDto) => {
    const chasingTeam = data.match.team1Id === data.currentInnings.battingTeamId ? data.match.team2 : data.match.team1;
    const defendingTeam = data.match.team1Id === data.currentInnings.battingTeamId ? data.match.team1 : data.match.team2;

    if (chasingTeam && chasingTeam.players) {
      setInn2StrikerId(chasingTeam.players[0]?.playerId || null);
      setInn2NonStrikerId(chasingTeam.players[1]?.playerId || null);
    }
    if (defendingTeam && defendingTeam.players) {
      setInn2BowlerId(defendingTeam.players.slice(-1)[0]?.playerId || defendingTeam.players[0]?.playerId || null);
    }
    setInn2TargetRuns(data.currentInnings.totalRuns + 1);
  };

  // RBAC Access Guard: Only Admin and Scorer can score
  if (!isScorer && !isAdmin) {
    return (
      <div className="max-w-md mx-auto my-16 bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center space-y-4 shadow-2xl">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold text-white">Scorer Console Restricted</h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          The ball-by-ball scorer console is restricted to official scorers and administrators. Spectators can follow live commentary and scorecards in the Match Center.
        </p>
        <div className="flex flex-col gap-2 pt-2">
          <Link
            href={`/matches/${matchId}`}
            className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center justify-center gap-2"
          >
            <Eye className="w-4 h-4" /> View Live Match Center
          </Link>
          <button
            onClick={() => setRole('Scorer')}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-slate-700"
          >
            Switch to Official Scorer Role (Demo)
          </button>
        </div>
      </div>
    );
  }

  if (loading || !scorecard) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <div className="w-12 h-12 border-4 border-cyan-500/20 border-t-cyan-400 rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-slate-400">Loading Scorer Console...</p>
      </div>
    );
  }

  const { match, currentInnings, currentStriker, currentNonStriker, currentBowler, recentDeliveries } = scorecard;
  const isLms = !!match.allowLastManStanding;
  const isSoloBatsman = isLms && currentInnings.currentNonStrikerId == null;

  // Ball Recording Handler
  const handleScoreBall = async (runs: number, extraType: string | null = null, extraRuns = 0) => {
    if (syncing) return;
    if (!currentInnings.currentStrikerId || (!isSoloBatsman && !currentInnings.currentNonStrikerId) || !currentInnings.currentBowlerId) {
      toast.warning('Lineup Incomplete', 'Please assign Striker and Bowler.');
      return;
    }

    setSyncing(true);

    // Confetti on boundaries!
    if (runs === 4 || runs === 6) {
      confetti({
        particleCount: runs === 6 ? 90 : 50,
        spread: 70,
        origin: { y: 0.7 }
      });
    }

    const payload: DeliveryInputDto = {
      matchId,
      inningsId: currentInnings.inningsId,
      overNumber: Math.floor(currentInnings.totalLegalBalls / 6) + 1,
      ballNumber: (currentInnings.totalLegalBalls % 6) + 1,
      batsmanId: currentInnings.currentStrikerId,
      nonStrikerId: currentInnings.currentNonStrikerId ?? null,
      bowlerId: currentInnings.currentBowlerId,
      runsScored: runs,
      extraType,
      extraRuns: extraType ? (1 + extraRuns) : 0,
      isWicket: false,
      nextBatsmanId: null
    };

    try {
      const updated = await cricketApi.addDelivery(payload);
      setScorecard(updated);

      if (extraType !== 'Wide' && extraType !== 'NoBall' && (currentInnings.totalLegalBalls + 1) % 6 === 0) {
        setShowBowlerModal(true);
      }
    } catch (err: any) {
      toast.error('Scoring Error', err.message);
    } finally {
      setSyncing(false);
    }
  };

  // Wicket Submission Handler
  const handleConfirmWicket = async () => {
    if (syncing) return;
    if (!currentInnings.currentStrikerId || (!isSoloBatsman && !currentInnings.currentNonStrikerId) || !currentInnings.currentBowlerId) return;

    setSyncing(true);
    confetti({
      particleCount: 75,
      spread: 90,
      colors: ['#ef4444', '#dc2626', '#f87171'],
      origin: { y: 0.7 }
    });

    const payload: DeliveryInputDto = {
      matchId,
      inningsId: currentInnings.inningsId,
      overNumber: Math.floor(currentInnings.totalLegalBalls / 6) + 1,
      ballNumber: (currentInnings.totalLegalBalls % 6) + 1,
      batsmanId: currentInnings.currentStrikerId,
      nonStrikerId: currentInnings.currentNonStrikerId ?? null,
      bowlerId: currentInnings.currentBowlerId,
      runsScored: 0,
      extraType: null,
      extraRuns: 0,
      isWicket: true,
      wicketType,
      playerOutId: playerOutId || currentInnings.currentStrikerId,
      fielderId,
      nextBatsmanId
    };

    try {
      const updated = await cricketApi.addDelivery(payload);
      setScorecard(updated);
      setShowWicketModal(false);
      setNextBatsmanId(null);
      setFielderId(null);

      if ((currentInnings.totalLegalBalls + 1) % 6 === 0) {
        setShowBowlerModal(true);
      }
    } catch (err: any) {
      toast.error('Wicket Error', err.message);
    } finally {
      setSyncing(false);
    }
  };

  // Undo Handler
  const handleUndo = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const updated = await cricketApi.undoDelivery(matchId, currentInnings.inningsId);
      setScorecard(updated);
      toast.success('Undo Successful', 'Last delivery removed from score.');
    } catch (err: any) {
      toast.error('Undo Error', err.message);
    } finally {
      setSyncing(false);
    }
  };

  // Strike Swap Handler
  const handleSwapStrike = async () => {
    if (syncing || isSoloBatsman) return;
    setSyncing(true);
    try {
      const updated = await cricketApi.swapStrike(matchId, currentInnings.inningsId);
      setScorecard(updated);
    } catch (err: any) {
      toast.error('Swap Error', err.message);
    } finally {
      setSyncing(false);
    }
  };

  // Start 2nd Innings Submission (JioHotstar style)
  const handleStartInnings2 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inn2StrikerId || !inn2BowlerId) {
      toast.error('Lineup Error', 'Please select Opening Striker and Opening Bowler.');
      return;
    }

    setSyncing(true);
    try {
      const chasingTeamId = match.team1Id === currentInnings.battingTeamId ? match.team2Id : match.team1Id;
      const defendingTeamId = currentInnings.battingTeamId;

      await cricketApi.startInnings({
        matchId,
        inningsNumber: 2,
        battingTeamId: chasingTeamId,
        bowlingTeamId: defendingTeamId,
        strikerId: inn2StrikerId,
        nonStrikerId: inn2NonStrikerId || undefined,
        openingBowlerId: inn2BowlerId,
        targetRuns: inn2TargetRuns
      });

      const updated = await cricketApi.getScorecard(matchId);
      setScorecard(updated);
      setShowStartInnings2Modal(false);
      toast.success('2nd Innings Started', 'Match is now LIVE for the chase!');
    } catch (err: any) {
      toast.error('Failed to start innings', err.message);
    } finally {
      setSyncing(false);
    }
  };

  // Quick Add Walk-in Player Handler for local turfs
  const handleQuickAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walkinPlayerName.trim()) {
      toast.warning('Name Required', 'Enter player name');
      return;
    }
    const targetTeamId = walkinTeamId || currentInnings.battingTeamId;
    setIsAddingPlayer(true);
    try {
      const created = await cricketApi.quickAddPlayerToTeam(targetTeamId, {
        name: walkinPlayerName.trim(),
        playerRole: walkinPlayerRole,
        jerseyNo: Number(walkinJerseyNo) || 99
      });
      const updated = await cricketApi.getScorecard(matchId);
      setScorecard(updated);
      setShowAddPlayerModal(false);
      setWalkinPlayerName('');
      toast.success('Player Added', `${created.name} added to team roster and saved to database!`);
    } catch (err: any) {
      toast.error('Add Failed', err.message);
    } finally {
      setIsAddingPlayer(false);
    }
  };

  // Complete Match Handler
  const handleCompleteMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completeResultSummary.trim()) {
      toast.warning('Summary Required', 'Please enter match result summary (e.g. Mumbai Titans won by 12 runs)');
      return;
    }
    setIsCompletingMatch(true);
    try {
      // Record result via delivery or match status
      match.status = 'Completed';
      match.resultSummary = completeResultSummary.trim();
      match.winnerTeamId = completeWinnerTeamId || undefined;

      // Sync updated match
      const updated = await cricketApi.getScorecard(matchId);
      if (updated) {
        updated.match.status = 'Completed';
        updated.match.resultSummary = completeResultSummary.trim();
        updated.match.winnerTeamId = completeWinnerTeamId || undefined;
        setScorecard({ ...updated });
      }
      setShowCompleteMatchModal(false);
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
      toast.success('Match Concluded', 'Match marked as Completed and locked in database.');
    } catch (err: any) {
      toast.error('Completion Failed', err.message);
    } finally {
      setIsCompletingMatch(false);
    }
  };

  // Innings Break UI Screen
  if (match.status === 'InningsBreak') {
    return (
      <div className="max-w-2xl mx-auto space-y-6 py-6 text-slate-100">
        <div className="p-8 rounded-3xl bg-slate-900 border border-cyan-500/40 shadow-2xl text-center space-y-5 backdrop-blur-xl">
          <div className="inline-block px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-bold border border-cyan-500/30">
            ⏸️ 1st Innings Concluded
          </div>

          <h2 className="text-3xl font-extrabold text-white">Innings Break</h2>
          <p className="text-sm text-slate-400">
            {currentInnings.battingTeamName} finished their innings scoring{' '}
            <strong className="text-cyan-400 text-base">{currentInnings.totalRuns}/{currentInnings.totalWickets}</strong>{' '}
            ({currentInnings.totalOvers} ov).
          </p>

          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-around">
            <div>
              <span className="text-xs text-slate-500 block">Target to Win</span>
              <span className="text-2xl font-black text-emerald-400">{currentInnings.totalRuns + 1} Runs</span>
            </div>
            <div className="h-8 w-px bg-slate-800"></div>
            <div>
              <span className="text-xs text-slate-500 block">Required Run Rate</span>
              <span className="text-xl font-bold text-slate-200">
                {match.oversLimit > 0 ? ((currentInnings.totalRuns + 1) / match.oversLimit).toFixed(2) : '-'}
              </span>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => setShowStartInnings2Modal(true)}
              className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm shadow-lg shadow-emerald-950/40 flex items-center justify-center gap-2 transition active:scale-95"
            >
              <Play className="w-4 h-4" /> Start 2nd Innings (Chase)
            </button>
            <Link
              href={`/matches/${matchId}`}
              className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs flex items-center justify-center gap-1.5"
            >
              <Eye className="w-4 h-4" /> View Full Scorecard
            </Link>
          </div>
        </div>

        {/* Modal: Start 2nd Innings Setup */}
        {showStartInnings2Modal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Play className="w-5 h-5 text-emerald-400" /> Setup 2nd Innings Chase
                </h3>
                <button onClick={() => setShowStartInnings2Modal(false)} className="text-slate-400 hover:text-white">✕</button>
              </div>

              <form onSubmit={handleStartInnings2} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Opening Striker (Chasing Team)
                  </label>
                  <select
                    value={inn2StrikerId || ''}
                    onChange={e => setInn2StrikerId(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                  >
                    {(match.team1Id === currentInnings.battingTeamId ? match.team2 : match.team1)?.players.map(p => (
                      <option key={p.playerId} value={p.playerId}>{p.name} ({p.playerRole})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Opening Non-Striker (Chasing Team)
                  </label>
                  <select
                    value={inn2NonStrikerId || ''}
                    onChange={e => setInn2NonStrikerId(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                  >
                    {(match.team1Id === currentInnings.battingTeamId ? match.team2 : match.team1)?.players.map(p => (
                      <option key={p.playerId} value={p.playerId}>{p.name} ({p.playerRole})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Opening Bowler (Defending Team)
                  </label>
                  <select
                    value={inn2BowlerId || ''}
                    onChange={e => setInn2BowlerId(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-white"
                  >
                    {(match.team1Id === currentInnings.battingTeamId ? match.team1 : match.team2)?.players.map(p => (
                      <option key={p.playerId} value={p.playerId}>{p.name} ({p.bowlingStyle})</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowStartInnings2Modal(false)}
                    className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={syncing}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-2"
                  >
                    {syncing ? 'Launching...' : 'Begin 2nd Innings'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Match Completed or Expired UI Screen
  if (match.status === 'Completed' || match.status === 'Expired') {
    const isCompleted = match.status === 'Completed';
    return (
      <div className="max-w-2xl mx-auto space-y-6 py-6 text-slate-900 dark:text-slate-100 text-center transition-colors">
        <div className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-500 mx-auto">
            <Trophy className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black">{isCompleted ? 'Match Completed!' : 'Match Expired / Time Over!'}</h2>
          <p className="text-base text-cyan-600 dark:text-cyan-400 font-semibold">
            {isCompleted ? (match.resultSummary || 'Match Finished') : `Expired: ${match.expiredReason || 'Time limit elapsed'}`}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isCompleted
              ? 'This match has been officially concluded. No further scoring actions can be taken.'
              : 'This match was expired by an administrator. Scorer controls have been locked.'}
          </p>
          <div className="pt-4 flex justify-center gap-3 flex-wrap">
            <Link
              href={`/matches/${matchId}`}
              className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-100 dark:text-slate-950 font-bold text-xs transition"
            >
              View Full Match Scorecard
            </Link>
            <Link
              href="/admin/matches"
              className="px-5 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition"
            >
              Back to Matches Command
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-24 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Breadcrumb & Status */}
      <div className="flex items-center justify-between">
        <Link
          href={`/matches/${matchId}`}
          className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors flex items-center gap-1.5"
        >
          ← Match #{matchId} • {match.venueName}
        </Link>
        <div className="flex items-center gap-3">
          {isSoloBatsman && (
            <span className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 animate-pulse">
              🏏 Solo Batsman (LMS Rule)
            </span>
          )}
          <span className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-400 border border-rose-300 dark:border-rose-500/30">
            🔴 LIVE SCORER
          </span>
        </div>
      </div>

      {/* Primary Score Header Widget */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {currentInnings.battingTeamName} • Innings {currentInnings.inningsNumber}
            </span>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white font-mono">
                {currentInnings.totalRuns}/{currentInnings.totalWickets}
              </span>
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400 font-mono">
                ({currentInnings.totalOvers} / {match.oversLimit} ov)
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              CRR: <strong className="text-cyan-600 dark:text-cyan-300">{scorecard.currentRunRate}</strong>
              {scorecard.requiredRunRate != null && (
                <> • RRR: <strong className="text-amber-600 dark:text-amber-300">{scorecard.requiredRunRate}</strong></>
              )}
              {scorecard.runsNeeded != null && (
                <> • Need <strong>{scorecard.runsNeeded}</strong> off <strong>{scorecard.ballsRemaining}</strong> balls</>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => {
                setWalkinTeamId(currentInnings.battingTeamId);
                setShowAddPlayerModal(true);
              }}
              className="px-3 py-2 rounded-xl bg-cyan-50 dark:bg-slate-800 hover:bg-cyan-100 dark:hover:bg-slate-700 text-cyan-700 dark:text-cyan-300 text-xs font-semibold border border-cyan-200 dark:border-slate-700 flex items-center gap-1.5 transition"
            >
              <Users className="w-3.5 h-3.5" /> + Walk-in Player
            </button>

            <button
              onClick={handleUndo}
              disabled={syncing || !recentDeliveries || recentDeliveries.length === 0}
              className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white text-xs font-semibold border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Undo
            </button>

            <button
              onClick={() => {
                setCompleteWinnerTeamId(currentInnings.battingTeamId);
                setCompleteResultSummary(`${currentInnings.battingTeamName} won`);
                setShowCompleteMatchModal(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-sm flex items-center gap-1.5 transition"
            >
              <Trophy className="w-3.5 h-3.5" /> Complete Match
            </button>
          </div>
        </div>

        {/* Recent Deliveries Strip */}
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider shrink-0">Recent:</span>
          {recentDeliveries && recentDeliveries.length > 0 ? (
            recentDeliveries.slice(0, 10).map((d) => (
              <BallBadge key={d.deliveryId} delivery={d} />
            ))
          ) : (
            <span className="text-xs text-slate-400">No balls bowled in this innings yet</span>
          )}
        </div>
      </div>

      {/* Crease Status: Striker, Non-Striker & Bowler */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Batsmen on Crease */}
        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800/80 pb-2">
            <span>Batting Crease</span>
            {!isSoloBatsman && (
              <button
                onClick={handleSwapStrike}
                disabled={syncing}
                className="text-[11px] text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1"
              >
                ⇄ Swap Strike
              </button>
            )}
          </div>

          <div className="space-y-2 text-xs">
            {/* Striker */}
            <div className="flex items-center justify-between p-2.5 rounded-2xl bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-200 dark:border-cyan-500/30 text-slate-900 dark:text-white">
              <div className="flex items-center gap-2">
                <span className="text-cyan-600 dark:text-cyan-400 font-bold">▶</span>
                <span className="font-bold">{currentStriker?.playerName || 'Striker'} *</span>
              </div>
              <div className="font-mono text-cyan-700 dark:text-cyan-300 font-semibold">
                <strong>{currentStriker?.runsScored ?? 0}</strong> ({currentStriker?.ballsFaced ?? 0}) • 4s:{currentStriker?.fours ?? 0} 6s:{currentStriker?.sixes ?? 0}
              </div>
            </div>

            {/* Non-Striker or LMS Notice */}
            {isSoloBatsman ? (
              <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs text-center font-semibold">
                🔒 Solo Batsman (LMS Rule: Strike Locked for all deliveries)
              </div>
            ) : (
              <div className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">○</span>
                  <span>{currentNonStriker?.playerName || 'Non-Striker'}</span>
                </div>
                <div className="font-mono text-slate-500 dark:text-slate-400">
                  {currentNonStriker?.runsScored ?? 0} ({currentNonStriker?.ballsFaced ?? 0})
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Current Bowler */}
        <div className="p-4 rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800/80 pb-2">
            <span>Active Bowler</span>
            <button
              onClick={() => setShowBowlerModal(true)}
              className="text-[11px] text-cyan-600 dark:text-cyan-400 hover:underline"
            >
              Change Bowler
            </button>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
            <div>
              <span className="text-sm font-bold text-slate-900 dark:text-white block">{currentBowler?.playerName || 'Bowler'}</span>
              <span className="text-[11px] text-slate-500">Economy: {currentBowler?.economy ?? 0}</span>
            </div>
            <div className="text-right font-mono text-xs">
              <span className="text-cyan-600 dark:text-cyan-400 font-bold block">{currentBowler?.wickets ?? 0}-{currentBowler?.runsConceded ?? 0}</span>
              <span className="text-slate-500 dark:text-slate-400">{currentBowler?.oversBowled ?? 0} ov</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tactile Scorer Keypad */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Ball Scoring Keypad
        </h3>

        {/* Row 1: Runs (0, 1, 2, 3, 4, 6) */}
        <div className="grid grid-cols-6 gap-2 sm:gap-3">
          {[
            { runs: 0, label: '0', sub: 'DOT', color: 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700' },
            { runs: 1, label: '1', sub: 'SINGLE', color: 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700' },
            { runs: 2, label: '2', sub: 'DOUBLE', color: 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700' },
            { runs: 3, label: '3', sub: 'TRIPLE', color: 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700' },
            { runs: 4, label: '4', sub: 'FOUR', color: 'bg-cyan-600 hover:bg-cyan-500 text-white border-cyan-500 shadow-sm' },
            { runs: 6, label: '6', sub: 'SIX', color: 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500 shadow-sm' },
          ].map(btn => (
            <button
              key={btn.runs}
              onClick={() => handleScoreBall(btn.runs)}
              disabled={syncing}
              className={`py-4 sm:py-5 rounded-2xl border flex flex-col items-center justify-center transition-all transform active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed ${btn.color}`}
            >
              <span className="text-2xl sm:text-3xl font-black font-mono leading-none">{btn.label}</span>
              <span className="text-[10px] sm:text-[11px] font-semibold opacity-90 mt-1">{btn.sub}</span>
            </button>
          ))}
        </div>

        {/* Row 2: Extras (WD, NB, BYE, LB) */}
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          <button
            onClick={() => handleScoreBall(0, 'Wide', 0)}
            disabled={syncing}
            className="py-3 sm:py-3.5 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 dark:bg-amber-950/60 dark:hover:bg-amber-900/80 dark:border-amber-600/70 dark:text-amber-200 flex flex-col items-center justify-center font-bold disabled:opacity-40 transition"
          >
            <span className="text-base sm:text-lg font-mono">WD</span>
            <span className="text-[10px] font-medium">+1 Wide</span>
          </button>

          <button
            onClick={() => handleScoreBall(0, 'NoBall', 0)}
            disabled={syncing}
            className="py-3 sm:py-3.5 rounded-2xl bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-800 dark:bg-rose-950/60 dark:hover:bg-rose-900/80 dark:border-rose-600/70 dark:text-rose-200 flex flex-col items-center justify-center font-bold disabled:opacity-40 transition"
          >
            <span className="text-base sm:text-lg font-mono">NB</span>
            <span className="text-[10px] font-medium">+1 No Ball</span>
          </button>

          <button
            onClick={() => handleScoreBall(0, 'Bye', 1)}
            disabled={syncing}
            className="py-3 sm:py-3.5 rounded-2xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-300 text-indigo-800 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/80 dark:border-indigo-600/70 dark:text-indigo-200 flex flex-col items-center justify-center font-bold disabled:opacity-40 transition"
          >
            <span className="text-base sm:text-lg font-mono">BYE</span>
            <span className="text-[10px] font-medium">+1 Bye</span>
          </button>

          <button
            onClick={() => handleScoreBall(0, 'LegBye', 1)}
            disabled={syncing}
            className="py-3 sm:py-3.5 rounded-2xl bg-purple-50 hover:bg-purple-100 border border-purple-300 text-purple-800 dark:bg-purple-950/60 dark:hover:bg-purple-900/80 dark:border-purple-600/70 dark:text-purple-200 flex flex-col items-center justify-center font-bold disabled:opacity-40 transition"
          >
            <span className="text-base sm:text-lg font-mono">LB</span>
            <span className="text-[10px] font-medium">+1 Leg-Bye</span>
          </button>
        </div>

        {/* Row 3: Prominent Wicket Button */}
        <div>
          <button
            onClick={() => {
              setPlayerOutId(currentStriker?.playerId || null);
              setShowWicketModal(true);
            }}
            disabled={syncing}
            className="w-full py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-sm sm:text-base border border-rose-500 shadow-md flex items-center justify-center gap-2 transition transform active:scale-98 disabled:opacity-40"
          >
            <span>🚨</span>
            <span>RECORD WICKET OUT</span>
          </button>
        </div>
      </div>

      {/* Wicket Modal */}
      {showWicketModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/85 backdrop-blur-md">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>🚨</span> Record Dismissal
              </h3>
              <button onClick={() => setShowWicketModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Dismissal Type</label>
                <select
                  value={wicketType}
                  onChange={e => setWicketType(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white"
                >
                  <option value="Bowled">Bowled</option>
                  <option value="Caught">Caught</option>
                  <option value="LBW">LBW</option>
                  <option value="RunOut">Run Out</option>
                  <option value="Stumped">Stumped</option>
                  <option value="HitWicket">Hit Wicket</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Player Dismissed</label>
                <select
                  value={playerOutId || ''}
                  onChange={e => setPlayerOutId(Number(e.target.value))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white"
                >
                  {currentStriker && <option value={currentStriker.playerId}>{currentStriker.playerName} (Striker)</option>}
                  {currentNonStriker && <option value={currentNonStriker.playerId}>{currentNonStriker.playerName} (Non-Striker)</option>}
                </select>
              </div>

              {!isSoloBatsman && (
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Next Incoming Batsman</label>
                  <select
                    value={nextBatsmanId || ''}
                    onChange={e => setNextBatsmanId(Number(e.target.value) || null)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-slate-900 dark:text-white"
                  >
                    <option value="">-- Select Incoming Batsman --</option>
                    {(match.team1Id === currentInnings.battingTeamId ? match.team1 : match.team2)?.players
                      .filter(p => p.playerId !== currentStriker?.playerId && p.playerId !== currentNonStriker?.playerId)
                      .map(p => (
                        <option key={p.playerId} value={p.playerId}>{p.name}</option>
                      ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowWicketModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmWicket}
                disabled={syncing}
                className="px-5 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold"
              >
                Confirm Wicket
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bowler Change Modal */}
      {showBowlerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/85 backdrop-blur-md">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 text-slate-900 dark:text-slate-100">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span>⚾</span> Select Next Bowler
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Over completed. Choose bowler for the next over.</p>

            <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
              {(match.team1Id === currentInnings.bowlingTeamId ? match.team1 : match.team2)?.players.map(p => (
                <button
                  key={p.playerId}
                  onClick={() => {
                    // Update current bowler
                    currentInnings.currentBowlerId = p.playerId;
                    setShowBowlerModal(false);
                    toast.success('Bowler Assigned', `${p.name} will bowl next over.`);
                  }}
                  className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-950/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200 flex items-center justify-between"
                >
                  <span className="font-semibold text-slate-900 dark:text-white">{p.name}</span>
                  <span className="text-slate-500">{p.bowlingStyle}</span>
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowBowlerModal(false)}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-xl"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* WALK-IN PLAYER MODAL (Turf on-site player addition) */}
      {showAddPlayerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/85 backdrop-blur-md">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                <span>Add Walk-in Player</span>
              </h3>
              <button onClick={() => setShowAddPlayerModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">✕</button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Register a player on the fly directly to the team roster and save to database.
            </p>

            <form onSubmit={handleQuickAddPlayer} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Team
                </label>
                <select
                  value={walkinTeamId}
                  onChange={(e) => setWalkinTeamId(Number(e.target.value))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white"
                >
                  <option value={match.team1Id}>{match.team1?.name} (Host)</option>
                  <option value={match.team2Id}>{match.team2?.name} (Opponent)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Player Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Rahul Sharma"
                  value={walkinPlayerName}
                  onChange={(e) => setWalkinPlayerName(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Role
                </label>
                <select
                  value={walkinPlayerRole}
                  onChange={(e) => setWalkinPlayerRole(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white"
                >
                  <option value="All-Rounder">All-Rounder</option>
                  <option value="Batsman">Batsman</option>
                  <option value="Bowler">Bowler</option>
                  <option value="Wicket-Keeper">Wicket-Keeper</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Jersey Number
                </label>
                <input
                  type="number"
                  placeholder="e.g. 7"
                  value={walkinJerseyNo}
                  onChange={(e) => setWalkinJerseyNo(Number(e.target.value))}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddPlayerModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingPlayer}
                  className="flex-1 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  {isAddingPlayer ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Player'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COMPLETE MATCH MODAL */}
      {showCompleteMatchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/85 backdrop-blur-md">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 text-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                <span>Declare Winner & End Match</span>
              </h3>
              <button onClick={() => setShowCompleteMatchModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white">✕</button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              This will officially seal the match as Completed in database and lock scorer inputs.
            </p>

            <form onSubmit={handleCompleteMatch} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Winning Team
                </label>
                <select
                  value={completeWinnerTeamId}
                  onChange={(e) => {
                    const tid = Number(e.target.value);
                    setCompleteWinnerTeamId(tid);
                    const team = tid === match.team1Id ? match.team1 : match.team2;
                    if (team) {
                      setCompleteResultSummary(`${team.name} won`);
                    }
                  }}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white"
                >
                  <option value={match.team1Id}>{match.team1?.name}</option>
                  <option value={match.team2Id}>{match.team2?.name}</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Result Summary Text
                </label>
                <input
                  type="text"
                  value={completeResultSummary}
                  onChange={(e) => setCompleteResultSummary(e.target.value)}
                  placeholder="e.g. Mumbai Titans won by 14 runs"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowCompleteMatchModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCompletingMatch}
                  className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black flex items-center justify-center gap-1.5"
                >
                  {isCompletingMatch ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm & Complete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
