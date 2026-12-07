'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { Team, Player } from '../../../types/cricket';
import { cricketApi } from '../../../lib/api';
import { Edit2, Trash2, Shield, Plus, X, Loader2 } from 'lucide-react';

export default function AdminTeamsPage() {
  const { isAdmin, setRole } = useAuth();
  const { toast } = useToast();

  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<number>(1);
  const [loading, setLoading] = useState(true);

  // New Team Form States
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamShort, setNewTeamShort] = useState('');
  const [newTeamLogo, setNewTeamLogo] = useState('🏏');
  const [newTeamColor, setNewTeamColor] = useState('#3b82f6');
  const [isSubmittingTeam, setIsSubmittingTeam] = useState(false);

  // New Player Form States
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerRole, setNewPlayerRole] = useState('Batsman');
  const [newPlayerBatting, setNewPlayerBatting] = useState('Right Handed Bat');
  const [newPlayerBowling, setNewPlayerBowling] = useState('Right Arm Medium');
  const [newPlayerJersey, setNewPlayerJersey] = useState<number | ''>(10);
  const [isCaptain, setIsCaptain] = useState(false);
  const [isWicketKeeper, setIsWicketKeeper] = useState(false);
  const [isSubmittingPlayer, setIsSubmittingPlayer] = useState(false);

  // Edit Team Modal States
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [editTeamName, setEditTeamName] = useState('');
  const [editTeamShort, setEditTeamShort] = useState('');
  const [editTeamLogo, setEditTeamLogo] = useState('🏏');
  const [editTeamColor, setEditTeamColor] = useState('#3b82f6');
  const [isUpdatingTeam, setIsUpdatingTeam] = useState(false);

  // Delete Team Modal States
  const [deletingTeam, setDeletingTeam] = useState<Team | null>(null);
  const [isDeletingTeam, setIsDeletingTeam] = useState(false);

  // Edit Player Modal States
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [editPlayerName, setEditPlayerName] = useState('');
  const [editPlayerRole, setEditPlayerRole] = useState('Batsman');
  const [editPlayerBatting, setEditPlayerBatting] = useState('Right Handed Bat');
  const [editPlayerBowling, setEditPlayerBowling] = useState('Right Arm Medium');
  const [editPlayerJersey, setEditPlayerJersey] = useState<number | ''>(10);
  const [editPlayerCaptain, setEditPlayerCaptain] = useState(false);
  const [editPlayerKeeper, setEditPlayerKeeper] = useState(false);
  const [isUpdatingPlayer, setIsUpdatingPlayer] = useState(false);

  // Delete Player Modal States
  const [deletingPlayer, setDeletingPlayer] = useState<Player | null>(null);
  const [isDeletingPlayer, setIsDeletingPlayer] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const list = await cricketApi.getTeams();
        setTeams(list);
        if (list.length > 0) setSelectedTeamId(list[0].teamId);
      } catch (err: any) {
        toast.error('Failed to load teams', err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [toast]);

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto my-12 bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center space-y-4 shadow-2xl">
        <div className="text-4xl">🔒</div>
        <h2 className="text-xl font-bold text-white">Administrator Access Required</h2>
        <p className="text-xs text-slate-400">Team and Squad management is restricted to Administrators.</p>
        <button
          onClick={() => setRole('Admin')}
          className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs"
        >
          Switch to Admin Role ⚙️
        </button>
      </div>
    );
  }

  const selectedTeam = teams.find(t => t.teamId === selectedTeamId) || teams[0];

  // ==================== 1. CREATE TEAM (Single-Click + Duplicate Guard) ====================
  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingTeam) return;

    const trimmedName = newTeamName.trim();
    const trimmedShort = newTeamShort.trim().toUpperCase();

    if (!trimmedName || !trimmedShort) {
      toast.warning('Validation Warning', 'Please provide both team name and short code.');
      return;
    }

    // Client-side Duplicate Pre-Check
    if (teams.some(t => t.name.toLowerCase() === trimmedName.toLowerCase())) {
      toast.warning('Duplicate Team Name', `A team named "${trimmedName}" already exists.`);
      return;
    }
    if (teams.some(t => t.shortName.toLowerCase() === trimmedShort.toLowerCase())) {
      toast.warning('Duplicate Short Code', `A team with short code "${trimmedShort}" already exists.`);
      return;
    }

    setIsSubmittingTeam(true);
    try {
      const created = await cricketApi.createTeam({
        name: trimmedName,
        shortName: trimmedShort,
        logoUrl: newTeamLogo,
        primaryColor: newTeamColor,
        players: []
      });

      const list = await cricketApi.getTeams();
      setTeams(list);
      setSelectedTeamId(created.teamId);
      setNewTeamName('');
      setNewTeamShort('');

      toast.success('Team Created Successfully', `Team "${trimmedName}" (${trimmedShort}) was created and saved to database.`);
    } catch (err: any) {
      toast.error('Cannot Create Team', err.message || 'An error occurred while creating team.');
    } finally {
      setIsSubmittingTeam(false);
    }
  };

  // ==================== 2. EDIT TEAM (Single-Click + Duplicate Guard) ====================
  const openEditTeamModal = (t: Team) => {
    setEditingTeam(t);
    setEditTeamName(t.name);
    setEditTeamShort(t.shortName);
    setEditTeamLogo(t.logoUrl || '🏏');
    setEditTeamColor(t.primaryColor || '#3b82f6');
  };

  const handleUpdateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeam || isUpdatingTeam) return;

    const trimmedName = editTeamName.trim();
    const trimmedShort = editTeamShort.trim().toUpperCase();

    if (!trimmedName || !trimmedShort) {
      toast.warning('Validation Warning', 'Team name and short code cannot be empty.');
      return;
    }

    // Duplicate check excluding self
    if (teams.some(t => t.teamId !== editingTeam.teamId && t.name.toLowerCase() === trimmedName.toLowerCase())) {
      toast.warning('Duplicate Team Name', `Another team is already using the name "${trimmedName}".`);
      return;
    }
    if (teams.some(t => t.teamId !== editingTeam.teamId && t.shortName.toLowerCase() === trimmedShort.toLowerCase())) {
      toast.warning('Duplicate Short Code', `Another team is already using the short code "${trimmedShort}".`);
      return;
    }

    setIsUpdatingTeam(true);
    try {
      await cricketApi.updateTeam(editingTeam.teamId, {
        name: trimmedName,
        shortName: trimmedShort,
        logoUrl: editTeamLogo,
        primaryColor: editTeamColor,
      });

      const list = await cricketApi.getTeams();
      setTeams(list);
      setEditingTeam(null);
      toast.success('Team Updated', `Team details for "${trimmedName}" saved successfully.`);
    } catch (err: any) {
      toast.error('Update Failed', err.message || 'Could not update team.');
    } finally {
      setIsUpdatingTeam(false);
    }
  };

  // ==================== 3. DELETE TEAM (Cascade + Clean Confirmation) ====================
  const handleDeleteTeam = async () => {
    if (!deletingTeam || isDeletingTeam) return;

    const teamToDelete = deletingTeam;
    setIsDeletingTeam(true);
    try {
      await cricketApi.deleteTeam(teamToDelete.teamId);
      
      // Immediately remove from UI state
      setTeams(prev => {
        const remaining = prev.filter(t => t.teamId !== teamToDelete.teamId);
        if (selectedTeamId === teamToDelete.teamId) {
          setSelectedTeamId(remaining.length > 0 ? remaining[0].teamId : 0);
        }
        return remaining;
      });

      toast.success('Team Deleted', `Team "${teamToDelete.name}" and associated roster removed.`);
      setDeletingTeam(null);
    } catch (err: any) {
      toast.error('Delete Failed', err.message || 'Could not delete team.');
    } finally {
      setIsDeletingTeam(false);
    }
  };

  // ==================== 4. ADD PLAYER (Single-Click + Duplicate Guard) ====================
  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam || isSubmittingPlayer) return;

    const trimmedName = newPlayerName.trim();
    if (!trimmedName) {
      toast.warning('Player Name Required', 'Please enter a valid player name.');
      return;
    }

    // Duplicate check within selected team
    if (selectedTeam.players.some(p => p.name.toLowerCase() === trimmedName.toLowerCase())) {
      toast.warning('Duplicate Player', `Player "${trimmedName}" is already registered in "${selectedTeam.name}".`);
      return;
    }

    setIsSubmittingPlayer(true);
    try {
      await cricketApi.createPlayer({
        name: trimmedName,
        playerRole: newPlayerRole,
        battingStyle: newPlayerBatting,
        bowlingStyle: newPlayerBowling,
        jerseyNo: typeof newPlayerJersey === 'number' ? newPlayerJersey : undefined,
        isCaptain,
        isWicketKeeper,
        teamId: selectedTeam.teamId
      });

      const list = await cricketApi.getTeams();
      setTeams(list);
      setNewPlayerName('');
      setIsCaptain(false);
      setIsWicketKeeper(false);

      toast.success('Player Registered', `${trimmedName} added to ${selectedTeam.name} squad.`);
    } catch (err: any) {
      toast.error('Cannot Add Player', err.message || 'Failed to register player.');
    } finally {
      setIsSubmittingPlayer(false);
    }
  };

  // ==================== 5. EDIT PLAYER ====================
  const openEditPlayerModal = (p: Player) => {
    setEditingPlayer(p);
    setEditPlayerName(p.name);
    setEditPlayerRole(p.playerRole || 'Batsman');
    setEditPlayerBatting(p.battingStyle || 'Right Handed Bat');
    setEditPlayerBowling(p.bowlingStyle || 'Right Arm Medium');
    setEditPlayerJersey(p.jerseyNo ?? '');
    setEditPlayerCaptain(!!p.isCaptain);
    setEditPlayerKeeper(!!p.isWicketKeeper);
  };

  const handleUpdatePlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlayer || isUpdatingPlayer) return;

    const trimmedName = editPlayerName.trim();
    if (!trimmedName) {
      toast.warning('Player Name Required', 'Please provide a valid player name.');
      return;
    }

    setIsUpdatingPlayer(true);
    try {
      await cricketApi.updatePlayer(editingPlayer.playerId, {
        name: trimmedName,
        playerRole: editPlayerRole,
        battingStyle: editPlayerBatting,
        bowlingStyle: editPlayerBowling,
        jerseyNo: typeof editPlayerJersey === 'number' ? editPlayerJersey : undefined,
        isCaptain: editPlayerCaptain,
        isWicketKeeper: editPlayerKeeper
      });

      const list = await cricketApi.getTeams();
      setTeams(list);
      setEditingPlayer(null);
      toast.success('Player Updated', `Updated details for ${trimmedName} saved to database.`);
    } catch (err: any) {
      toast.error('Update Failed', err.message || 'Could not update player.');
    } finally {
      setIsUpdatingPlayer(false);
    }
  };

  // ==================== 6. DELETE PLAYER ====================
  const handleDeletePlayer = async () => {
    if (!deletingPlayer || isDeletingPlayer) return;

    const playerToDelete = deletingPlayer;
    setIsDeletingPlayer(true);
    try {
      await cricketApi.deletePlayer(playerToDelete.playerId);

      // Immediately remove from UI state
      setTeams(prev => prev.map(t => ({
        ...t,
        players: t.players.filter(p => p.playerId !== playerToDelete.playerId)
      })));

      toast.success('Player Deleted', `Player "${playerToDelete.name}" removed from squad.`);
      setDeletingPlayer(null);
    } catch (err: any) {
      toast.error('Delete Failed', err.message || 'Could not delete player.');
    } finally {
      setIsDeletingPlayer(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link href="/admin" className="text-xs text-slate-500 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors">
            ← Back to Admin Command Center
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1 flex items-center gap-2">
            <span>Team & Squad Builder</span>
            <Shield className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Create, edit, remove teams and manage squads with permanent SQL database persistence.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-50 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-500/30">
            SQL Server Persistent
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Teams List & Creator Column */}
        <div className="space-y-4">
          {/* Create Team Card */}
          <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-4 shadow-sm">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-200 flex items-center gap-2">
              <Plus className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Create New Team</span>
            </h3>

            <form onSubmit={handleCreateTeam} className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Team Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. Pune Panthers"
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  disabled={isSubmittingTeam}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:border-cyan-500 focus:outline-none transition-colors"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Short Code</label>
                  <input
                    type="text"
                    placeholder="e.g. PP"
                    maxLength={4}
                    value={newTeamShort}
                    onChange={(e) => setNewTeamShort(e.target.value)}
                    disabled={isSubmittingTeam}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white placeholder-slate-400 uppercase focus:border-cyan-500 focus:outline-none transition-colors"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Logo Icon</label>
                  <select
                    value={newTeamLogo}
                    onChange={(e) => setNewTeamLogo(e.target.value)}
                    disabled={isSubmittingTeam}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700/80 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="🏏">🏏 Cricket</option>
                    <option value="🦁">🦁 Lion</option>
                    <option value="⚡">⚡ Thunder</option>
                    <option value="🦅">🦅 Eagle</option>
                    <option value="🐯">🐯 Tiger</option>
                    <option value="🔥">🔥 Flame</option>
                    <option value="⚔️">⚔️ Warriors</option>
                    <option value="👑">👑 Kings</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Primary Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={newTeamColor}
                    onChange={(e) => setNewTeamColor(e.target.value)}
                    disabled={isSubmittingTeam}
                    className="w-10 h-8 rounded-lg bg-transparent cursor-pointer border border-slate-700"
                  />
                  <span className="text-xs font-mono text-slate-300">{newTeamColor}</span>
                </div>
              </div>

              {/* Single Click Button with In-Flight Lock */}
              <button
                type="submit"
                disabled={isSubmittingTeam}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {isSubmittingTeam ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating Team...</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>Add Team</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Registered Teams List */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
              Registered Teams ({teams.length})
            </h4>

            {teams.length === 0 && !loading && (
              <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800 text-center text-xs text-slate-500">
                No teams registered yet. Use form above to add your first team!
              </div>
            )}

            {teams.map((t) => (
              <div
                key={t.teamId}
                className={`w-full group p-3 rounded-2xl border transition-all flex items-center justify-between gap-2 ${
                  selectedTeamId === t.teamId
                    ? 'bg-cyan-950/40 border-cyan-500/80 text-white shadow-lg shadow-cyan-950/20'
                    : 'bg-slate-900/60 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                }`}
              >
                {/* Select team trigger */}
                <button
                  onClick={() => setSelectedTeamId(t.teamId)}
                  className="flex-1 flex items-center gap-2.5 text-left min-w-0"
                >
                  <span className="text-xl shrink-0">{t.logoUrl || '🏏'}</span>
                  <div className="min-w-0">
                    <div className="font-bold text-xs truncate flex items-center gap-1.5">
                      <span>{t.name}</span>
                      <span className="text-[10px] text-cyan-400 font-mono">[{t.shortName}]</span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {t.players?.length || 0} Players
                    </div>
                  </div>
                </button>

                {/* Team Actions: Edit & Delete */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => openEditTeamModal(t)}
                    title="Edit Team"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setDeletingTeam(t)}
                    title="Delete Team"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Selected Team Squad Builder Column */}
        <div className="md:col-span-2 space-y-5">
          {selectedTeam ? (
            <>
              {/* Selected Team Header Banner */}
              <div 
                className="rounded-3xl p-5 border border-slate-800 flex items-center justify-between relative overflow-hidden"
                style={{
                  background: `linear-gradient(135deg, rgba(15,23,42,0.95) 0%, rgba(30,41,59,0.95) 100%)`
                }}
              >
                <div 
                  className="absolute left-0 top-0 bottom-0 w-2"
                  style={{ backgroundColor: selectedTeam.primaryColor || '#3b82f6' }}
                />

                <div className="flex items-center gap-3.5 pl-2">
                  <span className="text-3xl">{selectedTeam.logoUrl || '🏏'}</span>
                  <div>
                    <h2 className="text-lg font-black text-white flex items-center gap-2">
                      <span>{selectedTeam.name}</span>
                      <span className="text-xs px-2 py-0.5 rounded-md bg-white/10 text-cyan-300 font-mono">
                        {selectedTeam.shortName}
                      </span>
                    </h2>
                    <p className="text-xs text-slate-400">
                      Roster: {selectedTeam.players?.length || 0} Players registered
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEditTeamModal(selectedTeam)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 flex items-center gap-1.5 transition-colors"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit Team</span>
                  </button>
                  <button
                    onClick={() => setDeletingTeam(selectedTeam)}
                    className="px-3 py-1.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 text-xs font-semibold text-rose-300 border border-rose-800/60 flex items-center gap-1.5 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              {/* Add Player to Selected Team Form */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
                <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  <span>Add Player to</span>
                  <span className="text-white">{selectedTeam.name}</span>
                </h3>

                <form onSubmit={handleAddPlayer} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Player Full Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Jasprit Bumrah"
                        value={newPlayerName}
                        onChange={(e) => setNewPlayerName(e.target.value)}
                        disabled={isSubmittingPlayer}
                        className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Playing Role</label>
                      <select
                        value={newPlayerRole}
                        onChange={(e) => setNewPlayerRole(e.target.value)}
                        disabled={isSubmittingPlayer}
                        className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                      >
                        <option value="Batsman">Batsman</option>
                        <option value="Bowler">Bowler</option>
                        <option value="All-Rounder">All-Rounder</option>
                        <option value="Wicket-Keeper">Wicket-Keeper</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Jersey Number</label>
                      <input
                        type="number"
                        placeholder="e.g. 18"
                        value={newPlayerJersey}
                        onChange={(e) => setNewPlayerJersey(e.target.value ? Number(e.target.value) : '')}
                        disabled={isSubmittingPlayer}
                        className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-2.5 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Batting Style</label>
                      <select
                        value={newPlayerBatting}
                        onChange={(e) => setNewPlayerBatting(e.target.value)}
                        disabled={isSubmittingPlayer}
                        className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                      >
                        <option value="Right Handed Bat">Right Handed Bat</option>
                        <option value="Left Handed Bat">Left Handed Bat</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">Bowling Style</label>
                      <select
                        value={newPlayerBowling}
                        onChange={(e) => setNewPlayerBowling(e.target.value)}
                        disabled={isSubmittingPlayer}
                        className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                      >
                        <option value="Right Arm Fast">Right Arm Fast</option>
                        <option value="Right Arm Medium">Right Arm Medium</option>
                        <option value="Right Arm Offbreak">Right Arm Offbreak</option>
                        <option value="Right Arm Legbreak">Right Arm Legbreak</option>
                        <option value="Left Arm Fast">Left Arm Fast</option>
                        <option value="Left Arm Orthodox">Left Arm Orthodox</option>
                        <option value="None">None (Pure Batsman)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 pt-1 text-xs text-slate-300">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isCaptain}
                        onChange={(e) => setIsCaptain(e.target.checked)}
                        disabled={isSubmittingPlayer}
                        className="rounded border-slate-700 text-amber-500 focus:ring-amber-500 w-4 h-4 bg-slate-950"
                      />
                      <span className="font-semibold text-amber-400">Team Captain (C)</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isWicketKeeper}
                        onChange={(e) => setIsWicketKeeper(e.target.checked)}
                        disabled={isSubmittingPlayer}
                        className="rounded border-slate-700 text-cyan-500 focus:ring-cyan-500 w-4 h-4 bg-slate-950"
                      />
                      <span className="font-semibold text-cyan-400">Wicket-Keeper (WK)</span>
                    </label>
                  </div>

                  {/* Single-Click Disabled Button */}
                  <button
                    type="submit"
                    disabled={isSubmittingPlayer}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 font-bold text-xs shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    {isSubmittingPlayer ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Registering Player...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Register Player to Squad</span>
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* Player Roster Grid */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300">
                    Squad List ({selectedTeam.players?.length || 0} Players)
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Click edit/remove to adjust squad
                  </span>
                </div>

                {(!selectedTeam.players || selectedTeam.players.length === 0) ? (
                  <div className="p-8 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-2xl">
                    No players registered in {selectedTeam.name} yet. Add players using the form above!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedTeam.players.map((p) => (
                      <div
                        key={p.playerId}
                        className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 hover:border-slate-700 text-xs flex justify-between items-center gap-2 group transition-all"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-white flex items-center gap-1.5 flex-wrap">
                            <span className="truncate">{p.name}</span>
                            {p.isCaptain && (
                              <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 font-black px-1.5 py-0.2 rounded text-[10px]">
                                (C)
                              </span>
                            )}
                            {p.isWicketKeeper && (
                              <span className="bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 font-black px-1.5 py-0.2 rounded text-[10px]">
                                (WK)
                              </span>
                            )}
                          </div>
                          <div className="text-slate-400 text-[11px] mt-0.5">
                            {p.playerRole} • {p.battingStyle}
                          </div>
                          {p.bowlingStyle && p.bowlingStyle !== 'None' && (
                            <div className="text-slate-500 text-[10px]">
                              {p.bowlingStyle}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {p.jerseyNo !== undefined && p.jerseyNo !== null && (
                            <span className="font-mono font-bold text-xs text-slate-400 bg-slate-900 px-2 py-0.5 rounded-lg border border-slate-800">
                              #{p.jerseyNo}
                            </span>
                          )}

                          {/* Player Edit & Delete Actions */}
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => openEditPlayerModal(p)}
                              title="Edit Player"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setDeletingPlayer(p)}
                              title="Delete Player"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="p-12 text-center text-slate-500 bg-slate-900/60 rounded-3xl border border-slate-800">
              Please select or create a team to start building the squad.
            </div>
          )}
        </div>
      </div>

      {/* ==================== EDIT TEAM MODAL ==================== */}
      {editingTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
            <button
              onClick={() => !isUpdatingTeam && setEditingTeam(null)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Edit2 className="w-5 h-5 text-cyan-400" />
              <span>Edit Team</span>
            </h3>

            <form onSubmit={handleUpdateTeam} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Team Name</label>
                <input
                  type="text"
                  value={editTeamName}
                  onChange={(e) => setEditTeamName(e.target.value)}
                  disabled={isUpdatingTeam}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Short Code</label>
                  <input
                    type="text"
                    value={editTeamShort}
                    onChange={(e) => setEditTeamShort(e.target.value)}
                    disabled={isUpdatingTeam}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-white uppercase focus:border-cyan-500 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Logo Icon</label>
                  <select
                    value={editTeamLogo}
                    onChange={(e) => setEditTeamLogo(e.target.value)}
                    disabled={isUpdatingTeam}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="🏏">🏏 Cricket</option>
                    <option value="🦁">🦁 Lion</option>
                    <option value="⚡">⚡ Thunder</option>
                    <option value="🦅">🦅 Eagle</option>
                    <option value="🐯">🐯 Tiger</option>
                    <option value="🔥">🔥 Flame</option>
                    <option value="⚔️">⚔️ Warriors</option>
                    <option value="👑">👑 Kings</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Primary Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={editTeamColor}
                    onChange={(e) => setEditTeamColor(e.target.value)}
                    disabled={isUpdatingTeam}
                    className="w-10 h-8 rounded-lg bg-transparent cursor-pointer border border-slate-700"
                  />
                  <span className="text-xs font-mono text-slate-300">{editTeamColor}</span>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTeam(null)}
                  disabled={isUpdatingTeam}
                  className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingTeam}
                  className="flex-1 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isUpdatingTeam ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== DELETE TEAM MODAL ==================== */}
      {deletingTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-rose-400 flex items-center gap-2">
              <Trash2 className="w-5 h-5" />
              <span>Confirm Team Deletion</span>
            </h3>

            <p className="text-xs text-slate-300 leading-relaxed">
              Are you sure you want to permanently delete <strong className="text-white">{deletingTeam.name}</strong> ({deletingTeam.shortName})?
            </p>
            <p className="text-[11px] text-rose-400/90 bg-rose-950/30 border border-rose-800/40 p-2.5 rounded-xl">
              ⚠️ Warning: All registered players in this team squad will also be removed permanently from the database.
            </p>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingTeam(null)}
                disabled={isDeletingTeam}
                className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteTeam}
                disabled={isDeletingTeam}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isDeletingTeam ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Yes, Delete Team</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== EDIT PLAYER MODAL ==================== */}
      {editingPlayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
            <button
              onClick={() => !isUpdatingPlayer && setEditingPlayer(null)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Edit2 className="w-5 h-5 text-cyan-400" />
              <span>Edit Player Details</span>
            </h3>

            <form onSubmit={handleUpdatePlayer} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Player Full Name</label>
                <input
                  type="text"
                  value={editPlayerName}
                  onChange={(e) => setEditPlayerName(e.target.value)}
                  disabled={isUpdatingPlayer}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Role</label>
                  <select
                    value={editPlayerRole}
                    onChange={(e) => setEditPlayerRole(e.target.value)}
                    disabled={isUpdatingPlayer}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="Batsman">Batsman</option>
                    <option value="Bowler">Bowler</option>
                    <option value="All-Rounder">All-Rounder</option>
                    <option value="Wicket-Keeper">Wicket-Keeper</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Jersey Number</label>
                  <input
                    type="number"
                    value={editPlayerJersey}
                    onChange={(e) => setEditPlayerJersey(e.target.value ? Number(e.target.value) : '')}
                    disabled={isUpdatingPlayer}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Batting Style</label>
                  <select
                    value={editPlayerBatting}
                    onChange={(e) => setEditPlayerBatting(e.target.value)}
                    disabled={isUpdatingPlayer}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="Right Handed Bat">Right Handed Bat</option>
                    <option value="Left Handed Bat">Left Handed Bat</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Bowling Style</label>
                  <select
                    value={editPlayerBowling}
                    onChange={(e) => setEditPlayerBowling(e.target.value)}
                    disabled={isUpdatingPlayer}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="Right Arm Fast">Right Arm Fast</option>
                    <option value="Right Arm Medium">Right Arm Medium</option>
                    <option value="Right Arm Offbreak">Right Arm Offbreak</option>
                    <option value="Right Arm Legbreak">Right Arm Legbreak</option>
                    <option value="Left Arm Fast">Left Arm Fast</option>
                    <option value="Left Arm Orthodox">Left Arm Orthodox</option>
                    <option value="None">None</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-6 pt-1 text-xs text-slate-300">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editPlayerCaptain}
                    onChange={(e) => setEditPlayerCaptain(e.target.checked)}
                    disabled={isUpdatingPlayer}
                    className="rounded border-slate-700 text-amber-500 focus:ring-amber-500 w-4 h-4 bg-slate-950"
                  />
                  <span className="font-semibold text-amber-400">Captain (C)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editPlayerKeeper}
                    onChange={(e) => setEditPlayerKeeper(e.target.checked)}
                    disabled={isUpdatingPlayer}
                    className="rounded border-slate-700 text-cyan-500 focus:ring-cyan-500 w-4 h-4 bg-slate-950"
                  />
                  <span className="font-semibold text-cyan-400">Wicket-Keeper (WK)</span>
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPlayer(null)}
                  disabled={isUpdatingPlayer}
                  className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingPlayer}
                  className="flex-1 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isUpdatingPlayer ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Player</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== DELETE PLAYER MODAL ==================== */}
      {deletingPlayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-rose-400 flex items-center gap-2">
              <Trash2 className="w-5 h-5" />
              <span>Confirm Player Deletion</span>
            </h3>

            <p className="text-xs text-slate-300 leading-relaxed">
              Are you sure you want to remove <strong className="text-white">{deletingPlayer.name}</strong> from the squad and database?
            </p>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingPlayer(null)}
                disabled={isDeletingPlayer}
                className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeletePlayer}
                disabled={isDeletingPlayer}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isDeletingPlayer ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Removing...</span>
                  </>
                ) : (
                  <span>Yes, Remove Player</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
