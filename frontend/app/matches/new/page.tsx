'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Team, Venue, Tournament, Player, Umpire } from '../../../types/cricket';
import { cricketApi } from '../../../lib/api';
import { useToast } from '../../../context/ToastContext';
import {
  Shield,
  Activity,
  Calendar,
  MapPin,
  Users,
  Award,
  Sparkles,
  ArrowRight,
  Loader2,
  Check,
  CheckCircle2,
  UserCheck
} from 'lucide-react';

export default function NewMatchPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [teams, setTeams] = useState<Team[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [umpires, setUmpires] = useState<Umpire[]>([]);
  const [loading, setLoading] = useState(true);

  // Match configurations
  const [team1Id, setTeam1Id] = useState<number>(1);
  const [team2Id, setTeam2Id] = useState<number>(2);
  const [venueId, setVenueId] = useState<number>(1);
  const [tournamentId, setTournamentId] = useState<number | undefined>(undefined);
  const [oversLimit, setOversLimit] = useState<number>(8);
  const [matchType, setMatchType] = useState<string>('Turf 8-Over');
  const [matchDate, setMatchDate] = useState<string>(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  });
  const [tossWonBy, setTossWonBy] = useState<number>(1);
  const [tossDecision, setTossDecision] = useState<'Bat' | 'Bowl'>('Bat');
  const [allowLastManStanding, setAllowLastManStanding] = useState<boolean>(true);
  const [playersPerTeam, setPlayersPerTeam] = useState<number>(8);

  // Selected squads
  const [team1SelectedPlayerIds, setTeam1SelectedPlayerIds] = useState<number[]>([]);
  const [team2SelectedPlayerIds, setTeam2SelectedPlayerIds] = useState<number[]>([]);
  const [team1CaptainId, setTeam1CaptainId] = useState<number | undefined>(undefined);
  const [team1WicketKeeperId, setTeam1WicketKeeperId] = useState<number | undefined>(undefined);
  const [team2CaptainId, setTeam2CaptainId] = useState<number | undefined>(undefined);
  const [team2WicketKeeperId, setTeam2WicketKeeperId] = useState<number | undefined>(undefined);

  // Optional match umpires (0, 1, 2, or 3)
  const [firstUmpireId, setFirstUmpireId] = useState<number | undefined>(undefined);
  const [secondUmpireId, setSecondUmpireId] = useState<number | undefined>(undefined);
  const [thirdUmpireId, setThirdUmpireId] = useState<number | undefined>(undefined);

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const [tList, vList, trnList, uList] = await Promise.all([
          cricketApi.getTeams(),
          cricketApi.getVenues(),
          cricketApi.getTournaments(),
          cricketApi.getUmpires()
        ]);
        setTeams(tList || []);
        setVenues(vList || []);
        setTournaments(trnList || []);
        setUmpires(uList ? uList.filter(u => u.isActive !== false) : []);

        if (tList && tList.length >= 2) {
          setTeam1Id(tList[0].teamId);
          setTeam2Id(tList[1].teamId);
          setTossWonBy(tList[0].teamId);
        }
        if (vList && vList.length > 0) setVenueId(vList[0].venueId);
        if (trnList && trnList.length > 0) setTournamentId(trnList[0].tournamentId);
      } catch (err: any) {
        toast.error('Failed to load', 'Could not load teams or venues');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [toast]);

  // Update selected players whenever team or playersPerTeam changes
  const team1 = teams.find(t => t.teamId === team1Id);
  const team2 = teams.find(t => t.teamId === team2Id);

  useEffect(() => {
    if (team1 && team1.players) {
      const initial = team1.players.slice(0, playersPerTeam).map(p => p.playerId);
      setTeam1SelectedPlayerIds(initial);
      const cap = team1.players.find(p => p.isCaptain) || team1.players[0];
      const wk = team1.players.find(p => p.isWicketKeeper) || team1.players[1];
      setTeam1CaptainId(cap?.playerId);
      setTeam1WicketKeeperId(wk?.playerId);
    }
  }, [team1Id, teams, playersPerTeam]);

  useEffect(() => {
    if (team2 && team2.players) {
      const initial = team2.players.slice(0, playersPerTeam).map(p => p.playerId);
      setTeam2SelectedPlayerIds(initial);
      const cap = team2.players.find(p => p.isCaptain) || team2.players[0];
      const wk = team2.players.find(p => p.isWicketKeeper) || team2.players[1];
      setTeam2CaptainId(cap?.playerId);
      setTeam2WicketKeeperId(wk?.playerId);
    }
  }, [team2Id, teams, playersPerTeam]);

  const togglePlayer = (teamNum: 1 | 2, playerId: number) => {
    if (teamNum === 1) {
      setTeam1SelectedPlayerIds(prev => {
        if (prev.includes(playerId)) {
          if (prev.length <= 2) {
            toast.warning('Squad Limit', 'Minimum 2 players required per team');
            return prev;
          }
          return prev.filter(id => id !== playerId);
        } else {
          if (prev.length >= 11) {
            toast.warning('Squad Limit', 'Maximum 11 players allowed');
            return prev;
          }
          return [...prev, playerId];
        }
      });
    } else {
      setTeam2SelectedPlayerIds(prev => {
        if (prev.includes(playerId)) {
          if (prev.length <= 2) {
            toast.warning('Squad Limit', 'Minimum 2 players required per team');
            return prev;
          }
          return prev.filter(id => id !== playerId);
        } else {
          if (prev.length >= 11) {
            toast.warning('Squad Limit', 'Maximum 11 players allowed');
            return prev;
          }
          return [...prev, playerId];
        }
      });
    }
  };

  const handleSelectUmpire = (slot: 1 | 2 | 3, id?: number) => {
    if (id) {
      if (slot === 1 && (id === secondUmpireId || id === thirdUmpireId)) {
        toast.warning('Duplicate Umpire', 'This official is already assigned to another slot.');
        return;
      }
      if (slot === 2 && (id === firstUmpireId || id === thirdUmpireId)) {
        toast.warning('Duplicate Umpire', 'This official is already assigned to another slot.');
        return;
      }
      if (slot === 3 && (id === firstUmpireId || id === secondUmpireId)) {
        toast.warning('Duplicate Umpire', 'This official is already assigned to another slot.');
        return;
      }
    }
    if (slot === 1) setFirstUmpireId(id);
    if (slot === 2) setSecondUmpireId(id);
    if (slot === 3) setThirdUmpireId(id);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (team1Id === team2Id) {
      toast.error('Invalid Selection', 'Host Team and Opponent Team must be different!');
      return;
    }
    if (team1SelectedPlayerIds.length < 2) {
      toast.error('Squad Limit', `${team1?.name || 'Team 1'} must have at least 2 active players selected.`);
      return;
    }
    if (team2SelectedPlayerIds.length < 2) {
      toast.error('Squad Limit', `${team2?.name || 'Team 2'} must have at least 2 active players selected.`);
      return;
    }

    if (submitting) return;
    setSubmitting(true);

    try {
      // Build optional umpires payload (0, 1, 2, or 3 officials)
      const matchUmpires: { umpireId: number; umpireRole: 'First' | 'Second' | 'ThirdUmpire'; umpireName?: string }[] = [];
      if (firstUmpireId) {
        const u = umpires.find(x => x.umpireId === firstUmpireId);
        matchUmpires.push({ umpireId: firstUmpireId, umpireRole: 'First', umpireName: u?.name });
      }
      if (secondUmpireId) {
        const u = umpires.find(x => x.umpireId === secondUmpireId);
        matchUmpires.push({ umpireId: secondUmpireId, umpireRole: 'Second', umpireName: u?.name });
      }
      if (thirdUmpireId) {
        const u = umpires.find(x => x.umpireId === thirdUmpireId);
        matchUmpires.push({ umpireId: thirdUmpireId, umpireRole: 'ThirdUmpire', umpireName: u?.name });
      }

      const match = await cricketApi.createMatch({
        team1Id,
        team2Id,
        venueId,
        tournamentId,
        oversLimit,
        matchType,
        matchDate: new Date(matchDate).toISOString(),
        tossWonBy,
        tossDecision,
        allowLastManStanding,
        playersPerTeam: Math.max(team1SelectedPlayerIds.length, team2SelectedPlayerIds.length),
        team1PlayerIds: team1SelectedPlayerIds,
        team2PlayerIds: team2SelectedPlayerIds,
        team1CaptainId,
        team1WicketKeeperId,
        team2CaptainId,
        team2WicketKeeperId,
        umpires: matchUmpires,
        status: 'Live'
      });

      toast.success('Match Launched', `Match #${match.matchId} created with ${team1SelectedPlayerIds.length}v${team2SelectedPlayerIds.length} squad!`);
      router.push(`/scorer/${match.matchId}`);
    } catch (err: any) {
      toast.error('Match Launch Failed', err.message || 'Error creating match');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
        <p className="text-sm">Preparing Match Launch Arena...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-24 py-4 text-slate-900 dark:text-slate-100 transition-colors">
      <div className="flex items-center justify-between">
        <Link
          href="/"
          className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors flex items-center gap-1.5"
        >
          ← Back to Match Hub
        </Link>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-cyan-50 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-500/30">
            🏏 Turf & Box Cricket Ready
          </span>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-7">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
            🚀 Launch New Cricket Match
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Configure turf squad sizes (2-11 players), Last Man Standing (LMS) rules, captains, and optional umpires.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Teams Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2 bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
              <label className="text-xs font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400 block">
                Team 1 (Host)
              </label>
              <select
                value={team1Id}
                onChange={e => {
                  const val = Number(e.target.value);
                  setTeam1Id(val);
                  if (tossWonBy === team1Id) setTossWonBy(val);
                }}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 font-semibold"
              >
                {teams.map(t => (
                  <option key={t.teamId} value={t.teamId}>
                    {t.name} ({t.shortName})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
              <label className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block">
                Team 2 (Opponent)
              </label>
              <select
                value={team2Id}
                onChange={e => {
                  const val = Number(e.target.value);
                  setTeam2Id(val);
                  if (tossWonBy === team2Id) setTossWonBy(val);
                }}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 font-semibold"
              >
                {teams.map(t => (
                  <option key={t.teamId} value={t.teamId}>
                    {t.name} ({t.shortName})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Squad Selectors */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Team 1 Squad Selection */}
            <div className="bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>{team1?.logoUrl || '🏏'}</span> {team1?.name} Playing Squad
                  </h3>
                  <span className="text-[11px] text-cyan-600 dark:text-cyan-400 font-semibold">
                    {team1SelectedPlayerIds.length} players selected (Min 2 required)
                  </span>
                </div>
              </div>

              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {team1?.players && team1.players.length > 0 ? (
                  team1.players.map(p => {
                    const isSelected = team1SelectedPlayerIds.includes(p.playerId);
                    return (
                      <div
                        key={p.playerId}
                        onClick={() => togglePlayer(1, p.playerId)}
                        className={`flex items-center justify-between p-2 rounded-xl text-xs cursor-pointer border transition ${
                          isSelected
                            ? 'bg-cyan-50 dark:bg-cyan-950/40 border-cyan-300 dark:border-cyan-500/40 text-cyan-900 dark:text-cyan-200 font-semibold'
                            : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className={`w-4 h-4 rounded flex items-center justify-center text-[10px] font-bold ${
                            isSelected ? 'bg-cyan-600 text-white' : 'border border-slate-300 dark:border-slate-700'
                          }`}>
                            {isSelected && '✓'}
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-white">{p.name}</span>
                          <span className="text-[10px] text-slate-500">({p.playerRole})</span>
                        </div>
                        {p.jerseyNo && <span className="text-slate-400 font-mono">#{p.jerseyNo}</span>}
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-slate-500 py-3 text-center">No players registered in team.</p>
                )}
              </div>

              {/* Captain & Wicket Keeper for Team 1 */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800/80 text-xs">
                <div>
                  <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Captain (C)</label>
                  <select
                    value={team1CaptainId}
                    onChange={e => setTeam1CaptainId(Number(e.target.value))}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs text-slate-900 dark:text-white"
                  >
                    {team1?.players.filter(p => team1SelectedPlayerIds.includes(p.playerId)).map(p => (
                      <option key={p.playerId} value={p.playerId}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Wicket-Keeper (WK)</label>
                  <select
                    value={team1WicketKeeperId}
                    onChange={e => setTeam1WicketKeeperId(Number(e.target.value))}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs text-slate-900 dark:text-white"
                  >
                    {team1?.players.filter(p => team1SelectedPlayerIds.includes(p.playerId)).map(p => (
                      <option key={p.playerId} value={p.playerId}>{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Team 2 Squad Selection */}
            <div className="bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>{team2?.logoUrl || '🏏'}</span> {team2?.name} Playing Squad
                  </h3>
                  <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold">
                    {team2SelectedPlayerIds.length} players selected (Min 2 required)
                  </span>
                </div>
              </div>

              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {team2?.players && team2.players.length > 0 ? (
                  team2.players.map(p => {
                    const isSelected = team2SelectedPlayerIds.includes(p.playerId);
                    return (
                      <div
                        key={p.playerId}
                        onClick={() => togglePlayer(2, p.playerId)}
                        className={`flex items-center justify-between p-2 rounded-xl text-xs cursor-pointer border transition ${
                          isSelected
                            ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-500/40 text-indigo-900 dark:text-indigo-200 font-semibold'
                            : 'bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className={`w-4 h-4 rounded flex items-center justify-center text-[10px] font-bold ${
                            isSelected ? 'bg-indigo-500 text-white' : 'border border-slate-300 dark:border-slate-700'
                          }`}>
                            {isSelected && '✓'}
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-white">{p.name}</span>
                          <span className="text-[10px] text-slate-500">({p.playerRole})</span>
                        </div>
                        {p.jerseyNo && <span className="text-slate-400 font-mono">#{p.jerseyNo}</span>}
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-slate-500 py-3 text-center">No players registered in team.</p>
                )}
              </div>

              {/* Captain & Wicket Keeper for Team 2 */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800/80 text-xs">
                <div>
                  <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Captain (C)</label>
                  <select
                    value={team2CaptainId}
                    onChange={e => setTeam2CaptainId(Number(e.target.value))}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs text-slate-900 dark:text-white"
                  >
                    {team2?.players.filter(p => team2SelectedPlayerIds.includes(p.playerId)).map(p => (
                      <option key={p.playerId} value={p.playerId}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 dark:text-slate-400 block mb-1">Wicket-Keeper (WK)</label>
                  <select
                    value={team2WicketKeeperId}
                    onChange={e => setTeam2WicketKeeperId(Number(e.target.value))}
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-xs text-slate-900 dark:text-white"
                  >
                    {team2?.players.filter(p => team2SelectedPlayerIds.includes(p.playerId)).map(p => (
                      <option key={p.playerId} value={p.playerId}>{p.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Match Settings & Rules */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-slate-50 dark:bg-slate-950/60 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Venue / Ground</label>
              <select
                value={venueId}
                onChange={e => setVenueId(Number(e.target.value))}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              >
                {venues.map(v => (
                  <option key={v.venueId} value={v.venueId}>
                    {v.name} ({v.city})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Tournament (Optional)</label>
              <select
                value={tournamentId || ''}
                onChange={e => setTournamentId(e.target.value ? Number(e.target.value) : undefined)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="">(Friendly / Exhibition Match)</option>
                {tournaments.map(t => (
                  <option key={t.tournamentId} value={t.tournamentId}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Match Format / Overs</label>
              <select
                value={oversLimit}
                onChange={e => {
                  const ov = Number(e.target.value);
                  setOversLimit(ov);
                  setMatchType(ov <= 10 ? `Turf ${ov}-Over` : `Limited ${ov}-Over`);
                }}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 font-semibold"
              >
                <option value={5}>5 Overs (Blitz Turf)</option>
                <option value={8}>8 Overs (Box Cricket Standard)</option>
                <option value={10}>10 Overs (T10 Sprint)</option>
                <option value={12}>12 Overs (Turf Cup)</option>
                <option value={15}>15 Overs (Club Friendly)</option>
                <option value={20}>20 Overs (Standard T20)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Scheduled Date & Time</label>
              <input
                type="datetime-local"
                value={matchDate}
                onChange={e => setMatchDate(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Squad Size Preset</label>
              <div className="flex gap-1.5">
                {[6, 8, 11].map(sz => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setPlayersPerTeam(sz)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border transition ${
                      playersPerTeam === sz
                        ? 'bg-cyan-600 text-white border-cyan-400 shadow-sm'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {sz} v {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 flex flex-col justify-center">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Last Man Standing (LMS)</label>
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={allowLastManStanding}
                  onChange={e => setAllowLastManStanding(e.target.checked)}
                  className="w-4 h-4 accent-cyan-600 rounded"
                />
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Enable solo batsman when 1 wicket left
                </span>
              </label>
            </div>
          </div>

          {/* Toss Details */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
              Toss Results
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Toss Won By</label>
                <select
                  value={tossWonBy}
                  onChange={e => setTossWonBy(Number(e.target.value))}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 font-semibold"
                >
                  <option value={team1Id}>{team1?.name || 'Team 1'}</option>
                  <option value={team2Id}>{team2?.name || 'Team 2'}</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Elected To</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTossDecision('Bat')}
                    className={`py-2.5 rounded-xl font-bold text-xs border transition ${
                      tossDecision === 'Bat'
                        ? 'bg-cyan-600 text-white border-cyan-400 shadow-sm'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    🏏 Bat First
                  </button>
                  <button
                    type="button"
                    onClick={() => setTossDecision('Bowl')}
                    className={`py-2.5 rounded-xl font-bold text-xs border transition ${
                      tossDecision === 'Bowl'
                        ? 'bg-cyan-600 text-white border-cyan-400 shadow-sm'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    ⚾ Bowl First
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Match Umpires & Officials Assignment (Optional: 0, 1, 2, or 3) */}
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4" />
                  <span>Assign Match Umpires (Optional)</span>
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Optionally designate 0, 1, 2, or up to 3 official match referees (1st, 2nd, and 3rd/TV Umpire)
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  Max 3 Officials
                </span>
                <Link
                  href="/admin/umpires"
                  target="_blank"
                  className="text-[11px] text-cyan-600 dark:text-cyan-400 font-semibold hover:underline"
                >
                  + Manage Directory
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Umpire 1 */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <span>1st On-Field Umpire</span>
                  <span className="text-[10px] text-slate-400 font-normal">(Optional)</span>
                </label>
                <select
                  value={firstUmpireId || ''}
                  onChange={e => handleSelectUmpire(1, e.target.value ? Number(e.target.value) : undefined)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 font-semibold"
                >
                  <option value="">(None - Not Assigned)</option>
                  {umpires.map(u => (
                    <option key={u.umpireId} value={u.umpireId} disabled={u.umpireId === secondUmpireId || u.umpireId === thirdUmpireId}>
                      {u.name} {u.umpireId === secondUmpireId || u.umpireId === thirdUmpireId ? '✓ Assigned' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Umpire 2 */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <span>2nd On-Field Umpire</span>
                  <span className="text-[10px] text-slate-400 font-normal">(Optional)</span>
                </label>
                <select
                  value={secondUmpireId || ''}
                  onChange={e => handleSelectUmpire(2, e.target.value ? Number(e.target.value) : undefined)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 font-semibold"
                >
                  <option value="">(None - Not Assigned)</option>
                  {umpires.map(u => (
                    <option key={u.umpireId} value={u.umpireId} disabled={u.umpireId === firstUmpireId || u.umpireId === thirdUmpireId}>
                      {u.name} {u.umpireId === firstUmpireId || u.umpireId === thirdUmpireId ? '✓ Assigned' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Umpire 3 (Third / TV Umpire) */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <span>3rd / TV Umpire</span>
                  <span className="text-[10px] text-slate-400 font-normal">(Optional)</span>
                </label>
                <select
                  value={thirdUmpireId || ''}
                  onChange={e => handleSelectUmpire(3, e.target.value ? Number(e.target.value) : undefined)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 font-semibold"
                >
                  <option value="">(None - Not Assigned)</option>
                  {umpires.map(u => (
                    <option key={u.umpireId} value={u.umpireId} disabled={u.umpireId === firstUmpireId || u.umpireId === secondUmpireId}>
                      {u.name} {u.umpireId === firstUmpireId || u.umpireId === secondUmpireId ? '✓ Assigned' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {umpires.length === 0 && (
              <p className="text-[11px] text-slate-400 italic">
                No umpires registered yet. You can start the match without umpires or register them in the{' '}
                <Link href="/admin/umpires" className="text-cyan-500 underline font-semibold">
                  Umpires Directory
                </Link>.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-black text-base shadow-xl shadow-cyan-500/20 active:scale-[0.99] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Launching Match & Live Scorer...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>Start Match & Launch Scorer Console</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
