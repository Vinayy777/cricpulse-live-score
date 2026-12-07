export interface Player {
  playerId: number;
  name: string;
  battingStyle: string;
  bowlingStyle: string;
  playerRole: string;
  avatarUrl?: string;
  jerseyNo?: number;
  isCaptain?: boolean;
  isWicketKeeper?: boolean;
}

export interface Team {
  teamId: number;
  name: string;
  shortName: string;
  logoUrl?: string;
  primaryColor?: string;
  players: Player[];
}

export interface Venue {
  venueId: number;
  name: string;
  address?: string;
  city: string;
  latitude?: number;
  longitude?: number;
  pitchType?: string;
  boundaryLength?: number | string;
  hasFloodlights?: boolean;
}

export interface Tournament {
  tournamentId: number;
  name: string;
  startDate?: string;
  endDate?: string;
  format: string;
}

export interface AppUser {
  userId: number;
  googleId?: string;
  email: string;
  name: string;
  avatarUrl?: string;
  role: 'Fan' | 'Scorer' | 'Umpire' | 'Admin' | 'SuperAdmin';
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export interface Umpire {
  umpireId: number;
  name: string;
  phoneNumber?: string;
  email?: string;
  isActive: boolean;
  createdAt?: string;
}

export interface MatchUmpire {
  matchUmpireId?: number;
  matchId?: number;
  umpireId: number;
  umpireName?: string;
  umpireRole: 'First' | 'Second' | 'ThirdUmpire';
}

export interface CricketMatch {
  matchId: number;
  tournamentId?: number;
  venueId: number;
  venueName?: string;
  city?: string;
  team1Id: number;
  team1?: Team;
  team2Id: number;
  team2?: Team;
  matchType: string;
  oversLimit: number;
  matchDate: string;
  tossWonBy?: number;
  tossDecision?: 'Bat' | 'Bowl';
  status: 'Scheduled' | 'Toss' | 'Live' | 'InningsBreak' | 'Completed' | 'Abandoned' | 'Expired';
  currentInningsId?: number;
  winnerTeamId?: number;
  resultSummary?: string;
  startedAt?: string;
  endedAt?: string;
  createdAt?: string;
  allowLastManStanding?: boolean;
  playersPerTeam?: number;
  team1PlayerIds?: number[];
  team2PlayerIds?: number[];
  team1CaptainId?: number;
  team1WicketKeeperId?: number;
  team2CaptainId?: number;
  team2WicketKeeperId?: number;
  scheduledEndTime?: string;
  expiredAt?: string;
  expiredReason?: string;
  umpires?: MatchUmpire[];
}

export interface CreateMatchDto {
  tournamentId?: number;
  venueId: number;
  team1Id: number;
  team2Id: number;
  matchType: string;
  oversLimit: number;
  matchDate: string;
  tossWonBy?: number;
  tossDecision?: 'Bat' | 'Bowl';
  allowLastManStanding?: boolean;
  playersPerTeam?: number;
  team1PlayerIds?: number[];
  team2PlayerIds?: number[];
  team1CaptainId?: number;
  team1WicketKeeperId?: number;
  team2CaptainId?: number;
  team2WicketKeeperId?: number;
  umpires?: { umpireId: number; umpireRole: 'First' | 'Second' | 'ThirdUmpire'; umpireName?: string }[];
}

export interface StartInningsDto {
  matchId: number;
  inningsNumber: number;
  battingTeamId: number;
  bowlingTeamId: number;
  strikerId: number;
  nonStrikerId?: number | null;
  openingBowlerId: number;
  targetRuns?: number;
}

export interface BattingScorecardItem {
  inningsId: number;
  playerId: number;
  playerName: string;
  battingPosition: number;
  runsScored: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  dismissalType?: string;
  bowlerId?: number;
  bowlerName?: string;
  fielderId?: number;
  fielderName?: string;
  strikeRate: number;
  isOnCrease?: boolean;
  isStriker?: boolean;
}

export interface BowlingScorecardItem {
  inningsId: number;
  playerId: number;
  playerName: string;
  legalBalls: number;
  oversBowled: number;
  maidens: number;
  runsConceded: number;
  wickets: number;
  wides: number;
  noBalls: number;
  economy: number;
  isCurrentBowler?: boolean;
}

export interface Delivery {
  deliveryId: number;
  inningsId: number;
  overNumber: number;
  ballNumber: number;
  batsmanId: number;
  batsmanName?: string;
  nonStrikerId?: number | null;
  nonStrikerName?: string;
  bowlerId: number;
  bowlerName?: string;
  runsScored: number;
  extraType?: 'Wide' | 'NoBall' | 'Bye' | 'LegBye' | 'Penalty' | null;
  extraRuns: number;
  isWicket: boolean;
  wicketType?: string;
  playerOutId?: number;
  playerOutName?: string;
  fielderId?: number;
  fielderName?: string;
  commentary?: string;
  isDeleted: boolean;
  createdAt: string;
}

export interface Innings {
  inningsId: number;
  matchId: number;
  inningsNumber: number;
  battingTeamId: number;
  battingTeamName: string;
  bowlingTeamId: number;
  bowlingTeamName: string;
  totalRuns: number;
  totalWickets: number;
  totalOvers: number;
  totalLegalBalls: number;
  extras: number;
  isCompleted: boolean;
  currentStrikerId?: number;
  currentNonStrikerId?: number;
  currentBowlerId?: number;
  targetRuns?: number;
  deliveries?: Delivery[];
  battingScorecard: BattingScorecardItem[];
  bowlingScorecard: BowlingScorecardItem[];
}

export interface ScorecardResponseDto {
  match: CricketMatch;
  currentInnings: Innings;
  allInnings: Innings[];
  currentStriker?: BattingScorecardItem;
  currentNonStriker?: BattingScorecardItem;
  currentBowler?: BowlingScorecardItem;
  recentDeliveries: Delivery[];
  currentRunRate: number;
  requiredRunRate?: number | null;
  runsNeeded?: number | null;
  ballsRemaining?: number | null;
  statusSummary: string;
}

export interface DeliveryInputDto {
  matchId: number;
  inningsId: number;
  overNumber: number;
  ballNumber: number;
  batsmanId: number;
  nonStrikerId?: number | null;
  bowlerId: number;
  runsScored: number;
  extraType?: string | null;
  extraRuns: number;
  isWicket: boolean;
  wicketType?: string | null;
  playerOutId?: number | null;
  fielderId?: number | null;
  commentary?: string | null;
  nextBatsmanId?: number | null;
}

export interface PointsTableItem {
  tournamentId: number;
  teamId: number;
  teamName: string;
  teamShortName: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  noResult: number;
  points: number;
  netRunRate: number;
}

export interface LicenseStatusDto {
  isValid: boolean;
  status: string;
  message: string;
  organizationName?: string;
  licensedTo?: string;
  plan: string;
  issuedAt?: string;
  expiresAt?: string;
  daysRemaining: number;
  maxMatches: number;
  matchesPlayed: number;
  features: string[];
}

export interface ActivateLicenseDto {
  licenseKey: string;
}

export interface GenerateLicenseDto {
  developerMasterPin: string;
  clientOrgName: string;
  clientContactEmail: string;
  plan: string;
  validDays: number;
  maxAllowedMatches: number;
  features?: string[];
}
