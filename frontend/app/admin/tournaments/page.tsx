'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { Tournament, PointsTableItem, Team } from '../../../types/cricket';
import { cricketApi } from '../../../lib/api';
import { Trophy, Plus, Loader2, Save, Trash2, ArrowLeft, RefreshCw } from 'lucide-react';

export default function AdminTournamentsPage() {
  const { isAdmin, setRole } = useAuth();
  const { toast } = useToast();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState<number>(1);
  const [pointsTable, setPointsTable] = useState<PointsTableItem[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [isSavingPoints, setIsSavingPoints] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // New Tournament Form
  const [newTourneyName, setNewTourneyName] = useState('');
  const [newTourneyFormat, setNewTourneyFormat] = useState('T20 League');

  useEffect(() => {
    async function load() {
      try {
        const [tourneyList, teamList] = await Promise.all([
          cricketApi.getTournaments(),
          cricketApi.getTeams()
        ]);
        setTournaments(tourneyList);
        setTeams(teamList);

        if (tourneyList.length > 0) {
          const currentId = tourneyList[0].tournamentId;
          setSelectedTournamentId(currentId);
          const pts = await cricketApi.getPointsTable(currentId);
          setPointsTable(pts);
        }
      } catch (err: any) {
        toast.error('Error loading tournaments', err.message);
      }
    }
    load();
  }, [toast]);

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto my-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center space-y-4 shadow-sm text-slate-900 dark:text-slate-100">
        <div className="text-4xl">🔒</div>
        <h2 className="text-xl font-bold">Administrator Access Required</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">Tournament management is restricted to Administrators.</p>
        <button
          onClick={() => setRole('Admin')}
          className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs"
        >
          Switch to Admin Role ⚙️
        </button>
      </div>
    );
  }

  const handleSelectTournament = async (tournamentId: number) => {
    setSelectedTournamentId(tournamentId);
    try {
      const pts = await cricketApi.getPointsTable(tournamentId);
      setPointsTable(pts);
    } catch (err: any) {
      toast.error('Load Error', 'Could not load points table for this tournament.');
    }
  };

  const handleCreateTournament = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCreating) return;

    const trimmedName = newTourneyName.trim();
    if (!trimmedName) {
      toast.warning('Name Required', 'Please provide a valid tournament name.');
      return;
    }

    if (tournaments.some(t => t.name.toLowerCase() === trimmedName.toLowerCase())) {
      toast.warning('Duplicate Tournament', `A tournament with name "${trimmedName}" already exists.`);
      return;
    }

    setIsCreating(true);
    try {
      const created = await cricketApi.createTournament({
        name: trimmedName,
        format: newTourneyFormat,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString()
      });

      const list = await cricketApi.getTournaments();
      setTournaments(list);
      setSelectedTournamentId(created.tournamentId);
      setNewTourneyName('');

      // Load initialized standings for the new tournament
      const pts = await cricketApi.getPointsTable(created.tournamentId);
      setPointsTable(pts);

      toast.success('Tournament Created', `League "${trimmedName}" created and persisted to SQL database.`);
    } catch (err: any) {
      toast.error('Failed to Create', err.message || 'Error occurred while creating tournament.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteTournament = async (tournamentId: number, name: string) => {
    if (!confirm(`Are you sure you want to delete tournament "${name}"? This action cannot be undone.`)) {
      return;
    }

    setIsDeleting(true);
    try {
      await cricketApi.deleteTournament(tournamentId);
      const list = await cricketApi.getTournaments();
      setTournaments(list);

      if (list.length > 0) {
        setSelectedTournamentId(list[0].tournamentId);
        const pts = await cricketApi.getPointsTable(list[0].tournamentId);
        setPointsTable(pts);
      } else {
        setPointsTable([]);
      }

      toast.success('Tournament Deleted', `Tournament "${name}" removed from database.`);
    } catch (err: any) {
      toast.error('Delete Failed', err.message || 'Could not delete tournament.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleUpdatePoints = (teamId: number, field: keyof PointsTableItem, value: number) => {
    setPointsTable(prev => prev.map(item => {
      if (item.teamId === teamId) {
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const handleSavePoints = async () => {
    if (isSavingPoints || pointsTable.length === 0) return;
    setIsSavingPoints(true);
    try {
      const updated = await cricketApi.updatePointsTable(selectedTournamentId, pointsTable);
      setPointsTable(updated);
      toast.success('Points Table Saved', 'Standings and Net Run Rate successfully persisted to SQL Server.');
    } catch (err: any) {
      toast.error('Save Failed', err.message || 'Error saving points table to database.');
    } finally {
      setIsSavingPoints(false);
    }
  };

  const handleInitializeTeams = async () => {
    if (teams.length === 0) {
      toast.warning('No Teams Found', 'Create teams in the Teams manager first.');
      return;
    }

    const items: PointsTableItem[] = teams.map(t => ({
      tournamentId: selectedTournamentId,
      teamId: t.teamId,
      teamName: t.name,
      teamShortName: t.shortName,
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      noResult: 0,
      points: 0,
      netRunRate: 0.0
    }));

    setPointsTable(items);
    await cricketApi.updatePointsTable(selectedTournamentId, items);
    toast.success('Teams Added', `Added ${teams.length} registered teams to this tournament standings.`);
  };

  const currentTourney = tournaments.find(t => t.tournamentId === selectedTournamentId);

  return (
    <div className="max-w-6xl mx-auto space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <Link
            href="/admin"
            className="text-xs text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Admin Command Center</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black mt-1 flex items-center gap-2">
            <span>Tournament & Standings Manager</span>
            <Trophy className="w-6 h-6 text-amber-500" />
          </h1>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
          SQL Database Connected
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Create Tournament & Active Leagues List */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-4 shadow-sm">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Create Tournament</span>
          </h3>

          <form onSubmit={handleCreateTournament} className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                Tournament Name
              </label>
              <input
                type="text"
                placeholder="e.g. Monsoon Turf Cup 2026"
                value={newTourneyName}
                onChange={(e) => setNewTourneyName(e.target.value)}
                disabled={isCreating}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                Format
              </label>
              <select
                value={newTourneyFormat}
                onChange={(e) => setNewTourneyFormat(e.target.value)}
                disabled={isCreating}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              >
                <option value="T20 League">T20 League</option>
                <option value="Knockout Cup">Knockout Cup</option>
                <option value="Box Cricket Championship">Box Cricket Championship</option>
                <option value="Turf Super Series">Turf Super Series</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={isCreating}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 transition"
            >
              {isCreating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creating & Persisting...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Create Tournament</span>
                </>
              )}
            </button>
          </form>

          {/* Active Leagues List */}
          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Active Leagues ({tournaments.length})
            </h4>
            <div className="space-y-1.5 max-h-72 overflow-y-auto no-scrollbar">
              {tournaments.map((t) => {
                const isSelected = selectedTournamentId === t.tournamentId;
                return (
                  <div
                    key={t.tournamentId}
                    className={`flex items-center justify-between p-2.5 rounded-xl border text-xs transition-all ${
                      isSelected
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 font-bold text-emerald-800 dark:text-emerald-300'
                        : 'bg-slate-50 dark:bg-slate-950/60 hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <button
                      onClick={() => handleSelectTournament(t.tournamentId)}
                      className="flex-1 text-left truncate flex items-center gap-2"
                    >
                      <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="truncate">{t.name}</span>
                    </button>

                    {tournaments.length > 1 && (
                      <button
                        onClick={() => handleDeleteTournament(t.tournamentId, t.name)}
                        disabled={isDeleting}
                        className="p-1 hover:text-rose-600 text-slate-400 transition"
                        title="Delete Tournament"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Live Editable Points Table Editor */}
        <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Trophy className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Standings: {currentTourney?.name || 'Tournament'}</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Format: {currentTourney?.format || 'T20 League'} • Changes save directly to SQL Server
              </p>
            </div>

            {pointsTable.length === 0 && (
              <button
                onClick={handleInitializeTeams}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Populate Registered Teams</span>
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            {pointsTable.length > 0 ? (
              <table className="w-full text-left text-xs">
                <thead className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Team</th>
                    <th className="py-2.5 px-2 text-center">P</th>
                    <th className="py-2.5 px-2 text-center">W</th>
                    <th className="py-2.5 px-2 text-center">L</th>
                    <th className="py-2.5 px-2 text-center font-bold text-slate-900 dark:text-white">PTS</th>
                    <th className="py-2.5 px-3 text-right">NRR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {pointsTable.map((pt) => (
                    <tr key={pt.teamId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                      <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                        {pt.teamName} <span className="font-normal text-slate-500">({pt.teamShortName})</span>
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <input
                          type="number"
                          value={pt.played}
                          onChange={(e) => handleUpdatePoints(pt.teamId, 'played', Number(e.target.value))}
                          className="w-12 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-1.5 py-1 text-center font-mono text-slate-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <input
                          type="number"
                          value={pt.won}
                          onChange={(e) => handleUpdatePoints(pt.teamId, 'won', Number(e.target.value))}
                          className="w-12 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-1.5 py-1 text-center font-mono text-emerald-600 dark:text-emerald-400 font-bold"
                        />
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <input
                          type="number"
                          value={pt.lost}
                          onChange={(e) => handleUpdatePoints(pt.teamId, 'lost', Number(e.target.value))}
                          className="w-12 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-1.5 py-1 text-center font-mono text-rose-600 dark:text-rose-400 font-bold"
                        />
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <input
                          type="number"
                          value={pt.points}
                          onChange={(e) => handleUpdatePoints(pt.teamId, 'points', Number(e.target.value))}
                          className="w-12 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-1.5 py-1 text-center font-mono font-black text-slate-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <input
                          type="number"
                          step="0.01"
                          value={pt.netRunRate}
                          onChange={(e) => handleUpdatePoints(pt.teamId, 'netRunRate', parseFloat(e.target.value) || 0)}
                          className="w-20 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-right font-mono text-cyan-600 dark:text-cyan-400 font-semibold"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="py-12 text-center space-y-3">
                <Trophy className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No teams added to this tournament yet.
                </p>
                <button
                  onClick={handleInitializeTeams}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm transition"
                >
                  Populate All Registered Teams
                </button>
              </div>
            )}
          </div>

          {pointsTable.length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center flex-wrap gap-3">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                P = Played • W = Won • L = Lost • PTS = Points • NRR = Net Run Rate
              </span>
              <button
                onClick={handleSavePoints}
                disabled={isSavingPoints}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 disabled:opacity-50 transition"
              >
                {isSavingPoints ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving to Database...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Points Table to Database</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
