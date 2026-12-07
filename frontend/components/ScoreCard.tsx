'use client';

import React, { useState, useMemo } from 'react';
import { ScorecardResponseDto, Innings, Player } from '../types/cricket';
import { ChevronDown } from 'lucide-react';

interface ScoreCardProps {
  scorecard: ScorecardResponseDto;
}

export const ScoreCard: React.FC<ScoreCardProps> = ({ scorecard }) => {
  const { match, currentInnings, allInnings, recentDeliveries } = scorecard;

  // Available innings list
  const inningsList: Innings[] = allInnings && allInnings.length > 0 ? allInnings : [currentInnings];

  const [activeInningsId, setActiveInningsId] = useState<number>(
    currentInnings.inningsId || inningsList[0]?.inningsId || 1
  );

  const selectedInnings = inningsList.find(i => i.inningsId === activeInningsId) || currentInnings;

  // Resolve Batting & Bowling Teams for the selected innings
  const isTeam1Batting = selectedInnings.battingTeamId === match.team1Id;
  const battingTeam = isTeam1Batting ? match.team1 : match.team2;
  const bowlingTeam = isTeam1Batting ? match.team2 : match.team1;

  // Build a lookup map of player info (avatars, captain/wicketkeeper status)
  const playerMap = useMemo(() => {
    const map = new Map<number, Player>();
    (match.team1?.players || []).forEach(p => map.set(p.playerId, p));
    (match.team2?.players || []).forEach(p => map.set(p.playerId, p));
    return map;
  }, [match]);

  // Compute "Yet to bat" players
  const yetToBatPlayers = useMemo(() => {
    const squad = battingTeam?.players || [];
    const battedIds = new Set((selectedInnings.battingScorecard || []).map(b => b.playerId));
    return squad.filter(p => !battedIds.has(p.playerId));
  }, [battingTeam, selectedInnings.battingScorecard]);

  // Compute Fall of Wickets (FOW) accurately
  const fallOfWickets = useMemo(() => {
    const inningsDeliveries = (recentDeliveries || [])
      .filter(d => d.inningsId === selectedInnings.inningsId && !d.isDeleted)
      .sort((a, b) => (a.overNumber * 6 + a.ballNumber) - (b.overNumber * 6 + b.ballNumber));

    if (inningsDeliveries.length > 0) {
      let runningRuns = 0;
      let wktCount = 0;
      const list: string[] = [];

      for (const d of inningsDeliveries) {
        runningRuns += (d.runsScored + (d.extraRuns || 0));
        if (d.isWicket) {
          wktCount++;
          const pName = d.playerOutName || d.batsmanName || 'Batter';
          list.push(`${wktCount}/${runningRuns} (${pName}, ${d.overNumber}.${d.ballNumber} ov)`);
        }
      }
      if (list.length > 0) return list;
    }

    // Fallback if full ball-by-ball timeline not populated: derive from out batsmen
    const outBatters = (selectedInnings.battingScorecard || []).filter(b => b.isOut);
    return outBatters.map((b, idx) => `${idx + 1}/${b.runsScored} (${b.playerName})`);
  }, [recentDeliveries, selectedInnings]);

  // Compute Extra breakdowns (Wides, No Balls, Leg Byes, Byes)
  const extrasBreakdown = useMemo(() => {
    let wides = 0;
    let noBalls = 0;
    let legByes = 0;
    let byes = 0;

    (recentDeliveries || [])
      .filter(d => d.inningsId === selectedInnings.inningsId && !d.isDeleted)
      .forEach(d => {
        const type = (d.extraType || '').toLowerCase();
        if (type.includes('wide')) wides += d.extraRuns || 1;
        else if (type.includes('no')) noBalls += d.extraRuns || 1;
        else if (type.includes('leg') || type === 'lb') legByes += d.extraRuns || 1;
        else if (type.includes('bye') || type === 'b') byes += d.extraRuns || 1;
      });

    // Fallback to bowler scorecard sum if no deliveries captured
    if (wides === 0 && noBalls === 0) {
      wides = selectedInnings.bowlingScorecard?.reduce((sum, b) => sum + (b.wides || 0), 0) || 0;
      noBalls = selectedInnings.bowlingScorecard?.reduce((sum, b) => sum + (b.noBalls || 0), 0) || 0;
    }

    const parts: string[] = [];
    if (wides > 0) parts.push(`W ${wides}`);
    if (legByes > 0) parts.push(`LB ${legByes}`);
    if (noBalls > 0) parts.push(`NB ${noBalls}`);
    if (byes > 0) parts.push(`B ${byes}`);

    return parts.length > 0 ? parts.join(', ') : 'W 0';
  }, [recentDeliveries, selectedInnings]);

  // Circular Player Avatar component with monogram fallback
  const renderAvatar = (name: string, playerId: number) => {
    const player = playerMap.get(playerId);
    const initials = name
      .split(' ')
      .filter(Boolean)
      .map(n => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    if (player?.avatarUrl) {
      return (
        <img
          src={player.avatarUrl}
          alt={name}
          className="w-10 h-10 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700 bg-slate-100"
          onError={(e) => {
            (e.target as HTMLElement).style.display = 'none';
          }}
        />
      );
    }

    return (
      <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold flex items-center justify-center text-xs shrink-0 select-none">
        {initials || '🏏'}
      </div>
    );
  };

  // Helper to get (C) and (Wk) badges
  const getPlayerBadge = (playerId: number, teamId: number) => {
    const isCapt = teamId === match.team1Id
      ? match.team1CaptainId === playerId
      : match.team2CaptainId === playerId;
    const isWk = teamId === match.team1Id
      ? match.team1WicketKeeperId === playerId
      : match.team2WicketKeeperId === playerId;

    if (isCapt && isWk) return ' (C, Wk)';
    if (isCapt) return ' (C)';
    if (isWk) return ' (Wk)';
    return '';
  };

  return (
    <div className="w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden text-slate-900 dark:text-slate-100 transition-colors">
      {/* 1. GOOGLE SPORTS TEAM INNINGS TABS (Underlined) */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
        {inningsList.map((inn) => {
          const isActive = inn.inningsId === selectedInnings.inningsId;
          return (
            <button
              key={inn.inningsId}
              onClick={() => setActiveInningsId(inn.inningsId)}
              className={`flex-1 py-3.5 px-4 text-center text-sm font-semibold transition-all relative ${
                isActive
                  ? 'text-slate-900 dark:text-white font-bold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <span>{inn.battingTeamName}</span>
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-slate-900 dark:bg-white rounded-t-full" />
              )}
            </button>
          );
        })}
      </div>

      <div className="p-4 sm:p-6 space-y-6">
        {/* 2. BATTING TABLE SECTION */}
        <div>
          {/* Table Header Row */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span className="text-slate-600 dark:text-slate-300 font-bold">Batting</span>
            <div className="flex items-center gap-4 sm:gap-6 text-right font-mono">
              <span className="w-6 sm:w-8">R</span>
              <span className="w-6 sm:w-8">B</span>
              <span className="w-6 sm:w-8">4s</span>
              <span className="w-6 sm:w-8">6s</span>
              <span className="w-12 sm:w-14">S/R</span>
            </div>
          </div>

          {/* Batting Rows */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {selectedInnings.battingScorecard && selectedInnings.battingScorecard.length > 0 ? (
              selectedInnings.battingScorecard.map((bat) => {
                const badge = getPlayerBadge(bat.playerId, selectedInnings.battingTeamId);
                const isStriker = bat.playerId === selectedInnings.currentStrikerId;
                const isNonStriker = bat.playerId === selectedInnings.currentNonStrikerId;
                const isCurrent = isStriker || isNonStriker;

                return (
                  <div
                    key={bat.playerId}
                    className={`py-3.5 flex items-start justify-between gap-3 transition-colors ${
                      isStriker ? 'bg-cyan-50/40 dark:bg-cyan-950/20 -mx-4 px-4 sm:-mx-6 sm:px-6' : ''
                    }`}
                  >
                    {/* Left: Avatar + Name + Dismissal */}
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      {renderAvatar(bat.playerName, bat.playerId)}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {bat.playerName}
                            <span className="font-normal text-slate-500 dark:text-slate-400">{badge}</span>
                          </span>
                          {isStriker && (
                            <span className="text-amber-500 font-bold text-xs" title="On Strike">
                              *
                            </span>
                          )}
                        </div>

                        {/* Dismissal Badge or Not Out */}
                        {bat.isOut ? (
                          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-[11px] text-slate-600 dark:text-slate-300 max-w-full truncate">
                            <ChevronDown className="w-3 h-3 shrink-0 text-slate-400" />
                            <span className="truncate">
                              {bat.dismissalType || 'c'}
                              {bat.fielderName ? ` ${bat.fielderName}` : ''}
                              {bat.bowlerName ? ` b ${bat.bowlerName}` : ''}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 block">
                            not out
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right: Stats (R, B, 4s, 6s, S/R) */}
                    <div className="flex items-center gap-4 sm:gap-6 text-right font-mono text-xs sm:text-sm pt-1">
                      <span className="w-6 sm:w-8 font-bold text-slate-900 dark:text-white text-sm sm:text-base">
                        {bat.runsScored}
                      </span>
                      <span className="w-6 sm:w-8 text-slate-600 dark:text-slate-300">
                        {bat.ballsFaced}
                      </span>
                      <span className="w-6 sm:w-8 text-slate-500 dark:text-slate-400">
                        {bat.fours}
                      </span>
                      <span className="w-6 sm:w-8 text-slate-500 dark:text-slate-400">
                        {bat.sixes}
                      </span>
                      <span className="w-12 sm:w-14 text-slate-600 dark:text-slate-300">
                        {bat.strikeRate.toFixed(2)}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="py-6 text-center text-xs text-slate-400">Innings has not started yet.</p>
            )}
          </div>

          {/* Extras & Total Runs Summary */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-3.5 space-y-2 text-xs sm:text-sm">
            <div className="flex justify-between items-center text-slate-600 dark:text-slate-400">
              <span>Extras</span>
              <span className="font-mono">
                <strong className="text-slate-900 dark:text-white font-semibold">{selectedInnings.extras}</strong> ({extrasBreakdown})
              </span>
            </div>

            <div className="flex justify-between items-center pt-1 border-t border-slate-100 dark:border-slate-800/60">
              <span className="font-semibold text-slate-900 dark:text-white">Total runs</span>
              <span className="font-mono text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {selectedInnings.totalRuns}{' '}
                <span className="font-normal text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  ({selectedInnings.totalWickets} wkts, {selectedInnings.totalOvers.toFixed(1)} ov)
                </span>
              </span>
            </div>
          </div>

          {/* Yet to Bat Section */}
          {yetToBatPlayers.length > 0 && (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-1">
              <h5 className="text-xs font-bold text-slate-500 dark:text-slate-400">Yet to bat</h5>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {yetToBatPlayers.map((p, idx) => (
                  <span key={p.playerId}>
                    {p.name}
                    {idx < yetToBatPlayers.length - 1 && (
                      <span className="text-slate-400 mx-1.5 font-bold">·</span>
                    )}
                  </span>
                ))}
              </p>
            </div>
          )}

          {/* Fall of Wickets Section */}
          {fallOfWickets.length > 0 && (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-1.5">
              <h5 className="text-xs font-bold text-slate-500 dark:text-slate-400">Fall of wickets</h5>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-mono">
                {fallOfWickets.map((fow, idx) => (
                  <span key={idx}>
                    {fow}
                    {idx < fallOfWickets.length - 1 && (
                      <span className="text-slate-400 mx-1.5 font-sans font-bold">·</span>
                    )}
                  </span>
                ))}
              </p>
            </div>
          )}
        </div>

        {/* 3. BOWLING TABLE SECTION */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
          {/* Table Header Row */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span className="text-slate-600 dark:text-slate-300 font-bold">Bowling</span>
            <div className="flex items-center gap-4 sm:gap-6 text-right font-mono">
              <span className="w-6 sm:w-8">O</span>
              <span className="w-6 sm:w-8">M</span>
              <span className="w-6 sm:w-8">R</span>
              <span className="w-6 sm:w-8">W</span>
              <span className="w-12 sm:w-14">Econ</span>
            </div>
          </div>

          {/* Bowling Rows */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {selectedInnings.bowlingScorecard && selectedInnings.bowlingScorecard.length > 0 ? (
              selectedInnings.bowlingScorecard.map((bowl) => {
                const isCurrent = bowl.playerId === selectedInnings.currentBowlerId;

                return (
                  <div
                    key={bowl.playerId}
                    className={`py-3.5 flex items-center justify-between gap-3 transition-colors ${
                      isCurrent ? 'bg-emerald-50/40 dark:bg-emerald-950/20 -mx-4 px-4 sm:-mx-6 sm:px-6' : ''
                    }`}
                  >
                    {/* Left: Avatar + Name */}
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {renderAvatar(bowl.playerName, bowl.playerId)}
                      <div className="min-w-0 flex-1">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white truncate block">
                          {bowl.playerName}
                          {isCurrent && (
                            <span className="ml-1.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                              (Bowling)
                            </span>
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Right: Stats (O, M, R, W, Econ) */}
                    <div className="flex items-center gap-4 sm:gap-6 text-right font-mono text-xs sm:text-sm">
                      <span className="w-6 sm:w-8 text-slate-600 dark:text-slate-300">
                        {bowl.oversBowled.toFixed(1)}
                      </span>
                      <span className="w-6 sm:w-8 text-slate-500 dark:text-slate-400">
                        {bowl.maidens}
                      </span>
                      <span className="w-6 sm:w-8 text-slate-600 dark:text-slate-300">
                        {bowl.runsConceded}
                      </span>
                      <span className="w-6 sm:w-8 font-bold text-slate-900 dark:text-white text-sm sm:text-base">
                        {bowl.wickets}
                      </span>
                      <span className="w-12 sm:w-14 text-slate-600 dark:text-slate-300">
                        {bowl.economy.toFixed(2)}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="py-6 text-center text-xs text-slate-400">No bowling records yet.</p>
            )}
          </div>
        </div>

        {/* 4. KEY / LEGEND BOX */}
        <div className="rounded-2xl p-4 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs space-y-2">
          <span className="font-bold text-slate-700 dark:text-slate-300 block">Key</span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-900 dark:text-white w-6">C</span>
              <span>Captain</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-900 dark:text-white w-6">Wk</span>
              <span>Wicket-keeper</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
