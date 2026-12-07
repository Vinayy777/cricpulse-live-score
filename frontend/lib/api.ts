import { CricketMatch, ScorecardResponseDto, DeliveryInputDto, Team, Player, Tournament, PointsTableItem, Venue, Delivery, Innings, StartInningsDto, LicenseStatusDto, ActivateLicenseDto, GenerateLicenseDto, AppUser, Umpire, MatchUmpire } from '../types/cricket';

export const getApiBase = (): string => {
  const envUrl = process.env.NEXT_PUBLIC_API_URL;
  if (envUrl && envUrl.startsWith('/')) {
    return typeof window === 'undefined' ? `http://127.0.0.1:5000${envUrl}` : envUrl;
  }
  if (envUrl && !envUrl.includes('localhost')) {
    return envUrl;
  }
  if (typeof window !== 'undefined' && window.location.hostname) {
    if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      return `${window.location.protocol}//${window.location.hostname}:5000/api`;
    }
  }
  return envUrl || 'http://localhost:5000/api';
};

export const getAuthToken = (): string | null => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('cricpulse_jwt_token');
  }
  return null;
};

export const getAuthHeaders = (): Record<string, string> => {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

// Initial Mock Data Store for instant standalone development & offline resilience
const STORAGE_KEY = 'cricket_live_store_v1';

interface LocalStore {
  matches: CricketMatch[];
  teams: Team[];
  players: Player[];
  venues: Venue[];
  tournaments: Tournament[];
  pointsTable: PointsTableItem[];
  scorecards: Record<number, ScorecardResponseDto>;
}

const getInitialStore = (): LocalStore => {
  const p1: Player = { playerId: 1, name: 'Rohit Verma', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Offbreak', playerRole: 'Batsman', jerseyNo: 45, isCaptain: true };
  const p2: Player = { playerId: 2, name: 'Suraj Yadav', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Medium', playerRole: 'Batsman', jerseyNo: 63 };
  const p3: Player = { playerId: 3, name: 'Hardik Sen', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Fast-Medium', playerRole: 'All-Rounder', jerseyNo: 33 };
  const p4: Player = { playerId: 4, name: 'Kishan Rao', battingStyle: 'Left Handed Bat', bowlingStyle: 'None', playerRole: 'Wicket-Keeper', jerseyNo: 18, isWicketKeeper: true };
  const p5: Player = { playerId: 5, name: 'Jasprit Bumrah', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Fast', playerRole: 'Bowler', jerseyNo: 93 };
  const p6: Player = { playerId: 6, name: 'Varun Chakra', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Legbreak', playerRole: 'Bowler', jerseyNo: 29 };

  const p7: Player = { playerId: 7, name: 'Virat Kohli', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Medium', playerRole: 'Batsman', jerseyNo: 18, isCaptain: true };
  const p8: Player = { playerId: 8, name: 'Faf Duplessis', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Legbreak', playerRole: 'Batsman', jerseyNo: 13 };
  const p9: Player = { playerId: 9, name: 'Glenn Maxwell', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Offbreak', playerRole: 'All-Rounder', jerseyNo: 32 };
  const p10: Player = { playerId: 10, name: 'Dinesh Karthik', battingStyle: 'Right Handed Bat', bowlingStyle: 'None', playerRole: 'Wicket-Keeper', jerseyNo: 19, isWicketKeeper: true };
  const p11: Player = { playerId: 11, name: 'Mohammed Siraj', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Fast', playerRole: 'Bowler', jerseyNo: 73 };
  const p12: Player = { playerId: 12, name: 'Harshal Patel', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Medium-Fast', playerRole: 'Bowler', jerseyNo: 8 };

  const teams: Team[] = [
    { teamId: 1, name: 'Mumbai Titans', shortName: 'MT', logoUrl: '🏏', primaryColor: '#3b82f6', players: [p1, p2, p3, p4, p5, p6] },
    { teamId: 2, name: 'Bangalore Blasters', shortName: 'BB', logoUrl: '⚡', primaryColor: '#ef4444', players: [p7, p8, p9, p10, p11, p12] },
    { teamId: 3, name: 'Chennai Royals', shortName: 'CR', logoUrl: '🦁', primaryColor: '#eab308', players: [] },
    { teamId: 4, name: 'Delhi Dynamos', shortName: 'DD', logoUrl: '🦅', primaryColor: '#8b5cf6', players: [] },
  ];

  const venues: Venue[] = [
    { venueId: 1, name: 'Shivaji Park Turf Arena', city: 'Mumbai', address: 'Dadar West', latitude: 19.0269, longitude: 72.8373 },
    { venueId: 2, name: 'Marine Drive Seaface Turf', city: 'Mumbai', address: 'Nariman Point', latitude: 18.9242, longitude: 72.8223 },
    { venueId: 3, name: 'Koramangala Box Cricket Arena', city: 'Bangalore', address: '5th Block', latitude: 12.9352, longitude: 77.6245 },
  ];

  const tournaments: Tournament[] = [
    { tournamentId: 1, name: 'Mumbai Premier Turf League 2026', startDate: '2026-09-01', endDate: '2026-09-15', format: 'T20 League' }
  ];

  const pointsTable: PointsTableItem[] = [
    { tournamentId: 1, teamId: 1, teamName: 'Mumbai Titans', teamShortName: 'MT', played: 3, won: 3, lost: 0, tied: 0, noResult: 0, points: 6, netRunRate: 1.45 },
    { tournamentId: 1, teamId: 2, teamName: 'Bangalore Blasters', teamShortName: 'BB', played: 3, won: 2, lost: 1, tied: 0, noResult: 0, points: 4, netRunRate: 0.62 },
    { tournamentId: 1, teamId: 3, teamName: 'Chennai Royals', teamShortName: 'CR', played: 3, won: 1, lost: 2, tied: 0, noResult: 0, points: 2, netRunRate: -0.28 },
    { tournamentId: 1, teamId: 4, teamName: 'Delhi Dynamos', teamShortName: 'DD', played: 3, won: 0, lost: 3, tied: 0, noResult: 0, points: 0, netRunRate: -1.82 },
  ];

  const initialMatch: CricketMatch = {
    matchId: 1,
    tournamentId: 1,
    venueId: 1,
    venueName: 'Shivaji Park Turf Arena',
    city: 'Mumbai',
    team1Id: 1,
    team1: teams[0],
    team2Id: 2,
    team2: teams[1],
    matchType: 'T20',
    oversLimit: 20,
    matchDate: new Date().toISOString(),
    tossWonBy: 1,
    tossDecision: 'Bat',
    status: 'Live',
    currentInningsId: 1
  };

  const initialScorecard: ScorecardResponseDto = {
    match: initialMatch,
    currentInnings: {
      inningsId: 1,
      matchId: 1,
      inningsNumber: 1,
      battingTeamId: 1,
      battingTeamName: 'Mumbai Titans',
      bowlingTeamId: 2,
      bowlingTeamName: 'Bangalore Blasters',
      totalRuns: 14,
      totalWickets: 0,
      totalOvers: 1.0,
      totalLegalBalls: 6,
      extras: 1,
      isCompleted: false,
      currentStrikerId: 1,
      currentNonStrikerId: 2,
      currentBowlerId: 11,
      battingScorecard: [
        { inningsId: 1, playerId: 1, playerName: 'Rohit Verma', battingPosition: 1, runsScored: 9, ballsFaced: 3, fours: 0, sixes: 1, isOut: false, strikeRate: 300, isOnCrease: true, isStriker: true },
        { inningsId: 1, playerId: 2, playerName: 'Suraj Yadav', battingPosition: 2, runsScored: 4, ballsFaced: 3, fours: 1, sixes: 0, isOut: false, strikeRate: 133.3, isOnCrease: true, isStriker: false }
      ],
      bowlingScorecard: [
        { inningsId: 1, playerId: 11, playerName: 'Mohammed Siraj', legalBalls: 6, oversBowled: 1.0, maidens: 0, runsConceded: 14, wickets: 0, wides: 1, noBalls: 0, economy: 14.0, isCurrentBowler: true }
      ]
    },
    allInnings: [],
    currentStriker: { inningsId: 1, playerId: 1, playerName: 'Rohit Verma', battingPosition: 1, runsScored: 9, ballsFaced: 3, fours: 0, sixes: 1, isOut: false, strikeRate: 300, isOnCrease: true, isStriker: true },
    currentNonStriker: { inningsId: 1, playerId: 2, playerName: 'Suraj Yadav', battingPosition: 2, runsScored: 4, ballsFaced: 3, fours: 1, sixes: 0, isOut: false, strikeRate: 133.3, isOnCrease: true, isStriker: false },
    currentBowler: { inningsId: 1, playerId: 11, playerName: 'Mohammed Siraj', legalBalls: 6, oversBowled: 1.0, maidens: 0, runsConceded: 14, wickets: 0, wides: 1, noBalls: 0, economy: 14.0, isCurrentBowler: true },
    recentDeliveries: [
      { deliveryId: 7, inningsId: 1, overNumber: 1, ballNumber: 6, batsmanId: 1, batsmanName: 'Rohit Verma', nonStrikerId: 2, bowlerId: 11, bowlerName: 'Mohammed Siraj', runsScored: 2, extraRuns: 0, isWicket: false, commentary: 'Siraj to Rohit, 2 runs, clipped through mid-wicket', isDeleted: false, createdAt: new Date().toISOString() },
      { deliveryId: 6, inningsId: 1, overNumber: 1, ballNumber: 5, batsmanId: 1, batsmanName: 'Rohit Verma', nonStrikerId: 2, bowlerId: 11, bowlerName: 'Mohammed Siraj', runsScored: 6, extraRuns: 0, isWicket: false, commentary: 'Siraj to Rohit, SIX! Smashed high over long-on!', isDeleted: false, createdAt: new Date().toISOString() },
      { deliveryId: 5, inningsId: 1, overNumber: 1, ballNumber: 5, batsmanId: 1, batsmanName: 'Rohit Verma', nonStrikerId: 2, bowlerId: 11, bowlerName: 'Mohammed Siraj', runsScored: 0, extraType: 'Wide', extraRuns: 1, isWicket: false, commentary: 'Siraj to Rohit, Wide ball down leg', isDeleted: false, createdAt: new Date().toISOString() },
      { deliveryId: 4, inningsId: 1, overNumber: 1, ballNumber: 4, batsmanId: 2, batsmanName: 'Suraj Yadav', nonStrikerId: 1, bowlerId: 11, bowlerName: 'Mohammed Siraj', runsScored: 0, extraRuns: 0, isWicket: false, commentary: 'Siraj to Suraj, dot ball', isDeleted: false, createdAt: new Date().toISOString() },
      { deliveryId: 3, inningsId: 1, overNumber: 1, ballNumber: 3, batsmanId: 2, batsmanName: 'Suraj Yadav', nonStrikerId: 1, bowlerId: 11, bowlerName: 'Mohammed Siraj', runsScored: 4, extraRuns: 0, isWicket: false, commentary: 'Siraj to Suraj, FOUR! Beautiful drive through covers', isDeleted: false, createdAt: new Date().toISOString() },
      { deliveryId: 2, inningsId: 1, overNumber: 1, ballNumber: 2, batsmanId: 2, batsmanName: 'Suraj Yadav', nonStrikerId: 1, bowlerId: 11, bowlerName: 'Mohammed Siraj', runsScored: 0, extraRuns: 0, isWicket: false, commentary: 'Siraj to Suraj, no run', isDeleted: false, createdAt: new Date().toISOString() },
      { deliveryId: 1, inningsId: 1, overNumber: 1, ballNumber: 1, batsmanId: 1, batsmanName: 'Rohit Verma', nonStrikerId: 2, bowlerId: 11, bowlerName: 'Mohammed Siraj', runsScored: 1, extraRuns: 0, isWicket: false, commentary: 'Siraj to Rohit, 1 run to mid-off', isDeleted: false, createdAt: new Date().toISOString() },
    ],
    currentRunRate: 14.0,
    statusSummary: 'Mumbai Titans elected to bat first'
  };

  return {
    matches: [initialMatch],
    teams,
    players: [...teams[0].players, ...teams[1].players],
    venues,
    tournaments,
    pointsTable,
    scorecards: { 1: initialScorecard }
  };
};

const getLocalStore = (): LocalStore => {
  if (typeof window === 'undefined') return getInitialStore();
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    const init = getInitialStore();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
    return init;
  }
  try {
    return JSON.parse(saved);
  } catch {
    return getInitialStore();
  }
};

const saveLocalStore = (store: LocalStore) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }
};

// Unified API Wrapper with automatic fallback
export const cricketApi = {
  async getMatches(status?: string, dateFilter?: string, fromDate?: string, toDate?: string): Promise<CricketMatch[]> {
    try {
      const params = new URLSearchParams();
      if (status) params.append('status', status);
      if (dateFilter) params.append('dateFilter', dateFilter);
      if (fromDate) params.append('fromDate', fromDate);
      if (toDate) params.append('toDate', toDate);

      const qs = params.toString();
      const res = await fetch(`${getApiBase()}/matches${qs ? `?${qs}` : ''}`, { cache: 'no-store' });
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    const store = getLocalStore();
    let result = [...store.matches];

    if (status) {
      result = result.filter(m => m.status.toLowerCase() === status.toLowerCase());
    }

    if (dateFilter) {
      const todayStr = new Date().toISOString().split('T')[0];
      if (dateFilter === 'today') {
        result = result.filter(m => (m.matchDate || '').startsWith(todayStr));
      } else if (dateFilter === 'upcoming') {
        result = result.filter(m => (m.matchDate || '') > todayStr || m.status === 'Scheduled');
      } else if (dateFilter === 'past') {
        result = result.filter(m => m.status === 'Completed' || m.status === 'Abandoned' || (m.matchDate || '') < todayStr);
      }
    }

    if (fromDate) {
      result = result.filter(m => (m.matchDate || '') >= fromDate);
    }
    if (toDate) {
      result = result.filter(m => (m.matchDate || '') <= toDate);
    }

    return result;
  },

  async getMatch(id: number): Promise<CricketMatch | null> {
    try {
      const res = await fetch(`${getApiBase()}/matches/${id}`);
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    const store = getLocalStore();
    return store.matches.find(m => m.matchId === Number(id)) || null;
  },

  async getScorecard(matchId: number): Promise<ScorecardResponseDto | null> {
    try {
      const res = await fetch(`${getApiBase()}/matches/${matchId}/scorecard`, { cache: 'no-store' });
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    const store = getLocalStore();
    return store.scorecards[Number(matchId)] || null;
  },

  async addDelivery(dto: DeliveryInputDto): Promise<ScorecardResponseDto> {
    try {
      const res = await fetch(`${getApiBase()}/deliveries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto)
      });
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }

    // Local in-memory calculation engine
    const store = getLocalStore();
    let scorecard = store.scorecards[dto.matchId];
    if (!scorecard) scorecard = getInitialStore().scorecards[1];

    const inn = scorecard.currentInnings;
    const isLegal = dto.extraType !== 'Wide' && dto.extraType !== 'NoBall';
    const totalBallRuns = dto.runsScored + dto.extraRuns;

    inn.totalRuns += totalBallRuns;
    if (isLegal) {
      inn.totalLegalBalls += 1;
    }
    if (dto.isWicket) {
      inn.totalWickets += 1;
    }
    inn.extras += dto.extraRuns;
    inn.totalOvers = Math.floor(inn.totalLegalBalls / 6) + (inn.totalLegalBalls % 6) / 10;

    // Update or add batsman
    let bat = inn.battingScorecard.find(b => b.playerId === dto.batsmanId);
    if (!bat) {
      const player = store.players.find(p => p.playerId === dto.batsmanId);
      bat = {
        inningsId: inn.inningsId,
        playerId: dto.batsmanId,
        playerName: player?.name || 'Batsman',
        battingPosition: inn.battingScorecard.length + 1,
        runsScored: 0,
        ballsFaced: 0,
        fours: 0,
        sixes: 0,
        isOut: false,
        strikeRate: 0
      };
      inn.battingScorecard.push(bat);
    }
    bat.runsScored += dto.runsScored;
    if (dto.extraType !== 'Wide') bat.ballsFaced += 1;
    if (dto.runsScored === 4) bat.fours += 1;
    if (dto.runsScored === 6) bat.sixes += 1;
    bat.strikeRate = bat.ballsFaced > 0 ? (bat.runsScored * 100) / bat.ballsFaced : 0;

    if (dto.isWicket && (dto.playerOutId === dto.batsmanId || !dto.playerOutId)) {
      bat.isOut = true;
      bat.dismissalType = dto.wicketType || 'Out';
    }

    // Update or add bowler
    let bowl = inn.bowlingScorecard.find(b => b.playerId === dto.bowlerId);
    if (!bowl) {
      const player = store.players.find(p => p.playerId === dto.bowlerId);
      bowl = {
        inningsId: inn.inningsId,
        playerId: dto.bowlerId,
        playerName: player?.name || 'Bowler',
        legalBalls: 0,
        oversBowled: 0,
        maidens: 0,
        runsConceded: 0,
        wickets: 0,
        wides: 0,
        noBalls: 0,
        economy: 0
      };
      inn.bowlingScorecard.push(bowl);
    }
    if (isLegal) bowl.legalBalls += 1;
    bowl.oversBowled = Math.floor(bowl.legalBalls / 6) + (bowl.legalBalls % 6) / 10;
    if (dto.extraType === 'Wide') bowl.wides += 1;
    if (dto.extraType === 'NoBall') bowl.noBalls += 1;
    // Bowler concedes bat runs + wides/noballs
    const bowlerRuns = dto.runsScored + (dto.extraType === 'Wide' || dto.extraType === 'NoBall' ? dto.extraRuns : 0);
    bowl.runsConceded += bowlerRuns;
    if (dto.isWicket && dto.wicketType !== 'RunOut') bowl.wickets += 1;
    bowl.economy = bowl.legalBalls > 0 ? (bowl.runsConceded / (bowl.legalBalls / 6)) : 0;

    // Delivery entry
    const batsmanObj = store.players.find(p => p.playerId === dto.batsmanId);
    const bowlerObj = store.players.find(p => p.playerId === dto.bowlerId);
    const newDelivery: Delivery = {
      deliveryId: Date.now(),
      inningsId: inn.inningsId,
      overNumber: Math.floor(inn.totalLegalBalls / 6) + 1,
      ballNumber: (inn.totalLegalBalls % 6) || (isLegal ? 6 : 1),
      batsmanId: dto.batsmanId,
      batsmanName: batsmanObj?.name,
      nonStrikerId: dto.nonStrikerId,
      bowlerId: dto.bowlerId,
      bowlerName: bowlerObj?.name,
      runsScored: dto.runsScored,
      extraType: dto.extraType as any,
      extraRuns: dto.extraRuns,
      isWicket: dto.isWicket,
      wicketType: dto.wicketType || undefined,
      commentary: dto.commentary || `${bowlerObj?.name || 'Bowler'} to ${batsmanObj?.name || 'Batsman'}, ${dto.isWicket ? 'WICKET!' : `${dto.runsScored} runs`}`,
      isDeleted: false,
      createdAt: new Date().toISOString()
    };
    scorecard.recentDeliveries.unshift(newDelivery);

    // Strike rotation
    let strikerId: number = dto.batsmanId;
    let nonStrikerId: number | null | undefined = dto.nonStrikerId;

    if (dto.isWicket && dto.nextBatsmanId) {
      strikerId = dto.nextBatsmanId;
    }
    if (nonStrikerId) {
      if ((dto.runsScored + (dto.extraType === 'Bye' || dto.extraType === 'LegBye' ? dto.extraRuns : 0)) % 2 !== 0) {
        const temp = strikerId;
        strikerId = nonStrikerId;
        nonStrikerId = temp;
      }
      if (isLegal && inn.totalLegalBalls % 6 === 0) {
        const temp = strikerId;
        strikerId = nonStrikerId;
        nonStrikerId = temp;
      }
    }

    inn.currentStrikerId = strikerId;
    inn.currentNonStrikerId = nonStrikerId ?? undefined;
    scorecard.currentStriker = inn.battingScorecard.find(b => b.playerId === strikerId);
    scorecard.currentNonStriker = nonStrikerId ? inn.battingScorecard.find(b => b.playerId === nonStrikerId) : undefined;
    scorecard.currentBowler = bowl;
    scorecard.currentRunRate = inn.totalLegalBalls > 0 ? Number(((inn.totalRuns / (inn.totalLegalBalls / 6))).toFixed(2)) : 0;

    store.scorecards[dto.matchId] = scorecard;
    saveLocalStore(store);

    return scorecard;
  },

  async undoDelivery(matchId: number, inningsId: number): Promise<ScorecardResponseDto> {
    try {
      const res = await fetch(`${getApiBase()}/deliveries/undo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matchId, inningsId })
      });
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }

    const store = getLocalStore();
    const scorecard = store.scorecards[matchId];
    if (scorecard && scorecard.recentDeliveries.length > 0) {
      scorecard.recentDeliveries.shift(); // remove last ball in local mode
      saveLocalStore(store);
    }
    return scorecard || getInitialStore().scorecards[1];
  },

  async swapStrike(matchId: number, inningsId: number): Promise<ScorecardResponseDto> {
    try {
      const res = await fetch(`${getApiBase()}/deliveries/swap-strike?matchId=${matchId}&inningsId=${inningsId}`, { method: 'POST' });
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    const store = getLocalStore();
    const sc = store.scorecards[matchId];
    if (sc) {
      const temp = sc.currentInnings.currentStrikerId;
      sc.currentInnings.currentStrikerId = sc.currentInnings.currentNonStrikerId;
      sc.currentInnings.currentNonStrikerId = temp;
      sc.currentStriker = sc.currentInnings.battingScorecard.find(b => b.playerId === sc.currentInnings.currentStrikerId);
      sc.currentNonStriker = sc.currentInnings.battingScorecard.find(b => b.playerId === sc.currentInnings.currentNonStrikerId);
      saveLocalStore(store);
    }
    return sc;
  },

  async getTeams(): Promise<Team[]> {
    try {
      const res = await fetch(`${getApiBase()}/teams`);
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    return getLocalStore().teams;
  },

  async getTournaments(): Promise<Tournament[]> {
    try {
      const res = await fetch(`${getApiBase()}/tournaments`);
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    return getLocalStore().tournaments;
  },

  async getPointsTable(tournamentId: number): Promise<PointsTableItem[]> {
    try {
      const res = await fetch(`${getApiBase()}/tournaments/${tournamentId}/points`);
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    return getLocalStore().pointsTable.filter(p => p.tournamentId === Number(tournamentId));
  },

  async updatePointsTable(tournamentId: number, items: PointsTableItem[]): Promise<PointsTableItem[]> {
    try {
      const res = await fetch(`${getApiBase()}/tournaments/${tournamentId}/points`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(items)
      });
      if (res.ok) return await res.json();
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to update points table (${res.status})`);
    } catch (err: any) {
      if (err.message && !err.message.includes('fetch')) throw err;
      const store = getLocalStore();
      store.pointsTable = store.pointsTable.filter(p => p.tournamentId !== Number(tournamentId));
      store.pointsTable.push(...items);
      saveLocalStore(store);
      return items;
    }
  },

  async deleteTournament(tournamentId: number): Promise<boolean> {
    try {
      const res = await fetch(`${getApiBase()}/tournaments/${tournamentId}`, {
        method: 'DELETE'
      });
      if (res.ok) return true;
    } catch {
      // fallback
    }
    const store = getLocalStore();
    store.tournaments = store.tournaments.filter(t => t.tournamentId !== Number(tournamentId));
    store.pointsTable = store.pointsTable.filter(p => p.tournamentId !== Number(tournamentId));
    saveLocalStore(store);
    return true;
  },

  async getVenues(): Promise<Venue[]> {
    try {
      const res = await fetch(`${getApiBase()}/venues`);
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    return getLocalStore().venues;
  },

  async createVenue(data: Partial<Venue>): Promise<Venue> {
    const payload = {
      ...data,
      boundaryLength: data.boundaryLength != null ? String(data.boundaryLength) : '50 meters'
    };
    try {
      const res = await fetch(`${getApiBase()}/venues`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) return await res.json();
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to create venue (${res.status})`);
    } catch (err: any) {
      if (err.message && !err.message.includes('fetch')) {
        throw err;
      }
      const store = getLocalStore();
      if (store.venues.some(v => v.name.toLowerCase() === (data.name || '').toLowerCase() && v.city.toLowerCase() === (data.city || '').toLowerCase())) {
        throw new Error(`A venue named '${data.name}' in '${data.city}' already exists.`);
      }
      const newVenue: Venue = {
        venueId: Date.now(),
        name: data.name || 'New Turf Ground',
        city: data.city || 'Mumbai',
        address: data.address || '',
        pitchType: data.pitchType || 'Artificial Turf',
        boundaryLength: data.boundaryLength || 40,
        hasFloodlights: data.hasFloodlights ?? true
      };
      store.venues.push(newVenue);
      saveLocalStore(store);
      return newVenue;
    }
  },

  async updateVenue(id: number, data: Partial<Venue>): Promise<Venue> {
    const payload = {
      ...data,
      boundaryLength: data.boundaryLength != null ? String(data.boundaryLength) : '50 meters'
    };
    try {
      const res = await fetch(`${getApiBase()}/venues/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) return await res.json();
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to update venue (${res.status})`);
    } catch (err: any) {
      if (err.message && !err.message.includes('fetch')) {
        throw err;
      }
      const store = getLocalStore();
      const v = store.venues.find(x => x.venueId === Number(id));
      if (!v) throw new Error('Venue not found');
      Object.assign(v, data);
      saveLocalStore(store);
      return v;
    }
  },

  async deleteVenue(id: number): Promise<boolean> {
    try {
      const res = await fetch(`${getApiBase()}/venues/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        const store = getLocalStore();
        store.venues = store.venues.filter(v => v.venueId !== Number(id));
        saveLocalStore(store);
        return true;
      }
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to delete venue (${res.status})`);
    } catch (err: any) {
      if (err.message && !err.message.includes('fetch')) {
        throw err;
      }
      const store = getLocalStore();
      store.venues = store.venues.filter(v => v.venueId !== Number(id));
      saveLocalStore(store);
      return true;
    }
  },

  async startInnings(data: StartInningsDto): Promise<Innings> {
    try {
      let res = await fetch(`${getApiBase()}/matches/${data.matchId}/start-innings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!res.ok) {
        res = await fetch(`${getApiBase()}/matches/innings/start`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
      }
      if (res.ok) return await res.json();
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to start innings (${res.status})`);
    } catch (err: any) {
      if (err.message && !err.message.includes('fetch')) {
        throw err;
      }
      const store = getLocalStore();
      const match = store.matches.find(m => m.matchId === data.matchId);
      const teamBat = store.teams.find(t => t.teamId === data.battingTeamId);
      const teamBowl = store.teams.find(t => t.teamId === data.bowlingTeamId);
      const newInn: Innings = {
        inningsId: Date.now(),
        matchId: data.matchId,
        inningsNumber: data.inningsNumber,
        battingTeamId: data.battingTeamId,
        battingTeamName: teamBat?.name || 'Batting Team',
        bowlingTeamId: data.bowlingTeamId,
        bowlingTeamName: teamBowl?.name || 'Bowling Team',
        totalRuns: 0,
        totalWickets: 0,
        totalOvers: 0,
        totalLegalBalls: 0,
        extras: 0,
        isCompleted: false,
        currentStrikerId: data.strikerId,
        currentNonStrikerId: data.nonStrikerId ?? undefined,
        currentBowlerId: data.openingBowlerId,
        targetRuns: data.targetRuns,
        battingScorecard: [],
        bowlingScorecard: []
      };
      if (match) {
        match.status = 'Live';
        match.currentInningsId = newInn.inningsId;
      }
      saveLocalStore(store);
      return newInn;
    }
  },

  async createMatch(data: Partial<CricketMatch>): Promise<CricketMatch> {
    try {
      const res = await fetch(`${getApiBase()}/matches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (res.ok) return await res.json();
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to create match (${res.status})`);
    } catch (err: any) {
      if (err.message && !err.message.includes('fetch')) {
        throw err;
      }
    }
    const store = getLocalStore();
    const t1 = store.teams.find(t => t.teamId === data.team1Id);
    const t2 = store.teams.find(t => t.teamId === data.team2Id);
    const v = store.venues.find(ven => ven.venueId === data.venueId);
    const newMatch: CricketMatch = {
      matchId: Date.now(),
      tournamentId: data.tournamentId,
      venueId: data.venueId || 1,
      venueName: v?.name || 'Local Turf',
      city: v?.city || 'Mumbai',
      team1Id: data.team1Id || 1,
      team1: t1,
      team2Id: data.team2Id || 2,
      team2: t2,
      matchType: data.matchType || 'T20',
      oversLimit: data.oversLimit || 20,
      matchDate: data.matchDate || new Date().toISOString(),
      tossWonBy: data.tossWonBy,
      tossDecision: data.tossDecision,
      status: data.status || 'Scheduled',
      allowLastManStanding: !!data.allowLastManStanding,
      playersPerTeam: data.playersPerTeam || 11,
      team1PlayerIds: data.team1PlayerIds || [],
      team2PlayerIds: data.team2PlayerIds || [],
      team1CaptainId: data.team1CaptainId,
      team1WicketKeeperId: data.team1WicketKeeperId,
      team2CaptainId: data.team2CaptainId,
      team2WicketKeeperId: data.team2WicketKeeperId,
      startedAt: data.status === 'Live' ? new Date().toISOString() : undefined,
      createdAt: new Date().toISOString()
    };
    store.matches.unshift(newMatch);
    saveLocalStore(store);
    return newMatch;
  },

  async createTeam(data: Partial<Team>): Promise<Team> {
    try {
      const res = await fetch(`${getApiBase()}/teams`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (res.ok) return await res.json();
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to create team (${res.status})`);
    } catch (err: any) {
      if (err.message && !err.message.includes('fetch')) {
        throw err;
      }
      // If server is unreachable offline fallback
      const store = getLocalStore();
      if (store.teams.some(t => t.name.toLowerCase() === (data.name || '').toLowerCase())) {
        throw new Error(`A team with the name '${data.name}' already exists.`);
      }
      if (store.teams.some(t => t.shortName.toLowerCase() === (data.shortName || '').toLowerCase())) {
        throw new Error(`A team with short code '${data.shortName}' already exists.`);
      }
      const newTeam: Team = {
        teamId: Date.now(),
        name: data.name || 'New Team',
        shortName: data.shortName || 'NT',
        logoUrl: data.logoUrl || '🏏',
        primaryColor: data.primaryColor || '#3b82f6',
        players: []
      };
      store.teams.push(newTeam);
      saveLocalStore(store);
      return newTeam;
    }
  },

  async updateTeam(id: number, data: Partial<Team>): Promise<Team> {
    try {
      const res = await fetch(`${getApiBase()}/teams/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (res.ok) return await res.json();
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to update team (${res.status})`);
    } catch (err: any) {
      if (err.message && !err.message.includes('fetch')) {
        throw err;
      }
      const store = getLocalStore();
      const t = store.teams.find(x => x.teamId === id);
      if (!t) throw new Error('Team not found');
      Object.assign(t, data);
      saveLocalStore(store);
      return t;
    }
  },

  async deleteTeam(id: number): Promise<boolean> {
    try {
      const res = await fetch(`${getApiBase()}/teams/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        const store = getLocalStore();
        store.teams = store.teams.filter(t => t.teamId !== Number(id));
        saveLocalStore(store);
        return true;
      }
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to delete team (${res.status})`);
    } catch (err: any) {
      if (err.message && !err.message.includes('fetch')) {
        throw err;
      }
      const store = getLocalStore();
      store.teams = store.teams.filter(t => t.teamId !== Number(id));
      saveLocalStore(store);
      return true;
    }
  },

  async createPlayer(data: Partial<Player> & { teamId?: number }): Promise<Player> {
    try {
      const res = await fetch(`${getApiBase()}/players`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (res.ok) return await res.json();
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to create player (${res.status})`);
    } catch (err: any) {
      if (err.message && !err.message.includes('fetch')) {
        throw err;
      }
      const store = getLocalStore();
      if (data.teamId) {
        const team = store.teams.find(t => t.teamId === data.teamId);
        if (team && team.players.some(p => p.name.toLowerCase() === (data.name || '').toLowerCase())) {
          throw new Error(`Player '${data.name}' already exists in this team.`);
        }
      }
      const newPlayer: Player = {
        playerId: Date.now(),
        name: data.name || 'New Player',
        battingStyle: data.battingStyle || 'Right Handed Bat',
        bowlingStyle: data.bowlingStyle || 'Right Arm Medium',
        playerRole: data.playerRole || 'All-Rounder',
        jerseyNo: data.jerseyNo,
        isCaptain: !!data.isCaptain,
        isWicketKeeper: !!data.isWicketKeeper
      };
      store.players.push(newPlayer);
      if (data.teamId) {
        const team = store.teams.find(t => t.teamId === data.teamId);
        if (team) team.players.push(newPlayer);
      }
      saveLocalStore(store);
      return newPlayer;
    }
  },

  async updatePlayer(id: number, data: Partial<Player>): Promise<Player> {
    try {
      const res = await fetch(`${getApiBase()}/players/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (res.ok) return await res.json();
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to update player (${res.status})`);
    } catch (err: any) {
      if (err.message && !err.message.includes('fetch')) {
        throw err;
      }
      const store = getLocalStore();
      const p = store.players.find(x => x.playerId === Number(id));
      if (!p) throw new Error('Player not found');
      Object.assign(p, data);
      store.teams.forEach(t => {
        const tp = t.players.find(x => x.playerId === Number(id));
        if (tp) Object.assign(tp, data);
      });
      saveLocalStore(store);
      return p;
    }
  },

  async deletePlayer(id: number): Promise<boolean> {
    try {
      const res = await fetch(`${getApiBase()}/players/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        const store = getLocalStore();
        store.players = store.players.filter(p => p.playerId !== Number(id));
        store.teams.forEach(t => {
          t.players = t.players.filter(p => p.playerId !== Number(id));
        });
        saveLocalStore(store);
        return true;
      }
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to delete player (${res.status})`);
    } catch (err: any) {
      if (err.message && !err.message.includes('fetch')) {
        throw err;
      }
      const store = getLocalStore();
      store.players = store.players.filter(p => p.playerId !== Number(id));
      store.teams.forEach(t => {
        t.players = t.players.filter(p => p.playerId !== Number(id));
      });
      saveLocalStore(store);
      return true;
    }
  },

  async createTournament(data: Partial<Tournament>): Promise<Tournament> {
    try {
      const res = await fetch(`${getApiBase()}/tournaments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    const store = getLocalStore();
    const newTrn: Tournament = {
      tournamentId: Date.now(),
      name: data.name || 'New Tournament',
      format: data.format || 'T20 League',
      startDate: data.startDate || new Date().toISOString(),
      endDate: data.endDate || new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString()
    };
    store.tournaments.push(newTrn);
    saveLocalStore(store);
    return newTrn;
  },

  async getLicenseStatus(): Promise<LicenseStatusDto> {
    try {
      const res = await fetch(`${getApiBase()}/license/status`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        return {
          isValid: Boolean(data.isValid ?? data.isLicensed ?? (!data.isExpired)),
          status: data.status || (data.isLicensed && !data.isExpired ? 'ACTIVE' : 'EXPIRED'),
          message: data.message || data.statusMessage || '',
          organizationName: data.organizationName || data.clientName || 'CricPulse Arena',
          licensedTo: data.licensedTo || data.clientEmail || '',
          plan: data.plan || data.planType || 'Commercial Pro',
          issuedAt: data.issuedAt,
          expiresAt: data.expiresAt,
          daysRemaining: data.daysRemaining ?? 365,
          maxMatches: data.maxMatches ?? -1,
          matchesPlayed: data.matchesPlayed ?? 0,
          features: data.features || ['LIVE_SCORING', 'BOX_CRICKET_CUSTOM_SQUADS', 'LAST_MAN_STANDING', 'TOURNAMENTS', 'ANALYTICS']
        };
      }
    } catch {
      // offline fallback
    }
    return {
      isValid: true,
      status: 'ACTIVE',
      message: 'Standalone Developer Mode Active',
      organizationName: 'CricPulse Community Arena',
      licensedTo: 'Evaluation User',
      plan: 'COMMERCIAL_ENTERPRISE',
      daysRemaining: 365,
      maxMatches: 9999,
      matchesPlayed: 0,
      features: ['LIVE_SCORING', 'BOX_CRICKET_CUSTOM_SQUADS', 'LAST_MAN_STANDING', 'TOURNAMENTS', 'ANALYTICS']
    };
  },

  async activateLicense(licenseKey: string): Promise<{ success: boolean; message: string; license?: LicenseStatusDto }> {
    try {
      const res = await fetch(`${getApiBase()}/license/activate?license=${encodeURIComponent(licenseKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey, encryptedLicenseKey: licenseKey })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'License activation failed');
      }
      const lic: LicenseStatusDto = {
        isValid: Boolean(data.isValid ?? data.isLicensed ?? (!data.isExpired)),
        status: data.status || (data.isLicensed && !data.isExpired ? 'ACTIVE' : 'EXPIRED'),
        message: data.message || data.statusMessage || '',
        organizationName: data.organizationName || data.clientName || 'CricPulse Arena',
        licensedTo: data.licensedTo || data.clientEmail || '',
        plan: data.plan || data.planType || 'Commercial Pro',
        issuedAt: data.issuedAt,
        expiresAt: data.expiresAt,
        daysRemaining: data.daysRemaining ?? 365,
        maxMatches: data.maxMatches ?? -1,
        matchesPlayed: data.matchesPlayed ?? 0,
        features: data.features || ['LIVE_SCORING', 'BOX_CRICKET_CUSTOM_SQUADS', 'LAST_MAN_STANDING', 'TOURNAMENTS', 'ANALYTICS']
      };
      return {
        success: true,
        message: data.message || data.statusMessage || 'License activated successfully',
        license: lic
      };
    } catch (err: any) {
      throw new Error(err.message || 'Network error during license activation');
    }
  },

  async generateLicense(dto: GenerateLicenseDto): Promise<{ success: boolean; licenseToken?: string; message: string; payload?: any }> {
    try {
      const res = await fetch(`${getApiBase()}/license/developer/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dto)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'License generation failed');
      }
      return data;
    } catch (err: any) {
      throw new Error(err.message || 'Failed to generate license');
    }
  },

  // ── Authentication API ───────────────────────────────────────────────────────
  async googleSignIn(idToken: string): Promise<{ token: string; user: AppUser }> {
    const res = await fetch(`${getApiBase()}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Google sign-in failed');
    return data;
  },

  async login(email: string, password: string): Promise<{ token: string; user: AppUser }> {
    const res = await fetch(`${getApiBase()}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    return data;
  },

  async register(name: string, email: string, password: string): Promise<{ token: string; user: AppUser }> {
    const res = await fetch(`${getApiBase()}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    return data;
  },

  async getMe(): Promise<AppUser> {
    const res = await fetch(`${getApiBase()}/auth/me`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Not authenticated');
    return res.json();
  },

  async getAllUsers(): Promise<AppUser[]> {
    const res = await fetch(`${getApiBase()}/auth/users`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to load users');
    return res.json();
  },

  async assignUserRole(userId: number, newRole: string): Promise<any> {
    const res = await fetch(`${getApiBase()}/auth/users/${userId}/role`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ targetUserId: userId, newRole })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update user role');
    return data;
  },

  // ── Match Expiry & Schedule ─────────────────────────────────────────────────
  async expireMatch(matchId: number, reason: string): Promise<any> {
    const res = await fetch(`${getApiBase()}/matches/${matchId}/expire`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ reason })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to expire match');
    return data;
  },

  async updateMatchSchedule(matchId: number, scheduledEndTime: string): Promise<any> {
    const res = await fetch(`${getApiBase()}/matches/${matchId}/schedule`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ scheduledEndTime })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to update match schedule');
    return data;
  },

  // ── Umpires API ─────────────────────────────────────────────────────────────
  async getUmpires(): Promise<Umpire[]> {
    try {
      const res = await fetch(`${getApiBase()}/umpires`, { headers: getAuthHeaders() });
      if (!res.ok) return [];
      return res.json();
    } catch {
      return [];
    }
  },

  async createUmpire(umpire: Partial<Umpire>): Promise<Umpire> {
    const res = await fetch(`${getApiBase()}/umpires`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(umpire)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to create umpire');
    return data;
  },

  async updateUmpire(id: number, umpire: Partial<Umpire>): Promise<Umpire> {
    const res = await fetch(`${getApiBase()}/umpires/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(umpire)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to update umpire');
    return data;
  },

  async deleteUmpire(id: number): Promise<boolean> {
    const res = await fetch(`${getApiBase()}/umpires/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return res.ok;
  },

  // ── Walk-in / On-site Player Addition for Local Turfs ────────────────────────
  async quickAddPlayerToTeam(teamId: number, player: { name: string; playerRole?: string; jerseyNo?: number }): Promise<Player> {
    const res = await fetch(`${getApiBase()}/players`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        name: player.name.trim(),
        teamId,
        playerRole: player.playerRole || 'All-Rounder',
        jerseyNo: player.jerseyNo || 99,
        battingStyle: 'Right Handed Bat',
        bowlingStyle: 'Right Arm Medium'
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to add player');
    return data;
  }
};
