'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Tournament, PointsTableItem, CricketMatch } from '../../types/cricket';
import { cricketApi } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { Trophy, Calendar, Award, BarChart3, ChevronRight, Activity } from 'lucide-react';

type TourneyTab = 'standings' | 'leaderboards' | 'fixtures';

export default function TournamentsPage() {
  const { isAdmin } = useAuth();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [pointsTable, setPointsTable] = useState<PointsTableItem[]>([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<TourneyTab>('standings');
  const [matches, setMatches] = useState<CricketMatch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [list, matchList] = await Promise.all([
          cricketApi.getTournaments(),
          cricketApi.getMatches().catch(() => [])
        ]);
        setTournaments(list);
        setMatches(matchList);
        if (list.length > 0) {
          setSelectedTournamentId(list[0].tournamentId);
          const pts = await cricketApi.getPointsTable(list[0].tournamentId);
          setPointsTable(pts);
        }
      } catch (err) {
        console.error('Error loading tournaments hub:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSelectTournament = async (id: number) => {
    setSelectedTournamentId(id);
    try {
      const pts = await cricketApi.getPointsTable(id);
      setPointsTable(pts);
    } catch (e) {
      console.error(e);
    }
  };

  // Top run scorers demo stats
  const orangeCapLeaders = [
    { rank: 1, name: 'Rohit Verma', team: 'Mumbai Titans', runs: 245, matches: 3, sr: 168.4, fours: 24, sixes: 12 },
    { rank: 2, name: 'Virat Kohli', team: 'Bangalore Blasters', runs: 218, matches: 3, sr: 154.2, fours: 20, sixes: 8 },
    { rank: 3, name: 'Suraj Yadav', team: 'Mumbai Titans', runs: 186, matches: 3, sr: 182.5, fours: 18, sixes: 11 },
    { rank: 4, name: 'Faf Duplessis', team: 'Bangalore Blasters', runs: 142, matches: 3, sr: 138.0, fours: 14, sixes: 5 },
  ];

  // Top wicket takers demo stats
  const purpleCapLeaders = [
    { rank: 1, name: 'Jasprit Bumrah', team: 'Mumbai Titans', wickets: 8, matches: 3, econ: 5.40, best: '4/12' },
    { rank: 2, name: 'Mohammed Siraj', team: 'Bangalore Blasters', wickets: 7, matches: 3, econ: 6.85, best: '3/18' },
    { rank: 3, name: 'Harshal Patel', team: 'Bangalore Blasters', wickets: 6, matches: 3, econ: 7.20, best: '3/24' },
    { rank: 4, name: 'Varun Chakra', team: 'Mumbai Titans', wickets: 5, matches: 3, econ: 6.10, best: '2/15' },
  ];

  const currentTourney = tournaments.find(t => t.tournamentId === selectedTournamentId);
  const tourneyMatches = matches.filter(m => !m.tournamentId || m.tournamentId === selectedTournamentId);

  return (
    <div className="max-w-5xl mx-auto space-y-6 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <span>Tournaments & League Hub</span>
            <Trophy className="w-6 h-6 text-amber-500" />
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Official points standings, Net Run Rate (NRR), and tournament leaderboards.
          </p>
        </div>

        {isAdmin && (
          <Link
            href="/admin/tournaments"
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-sm transition-all flex items-center gap-1.5"
          >
            <span>⚙️</span>
            <span>Admin Standings Editor</span>
          </Link>
        )}
      </div>

      {/* Tournament Selector */}
      {tournaments.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
          {tournaments.map((t) => (
            <button
              key={t.tournamentId}
              onClick={() => handleSelectTournament(t.tournamentId)}
              className={`px-4 py-2 rounded-xl font-bold text-xs sm:text-sm transition-all shrink-0 flex items-center gap-2 ${
                selectedTournamentId === t.tournamentId
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              <span>{t.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Feature Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto no-scrollbar">
        {[
          { id: 'standings', label: '📊 Points Table' },
          { id: 'leaderboards', label: '🎖️ Leaderboards' },
          { id: 'fixtures', label: '📅 Match Fixtures' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as TourneyTab)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all ${
              activeTab === tab.id
                ? 'bg-slate-100 dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 border border-slate-200 dark:border-slate-700'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: POINTS TABLE */}
      {activeTab === 'standings' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
          <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center text-xs">
            <div>
              <h3 className="font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                {currentTourney?.name || 'Tournament'} Standings
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Format: {currentTourney?.format || 'T20 League'}
              </p>
            </div>
            <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px] bg-slate-200/60 dark:bg-slate-800 px-2 py-0.5 rounded-full">
              Top 2 Qualify
            </span>
          </div>

          <div className="overflow-x-auto no-scrollbar">
            {pointsTable.length > 0 ? (
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/40 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4 sm:px-5">Pos</th>
                    <th className="py-3 px-4">Team</th>
                    <th className="py-3 px-2 sm:px-3 text-center font-mono">P</th>
                    <th className="py-3 px-2 sm:px-3 text-center font-mono">W</th>
                    <th className="py-3 px-2 sm:px-3 text-center font-mono">L</th>
                    <th className="py-3 px-2 sm:px-3 text-center font-mono">T</th>
                    <th className="py-3 px-3 sm:px-4 text-center font-mono font-bold text-slate-900 dark:text-white">PTS</th>
                    <th className="py-3 px-4 sm:px-5 text-right font-mono font-semibold text-cyan-600 dark:text-cyan-400">NRR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {pointsTable.map((item, idx) => (
                    <tr
                      key={item.teamId}
                      className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                        idx < 2 ? 'bg-emerald-50/40 dark:bg-emerald-950/15' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4 sm:px-5 font-bold font-mono text-slate-500 dark:text-slate-400">
                        <span className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] ${
                          idx === 0
                            ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 font-black'
                            : idx === 1
                            ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                            : 'text-slate-500'
                        }`}>
                          {idx + 1}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        <span>{item.teamName}</span>
                        <span className="text-xs text-slate-500 font-normal">({item.teamShortName})</span>
                        {idx < 2 && (
                          <span className="text-[9px] uppercase font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 px-1.5 py-0.2 rounded border border-emerald-200 dark:border-emerald-800">
                            Q
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-2 sm:px-3 text-center font-mono text-slate-600 dark:text-slate-300">{item.played}</td>
                      <td className="py-3.5 px-2 sm:px-3 text-center font-mono text-emerald-600 dark:text-emerald-400 font-semibold">{item.won}</td>
                      <td className="py-3.5 px-2 sm:px-3 text-center font-mono text-rose-600 dark:text-rose-400">{item.lost}</td>
                      <td className="py-3.5 px-2 sm:px-3 text-center font-mono text-slate-500">{item.tied}</td>
                      <td className="py-3.5 px-3 sm:px-4 text-center font-mono font-black text-slate-900 dark:text-white text-base">{item.points}</td>
                      <td className={`py-3.5 px-4 sm:px-5 text-right font-mono font-bold ${
                        item.netRunRate >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                      }`}>
                        {item.netRunRate > 0 ? `+${item.netRunRate.toFixed(2)}` : item.netRunRate.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="py-12 text-center space-y-2">
                <Trophy className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No standings data available for this tournament yet.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LEADERBOARDS */}
      {activeTab === 'leaderboards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Orange Cap (Most Runs) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <span className="text-3xl">🧢</span>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white">Orange Cap (Top Run Scorers)</h3>
                <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold">Tournament Batting Leaders</p>
              </div>
            </div>

            <div className="space-y-2.5">
              {orangeCapLeaders.map((lead) => (
                <div
                  key={lead.rank}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs ${
                    lead.rank === 1
                      ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-500/50'
                      : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-black text-slate-400 w-4">{lead.rank}</span>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white text-sm">{lead.name}</div>
                      <div className="text-slate-500 dark:text-slate-400 text-[11px]">{lead.team} • {lead.matches} Matches</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono font-black text-slate-900 dark:text-white text-base">{lead.runs} Runs</div>
                    <div className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400">SR: {lead.sr} (6s: {lead.sixes})</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Purple Cap (Most Wickets) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <span className="text-3xl">🟣</span>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white">Purple Cap (Top Wicket Takers)</h3>
                <p className="text-xs text-purple-600 dark:text-purple-400 font-semibold">Tournament Bowling Leaders</p>
              </div>
            </div>

            <div className="space-y-2.5">
              {purpleCapLeaders.map((lead) => (
                <div
                  key={lead.rank}
                  className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs ${
                    lead.rank === 1
                      ? 'bg-purple-50 dark:bg-purple-950/30 border-purple-200 dark:border-purple-500/50'
                      : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-black text-slate-400 w-4">{lead.rank}</span>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white text-sm">{lead.name}</div>
                      <div className="text-slate-500 dark:text-slate-400 text-[11px]">{lead.team} • {lead.matches} Matches</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono font-black text-emerald-600 dark:text-emerald-400 text-base">{lead.wickets} Wickets</div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">Econ: {lead.econ} (Best: {lead.best})</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FIXTURES */}
      {activeTab === 'fixtures' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 space-y-4 shadow-sm">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
            Tournament Schedule & Fixtures
          </h3>

          <div className="space-y-3">
            {tourneyMatches.length > 0 ? (
              tourneyMatches.map((m) => (
                <div
                  key={m.matchId}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between flex-wrap gap-3 text-xs"
                >
                  <div>
                    <span className={`inline-block px-2 py-0.5 rounded-full font-bold text-[10px] mb-1 ${
                      m.status === 'Live'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400 border border-rose-200 dark:border-rose-800 animate-pulse'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}>
                      {m.status.toUpperCase()}
                    </span>
                    <div className="font-bold text-slate-900 dark:text-white text-sm">
                      {m.team1?.name || 'Team 1'} vs {m.team2?.name || 'Team 2'}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 text-[11px]">
                      {m.venueName || 'Ground'} • {m.matchType || 'T20'} • Over limit: {m.oversLimit}
                    </div>
                  </div>

                  <Link
                    href={`/matches/${m.matchId}`}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:hover:bg-slate-200 dark:text-slate-950 font-bold transition flex items-center gap-1.5"
                  >
                    <span>{m.status === 'Live' ? 'Watch Live 🔴' : 'View Match Center'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-slate-500">
                No scheduled matches recorded for this tournament yet.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
