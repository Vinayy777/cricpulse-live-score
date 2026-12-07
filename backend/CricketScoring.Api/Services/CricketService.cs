using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using CricketScoring.Api.Models;

namespace CricketScoring.Api.Services
{
    public class CricketService : ICricketService
    {
        // Thread-safe in-memory data store (can also sync to SQL Server if connection string is configured)
        private readonly List<User> _users = new();
        private readonly List<Venue> _venues = new();
        private readonly List<Team> _teams = new();
        private readonly List<Player> _players = new();
        private readonly List<Tournament> _tournaments = new();
        private readonly List<CricketMatch> _matches = new();
        private readonly List<Innings> _innings = new();
        private readonly List<Delivery> _deliveries = new();
        private readonly List<PointsTableItem> _pointsTable = new();

        private int _deliveryIdCounter = 1;
        private int _matchIdCounter = 1;
        private int _inningsIdCounter = 1;
        private int _teamIdCounter = 1;
        private int _playerIdCounter = 1;
        private int _venueIdCounter = 1;

        private readonly object _lock = new();
        private readonly SqlDataRepository _repo;

        public CricketService(Microsoft.Extensions.Configuration.IConfiguration configuration)
        {
            _repo = new SqlDataRepository(configuration);
            InitData();
        }

        private void InitData()
        {
            try
            {
                if (_repo.IsConfigured && _repo.TestConnectionAsync().GetAwaiter().GetResult())
                {
                    var (venues, teams, players, tournaments, matches, innings, deliveries, pointsTable) = _repo.LoadAllDataAsync().GetAwaiter().GetResult();
                    if (teams.Count > 0 || matches.Count > 0)
                    {
                        lock (_lock)
                        {
                            _venues.AddRange(venues);
                            _teams.AddRange(teams);
                            _players.AddRange(players);
                            _tournaments.AddRange(tournaments);
                            _matches.AddRange(matches);
                            _innings.AddRange(innings);
                            _deliveries.AddRange(deliveries);
                            _pointsTable.AddRange(pointsTable);

                            _matchIdCounter = _matches.Any() ? _matches.Max(m => m.MatchId) + 1 : 1;
                            _teamIdCounter = _teams.Any() ? _teams.Max(t => t.TeamId) + 1 : 1;
                            _playerIdCounter = _players.Any() ? _players.Max(p => p.PlayerId) + 1 : 1;
                            _venueIdCounter = _venues.Any() ? _venues.Max(v => v.VenueId) + 1 : 1;
                            _inningsIdCounter = _innings.Any() ? _innings.Max(i => i.InningsId) + 1 : 1;
                            _deliveryIdCounter = _deliveries.Any() ? _deliveries.Max(d => d.DeliveryId) + 1 : 1;

                            foreach (var inn in _innings)
                            {
                                RecalculateInningsInternal(inn.InningsId);
                            }
                        }
                        return;
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[CricketService] SQL initialization fallback: {ex.Message}");
            }

            SeedInitialData();
        }

        private void SeedInitialData()
        {
            lock (_lock)
            {
                // Venues
                _venues.AddRange(new[]
                {
                    new Venue { VenueId = 1, Name = "Shivaji Park Turf Arena", Address = "Dadar West", City = "Mumbai", Latitude = 19.0269, Longitude = 72.8373 },
                    new Venue { VenueId = 2, Name = "Marine Drive Seaface Turf", Address = "Nariman Point", City = "Mumbai", Latitude = 18.9242, Longitude = 72.8223 },
                    new Venue { VenueId = 3, Name = "Koramangala Box Cricket Ground", Address = "5th Block", City = "Bangalore", Latitude = 12.9352, Longitude = 77.6245 },
                    new Venue { VenueId = 4, Name = "Connaught Sports Turf", Address = "CP", City = "Delhi", Latitude = 28.6304, Longitude = 77.2177 }
                });

                // Players - Mumbai Titans
                var p1 = new Player { PlayerId = 1, Name = "Rohit Verma", BattingStyle = "Right Handed Bat", BowlingStyle = "Right Arm Offbreak", PlayerRole = "Batsman", JerseyNo = 45, IsCaptain = true };
                var p2 = new Player { PlayerId = 2, Name = "Suraj Yadav", BattingStyle = "Right Handed Bat", BowlingStyle = "Right Arm Medium", PlayerRole = "Batsman", JerseyNo = 63 };
                var p3 = new Player { PlayerId = 3, Name = "Hardik Sen", BattingStyle = "Right Handed Bat", BowlingStyle = "Right Arm Fast-Medium", PlayerRole = "All-Rounder", JerseyNo = 33 };
                var p4 = new Player { PlayerId = 4, Name = "Kishan Rao", BattingStyle = "Left Handed Bat", BowlingStyle = "None", PlayerRole = "Wicket-Keeper", JerseyNo = 18, IsWicketKeeper = true };
                var p5 = new Player { PlayerId = 5, Name = "Jasprit Bumrah", BattingStyle = "Right Handed Bat", BowlingStyle = "Right Arm Fast", PlayerRole = "Bowler", JerseyNo = 93 };
                var p6 = new Player { PlayerId = 6, Name = "Varun Chakra", BattingStyle = "Right Handed Bat", BowlingStyle = "Right Arm Legbreak", PlayerRole = "Bowler", JerseyNo = 29 };

                // Players - Bangalore Blasters
                var p7 = new Player { PlayerId = 7, Name = "Virat Kohli", BattingStyle = "Right Handed Bat", BowlingStyle = "Right Arm Medium", PlayerRole = "Batsman", JerseyNo = 18, IsCaptain = true };
                var p8 = new Player { PlayerId = 8, Name = "Faf Duplessis", BattingStyle = "Right Handed Bat", BowlingStyle = "Right Arm Legbreak", PlayerRole = "Batsman", JerseyNo = 13 };
                var p9 = new Player { PlayerId = 9, Name = "Glenn Maxwell", BattingStyle = "Right Handed Bat", BowlingStyle = "Right Arm Offbreak", PlayerRole = "All-Rounder", JerseyNo = 32 };
                var p10 = new Player { PlayerId = 10, Name = "Dinesh Karthik", BattingStyle = "Right Handed Bat", BowlingStyle = "None", PlayerRole = "Wicket-Keeper", JerseyNo = 19, IsWicketKeeper = true };
                var p11 = new Player { PlayerId = 11, Name = "Mohammed Siraj", BattingStyle = "Right Handed Bat", BowlingStyle = "Right Arm Fast", PlayerRole = "Bowler", JerseyNo = 73 };
                var p12 = new Player { PlayerId = 12, Name = "Harshal Patel", BattingStyle = "Right Handed Bat", BowlingStyle = "Right Arm Medium-Fast", PlayerRole = "Bowler", JerseyNo = 8 };

                _players.AddRange(new[] { p1, p2, p3, p4, p5, p6, p7, p8, p9, p10, p11, p12 });
                _playerIdCounter = 13;

                // Teams
                var t1 = new Team { TeamId = 1, Name = "Mumbai Titans", ShortName = "MT", LogoUrl = "🏏", PrimaryColor = "#3b82f6", Players = new List<Player> { p1, p2, p3, p4, p5, p6 } };
                var t2 = new Team { TeamId = 2, Name = "Bangalore Blasters", ShortName = "BB", LogoUrl = "⚡", PrimaryColor = "#ef4444", Players = new List<Player> { p7, p8, p9, p10, p11, p12 } };
                var t3 = new Team { TeamId = 3, Name = "Chennai Royals", ShortName = "CR", LogoUrl = "🦁", PrimaryColor = "#eab308", Players = new List<Player>() };
                var t4 = new Team { TeamId = 4, Name = "Delhi Dynamos", ShortName = "DD", LogoUrl = "🦅", PrimaryColor = "#8b5cf6", Players = new List<Player>() };

                _teams.AddRange(new[] { t1, t2, t3, t4 });
                _teamIdCounter = 5;

                // Tournament
                var tournament = new Tournament
                {
                    TournamentId = 1,
                    Name = "Premier Turf League 2026",
                    StartDate = DateTime.UtcNow.AddDays(-2),
                    EndDate = DateTime.UtcNow.AddDays(10),
                    Format = "T20 League"
                };
                _tournaments.Add(tournament);

                // Points Table
                _pointsTable.AddRange(new[]
                {
                    new PointsTableItem { TournamentId = 1, TeamId = 1, TeamName = "Mumbai Titans", TeamShortName = "MT", Played = 2, Won = 2, Lost = 0, Points = 4, NetRunRate = 1.25 },
                    new PointsTableItem { TournamentId = 1, TeamId = 2, TeamName = "Bangalore Blasters", TeamShortName = "BB", Played = 2, Won = 1, Lost = 1, Points = 2, NetRunRate = 0.45 },
                    new PointsTableItem { TournamentId = 1, TeamId = 3, TeamName = "Chennai Royals", TeamShortName = "CR", Played = 2, Won = 1, Lost = 1, Points = 2, NetRunRate = -0.15 },
                    new PointsTableItem { TournamentId = 1, TeamId = 4, TeamName = "Delhi Dynamos", TeamShortName = "DD", Played = 2, Won = 0, Lost = 2, Points = 0, NetRunRate = -1.55 }
                });

                // Match #1: Mumbai Titans vs Bangalore Blasters (Live)
                var match = new CricketMatch
                {
                    MatchId = 1,
                    TournamentId = 1,
                    VenueId = 1,
                    VenueName = "Shivaji Park Turf Arena",
                    City = "Mumbai",
                    Team1Id = 1,
                    Team1 = t1,
                    Team2Id = 2,
                    Team2 = t2,
                    MatchType = "T20",
                    OversLimit = 20,
                    MatchDate = DateTime.UtcNow,
                    TossWonBy = 1,
                    TossDecision = "Bat",
                    Status = "Live",
                    CurrentInningsId = 1
                };
                _matches.Add(match);
                _matchIdCounter = 2;

                // Innings #1
                var innings1 = new Innings
                {
                    InningsId = 1,
                    MatchId = 1,
                    InningsNumber = 1,
                    BattingTeamId = 1,
                    BattingTeamName = "Mumbai Titans",
                    BowlingTeamId = 2,
                    BowlingTeamName = "Bangalore Blasters",
                    CurrentStrikerId = 1, // Rohit
                    CurrentNonStrikerId = 2, // Suraj
                    CurrentBowlerId = 11, // Siraj
                    TotalRuns = 0,
                    TotalWickets = 0,
                    TotalOvers = 0.0,
                    TotalLegalBalls = 0,
                    Extras = 0
                };
                _innings.Add(innings1);
                _inningsIdCounter = 2;

                // Add some initial deliveries to match #1 so it starts with interesting live data
                AddInitialDeliveries(1, 1, 1, 2, 11);
            }
        }

        private void AddInitialDeliveries(int matchId, int inningsId, int strikerId, int nonStrikerId, int bowlerId)
        {
            // Over 1 (Siraj bowling to Rohit and Suraj)
            // Ball 1: 1 run (Rohit) -> strike rotates to Suraj
            // Ball 2: 0 run (Suraj)
            // Ball 3: 4 runs (Suraj)
            // Ball 4: 1 run (Suraj) -> strike rotates to Rohit
            // Ball 5: Wide + 1 run (Extra: Wide, ExtraRuns: 1)
            // Ball 5 (re-bowl): 6 runs (Rohit)
            // Ball 6: 2 runs (Rohit)
            // End of over 1.
            var demoBalls = new (int batsmanId, int nonStrikerId, int runs, string? extraType, int extraRuns, bool isWicket, string? wicketType, string comm)[]
            {
                (1, 2, 1, null, 0, false, null, "Siraj to Rohit, 1 run, pushed to mid-on for a quick single"),
                (2, 1, 0, null, 0, false, null, "Siraj to Suraj, no run, solid forward defensive block"),
                (2, 1, 4, null, 0, false, null, "Siraj to Suraj, FOUR! Beautiful cover drive piercing the gap!"),
                (2, 1, 1, null, 0, false, null, "Siraj to Suraj, 1 run, guided toward third man"),
                (1, 2, 0, "Wide", 1, false, null, "Siraj to Rohit, 1 wide, straying down the leg side"),
                (1, 2, 6, null, 0, false, null, "Siraj to Rohit, SIX! Smashed over deep mid-wicket for a maximum!"),
                (1, 2, 2, null, 0, false, null, "Siraj to Rohit, 2 runs, flicked off the pads, good running between wickets")
            };

            int overNum = 1;
            int ballNum = 1;
            foreach (var b in demoBalls)
            {
                var del = new Delivery
                {
                    DeliveryId = _deliveryIdCounter++,
                    InningsId = inningsId,
                    OverNumber = overNum,
                    BallNumber = ballNum,
                    BatsmanId = b.batsmanId,
                    BatsmanName = _players.FirstOrDefault(p => p.PlayerId == b.batsmanId)?.Name,
                    NonStrikerId = b.nonStrikerId,
                    NonStrikerName = _players.FirstOrDefault(p => p.PlayerId == b.nonStrikerId)?.Name,
                    BowlerId = bowlerId,
                    BowlerName = _players.FirstOrDefault(p => p.PlayerId == bowlerId)?.Name,
                    RunsScored = b.runs,
                    ExtraType = b.extraType,
                    ExtraRuns = b.extraRuns,
                    IsWicket = b.isWicket,
                    WicketType = b.wicketType,
                    Commentary = b.comm,
                    IsDeleted = false,
                    CreatedAt = DateTime.UtcNow.AddMinutes(-5 + ballNum)
                };
                _deliveries.Add(del);
                if (b.extraType != "Wide" && b.extraType != "NoBall")
                {
                    ballNum++;
                }
            }

            RecalculateInningsInternal(inningsId);
        }

        public Task<List<CricketMatch>> GetMatchesAsync(string? status = null, DateTime? fromDate = null, DateTime? toDate = null, string? dateFilter = null)
        {
            lock (_lock)
            {
                var query = _matches.AsQueryable();
                if (!string.IsNullOrEmpty(status))
                {
                    query = query.Where(m => m.Status.Equals(status, StringComparison.OrdinalIgnoreCase));
                }

                if (!string.IsNullOrEmpty(dateFilter))
                {
                    var today = DateTime.UtcNow.Date;
                    if (dateFilter.Equals("today", StringComparison.OrdinalIgnoreCase))
                    {
                        query = query.Where(m => m.MatchDate.Date == today);
                    }
                    else if (dateFilter.Equals("upcoming", StringComparison.OrdinalIgnoreCase))
                    {
                        query = query.Where(m => m.MatchDate.Date > today || m.Status == "Scheduled");
                    }
                    else if (dateFilter.Equals("past", StringComparison.OrdinalIgnoreCase))
                    {
                        query = query.Where(m => m.Status == "Completed" || m.Status == "Abandoned" || m.MatchDate.Date < today);
                    }
                }

                if (fromDate.HasValue)
                {
                    query = query.Where(m => m.MatchDate.Date >= fromDate.Value.Date);
                }
                if (toDate.HasValue)
                {
                    query = query.Where(m => m.MatchDate.Date <= toDate.Value.Date);
                }

                var list = query.OrderByDescending(m => m.MatchDate).ThenByDescending(m => m.MatchId).ToList();
                foreach (var m in list)
                {
                    m.Team1 = _teams.FirstOrDefault(t => t.TeamId == m.Team1Id);
                    m.Team2 = _teams.FirstOrDefault(t => t.TeamId == m.Team2Id);
                }
                return Task.FromResult(list);
            }
        }

        public Task<CricketMatch?> GetMatchByIdAsync(int matchId)
        {
            lock (_lock)
            {
                var m = _matches.FirstOrDefault(x => x.MatchId == matchId);
                if (m != null)
                {
                    m.Team1 = _teams.FirstOrDefault(t => t.TeamId == m.Team1Id);
                    m.Team2 = _teams.FirstOrDefault(t => t.TeamId == m.Team2Id);
                }
                return Task.FromResult(m);
            }
        }

        public Task<ScorecardResponseDto?> GetScorecardAsync(int matchId)
        {
            lock (_lock)
            {
                var match = _matches.FirstOrDefault(m => m.MatchId == matchId);
                if (match == null) return Task.FromResult<ScorecardResponseDto?>(null);

                match.Team1 = _teams.FirstOrDefault(t => t.TeamId == match.Team1Id);
                match.Team2 = _teams.FirstOrDefault(t => t.TeamId == match.Team2Id);

                var allInnings = _innings.Where(i => i.MatchId == matchId).OrderBy(i => i.InningsNumber).ToList();
                var currentInnings = allInnings.FirstOrDefault(i => i.InningsId == match.CurrentInningsId) 
                                     ?? allInnings.LastOrDefault() 
                                     ?? new Innings();

                var recentDeliveries = _deliveries
                    .Where(d => d.InningsId == currentInnings.InningsId && !d.IsDeleted)
                    .OrderByDescending(d => d.DeliveryId)
                    .Take(18)
                    .ToList();

                var striker = currentInnings.BattingScorecard.FirstOrDefault(b => b.PlayerId == currentInnings.CurrentStrikerId);
                if (striker != null)
                {
                    striker.IsOnCrease = true;
                    striker.IsStriker = true;
                }

                var nonStriker = currentInnings.BattingScorecard.FirstOrDefault(b => b.PlayerId == currentInnings.CurrentNonStrikerId);
                if (nonStriker != null)
                {
                    nonStriker.IsOnCrease = true;
                    nonStriker.IsStriker = false;
                }

                var bowler = currentInnings.BowlingScorecard.FirstOrDefault(b => b.PlayerId == currentInnings.CurrentBowlerId);
                if (bowler != null)
                {
                    bowler.IsCurrentBowler = true;
                }

                double crr = currentInnings.TotalLegalBalls > 0 
                    ? (currentInnings.TotalRuns / (currentInnings.TotalLegalBalls / 6.0)) 
                    : 0.0;

                double? rrr = null;
                int? runsNeeded = null;
                int? ballsRemaining = null;

                if (currentInnings.InningsNumber == 2 && currentInnings.TargetRuns.HasValue)
                {
                    runsNeeded = Math.Max(0, currentInnings.TargetRuns.Value - currentInnings.TotalRuns);
                    int totalMatchBalls = match.OversLimit * 6;
                    ballsRemaining = Math.Max(0, totalMatchBalls - currentInnings.TotalLegalBalls);
                    if (ballsRemaining > 0)
                    {
                        rrr = (runsNeeded.Value * 6.0) / ballsRemaining.Value;
                    }
                }

                string statusSummary = match.Status switch
                {
                    "Live" => currentInnings.InningsNumber == 2 && currentInnings.TargetRuns.HasValue
                        ? $"{currentInnings.BattingTeamName} need {runsNeeded} runs in {ballsRemaining} balls"
                        : $"{currentInnings.BattingTeamName} elected to bat first",
                    "Completed" => match.ResultSummary ?? "Match finished",
                    "Scheduled" => $"Match starts at {match.MatchDate:g}",
                    _ => match.Status
                };

                var dto = new ScorecardResponseDto
                {
                    Match = match,
                    CurrentInnings = currentInnings,
                    AllInnings = allInnings,
                    CurrentStriker = striker,
                    CurrentNonStriker = nonStriker,
                    CurrentBowler = bowler,
                    RecentDeliveries = recentDeliveries,
                    CurrentRunRate = Math.Round(crr, 2),
                    RequiredRunRate = rrr.HasValue ? Math.Round(rrr.Value, 2) : null,
                    RunsNeeded = runsNeeded,
                    BallsRemaining = ballsRemaining,
                    StatusSummary = statusSummary
                };

                return Task.FromResult<ScorecardResponseDto?>(dto);
            }
        }

        public async Task<CricketMatch> CreateMatchAsync(CreateMatchDto dto)
        {
            CricketMatch match;
            Innings inn;
            lock (_lock)
            {
                var venue = _venues.FirstOrDefault(v => v.VenueId == dto.VenueId);
                var t1 = _teams.FirstOrDefault(t => t.TeamId == dto.Team1Id);
                var t2 = _teams.FirstOrDefault(t => t.TeamId == dto.Team2Id);

                // Validation: squad selection & team size limits (min 2, max 11 players per team)
                var t1Squad = (dto.Team1PlayerIds != null && dto.Team1PlayerIds.Count > 0)
                    ? dto.Team1PlayerIds
                    : (t1?.Players.Select(p => p.PlayerId).Take(dto.PlayersPerTeam > 0 ? dto.PlayersPerTeam : 11).ToList() ?? new List<int>());

                var t2Squad = (dto.Team2PlayerIds != null && dto.Team2PlayerIds.Count > 0)
                    ? dto.Team2PlayerIds
                    : (t2?.Players.Select(p => p.PlayerId).Take(dto.PlayersPerTeam > 0 ? dto.PlayersPerTeam : 11).ToList() ?? new List<int>());

                if (t1Squad.Count < 2)
                {
                    throw new InvalidOperationException($"Team '{t1?.Name ?? "Team 1"}' has only {t1Squad.Count} players. Minimum 2 players required to start a match.");
                }
                if (t2Squad.Count < 2)
                {
                    throw new InvalidOperationException($"Team '{t2?.Name ?? "Team 2"}' has only {t2Squad.Count} players. Minimum 2 players required to start a match.");
                }
                if (t1Squad.Count > 11 || t2Squad.Count > 11)
                {
                    throw new InvalidOperationException("A team cannot have more than 11 players in a match.");
                }

                int playersPerTeam = dto.PlayersPerTeam > 0 ? dto.PlayersPerTeam : Math.Max(t1Squad.Count, t2Squad.Count);

                match = new CricketMatch
                {
                    MatchId = _matchIdCounter++,
                    TournamentId = dto.TournamentId,
                    VenueId = dto.VenueId,
                    VenueName = venue?.Name ?? "Turf Ground",
                    City = venue?.City ?? "Mumbai",
                    Team1Id = dto.Team1Id,
                    Team1 = t1,
                    Team2Id = dto.Team2Id,
                    Team2 = t2,
                    MatchType = dto.MatchType,
                    OversLimit = dto.OversLimit,
                    MatchDate = dto.MatchDate,
                    Status = "Scheduled",
                    AllowLastManStanding = dto.AllowLastManStanding,
                    PlayersPerTeam = playersPerTeam,
                    Team1PlayerIds = t1Squad,
                    Team2PlayerIds = t2Squad,
                    Team1CaptainId = dto.Team1CaptainId,
                    Team1WicketKeeperId = dto.Team1WicketKeeperId,
                    Team2CaptainId = dto.Team2CaptainId,
                    Team2WicketKeeperId = dto.Team2WicketKeeperId,
                    CreatedAt = DateTime.UtcNow
                };

                // Map Umpires (optional, 0, 1, 2, or up to 3 umpires; not more than 3)
                if (dto.Umpires != null && dto.Umpires.Count > 0)
                {
                    var selectedUmpires = dto.Umpires.Where(u => u.UmpireId > 0).Take(3).ToList();
                    var seenUmpireIds = new HashSet<int>();
                    foreach (var u in selectedUmpires)
                    {
                        if (seenUmpireIds.Add(u.UmpireId))
                        {
                            var uInfo = _umpires.FirstOrDefault(x => x.UmpireId == u.UmpireId);
                            match.Umpires.Add(new MatchUmpire
                            {
                                MatchId = match.MatchId,
                                UmpireId = u.UmpireId,
                                UmpireName = !string.IsNullOrEmpty(uInfo?.Name) ? uInfo.Name : (!string.IsNullOrEmpty(u.UmpireName) ? u.UmpireName : "Official Umpire"),
                                UmpireRole = string.IsNullOrEmpty(u.UmpireRole) ? "First" : u.UmpireRole
                            });
                        }
                    }
                }

                // Handle Toss if provided at creation
                int battingTeamId = dto.Team1Id;
                int bowlingTeamId = dto.Team2Id;
                if (dto.TossWonBy.HasValue && !string.IsNullOrEmpty(dto.TossDecision))
                {
                    match.TossWonBy = dto.TossWonBy.Value;
                    match.TossDecision = dto.TossDecision;
                    match.Status = "Live";
                    if (dto.TossDecision.Equals("Bat", System.StringComparison.OrdinalIgnoreCase))
                    {
                        battingTeamId = dto.TossWonBy.Value;
                        bowlingTeamId = dto.TossWonBy.Value == dto.Team1Id ? dto.Team2Id : dto.Team1Id;
                    }
                    else
                    {
                        bowlingTeamId = dto.TossWonBy.Value;
                        battingTeamId = dto.TossWonBy.Value == dto.Team1Id ? dto.Team2Id : dto.Team1Id;
                    }
                }

                var battingSquad = battingTeamId == dto.Team1Id ? t1Squad : t2Squad;
                var bowlingSquad = bowlingTeamId == dto.Team1Id ? t1Squad : t2Squad;
                var teamBat = _teams.FirstOrDefault(t => t.TeamId == battingTeamId);
                var teamBowl = _teams.FirstOrDefault(t => t.TeamId == bowlingTeamId);

                inn = new Innings
                {
                    InningsId = _inningsIdCounter++,
                    MatchId = match.MatchId,
                    InningsNumber = 1,
                    BattingTeamId = battingTeamId,
                    BattingTeamName = teamBat?.Name ?? "Team 1",
                    BowlingTeamId = bowlingTeamId,
                    BowlingTeamName = teamBowl?.Name ?? "Team 2",
                    CurrentStrikerId = battingSquad.ElementAtOrDefault(0),
                    CurrentNonStrikerId = battingSquad.ElementAtOrDefault(1),
                    CurrentBowlerId = bowlingSquad.LastOrDefault(),
                    StartedAt = DateTime.UtcNow
                };

                match.CurrentInningsId = inn.InningsId;
                _matches.Insert(0, match);
                _innings.Add(inn);
            }

            var (dbMatchId, dbInningsId) = await _repo.SaveMatchAsync(match, inn);
            if (dbMatchId > 0 && dbInningsId > 0)
            {
                lock (_lock)
                {
                    match.MatchId = dbMatchId;
                    match.CurrentInningsId = dbInningsId;
                    inn.InningsId = dbInningsId;
                    inn.MatchId = dbMatchId;
                }
            }

            return match;
        }

        public async Task<CricketMatch?> RecordTossAsync(int matchId, RecordTossDto dto)
        {
            CricketMatch? match;
            lock (_lock)
            {
                match = _matches.FirstOrDefault(m => m.MatchId == matchId);
                if (match == null) return null;

                match.TossWonBy = dto.TossWonBy;
                match.TossDecision = dto.TossDecision;
                match.Status = "Toss";
                match.StartedAt = DateTime.UtcNow;

                int battingTeamId;
                int bowlingTeamId;

                if (dto.TossDecision.Equals("Bat", StringComparison.OrdinalIgnoreCase))
                {
                    battingTeamId = dto.TossWonBy;
                    bowlingTeamId = dto.TossWonBy == match.Team1Id ? match.Team2Id : match.Team1Id;
                }
                else
                {
                    bowlingTeamId = dto.TossWonBy;
                    battingTeamId = dto.TossWonBy == match.Team1Id ? match.Team2Id : match.Team1Id;
                }

                // Prepare Innings 1
                var teamBat = _teams.FirstOrDefault(t => t.TeamId == battingTeamId);
                var teamBowl = _teams.FirstOrDefault(t => t.TeamId == bowlingTeamId);

                var inn = _innings.FirstOrDefault(i => i.MatchId == matchId && i.InningsNumber == 1);
                if (inn == null)
                {
                    inn = new Innings
                    {
                        InningsId = _inningsIdCounter++,
                        MatchId = matchId,
                        InningsNumber = 1,
                        BattingTeamId = battingTeamId,
                        BattingTeamName = teamBat?.Name ?? "Batting Team",
                        BowlingTeamId = bowlingTeamId,
                        BowlingTeamName = teamBowl?.Name ?? "Bowling Team",
                        CurrentStrikerId = teamBat?.Players.ElementAtOrDefault(0)?.PlayerId,
                        CurrentNonStrikerId = teamBat?.Players.ElementAtOrDefault(1)?.PlayerId,
                        CurrentBowlerId = teamBowl?.Players.ElementAtOrDefault(4)?.PlayerId,
                        StartedAt = DateTime.UtcNow
                    };
                    _innings.Add(inn);
                }
                else
                {
                    inn.BattingTeamId = battingTeamId;
                    inn.BattingTeamName = teamBat?.Name ?? "Batting Team";
                    inn.BowlingTeamId = bowlingTeamId;
                    inn.BowlingTeamName = teamBowl?.Name ?? "Bowling Team";
                    inn.CurrentStrikerId = teamBat?.Players.ElementAtOrDefault(0)?.PlayerId;
                    inn.CurrentNonStrikerId = teamBat?.Players.ElementAtOrDefault(1)?.PlayerId;
                    inn.CurrentBowlerId = teamBowl?.Players.ElementAtOrDefault(4)?.PlayerId;
                }

                match.CurrentInningsId = inn.InningsId;
                match.Status = "Live";

                RecalculateInningsInternal(inn.InningsId);
            }

            _ = Task.Run(async () => await _repo.SaveTossAsync(matchId, dto.TossWonBy, dto.TossDecision));
            return match;
        }

        public async Task<Innings?> StartInningsAsync(StartInningsDto dto)
        {
            Innings innToProcess;
            lock (_lock)
            {
                var match = _matches.FirstOrDefault(m => m.MatchId == dto.MatchId);
                if (match == null) return null;

                var teamBat = _teams.FirstOrDefault(t => t.TeamId == dto.BattingTeamId);
                var teamBowl = _teams.FirstOrDefault(t => t.TeamId == dto.BowlingTeamId);

                var existingInn = _innings.FirstOrDefault(i => i.MatchId == dto.MatchId && i.InningsNumber == dto.InningsNumber);
                if (existingInn != null)
                {
                    existingInn.BattingTeamId = dto.BattingTeamId;
                    existingInn.BattingTeamName = teamBat?.Name ?? existingInn.BattingTeamName;
                    existingInn.BowlingTeamId = dto.BowlingTeamId;
                    existingInn.BowlingTeamName = teamBowl?.Name ?? existingInn.BowlingTeamName;
                    existingInn.CurrentStrikerId = dto.StrikerId;
                    existingInn.CurrentNonStrikerId = dto.NonStrikerId;
                    existingInn.CurrentBowlerId = dto.OpeningBowlerId;
                    if (dto.TargetRuns.HasValue) existingInn.TargetRuns = dto.TargetRuns.Value;
                    existingInn.StartedAt = DateTime.UtcNow;

                    match.CurrentInningsId = existingInn.InningsId;
                    match.Status = "Live";

                    RecalculateInningsInternal(existingInn.InningsId);
                    innToProcess = existingInn;
                }
                else
                {
                    var inn = new Innings
                    {
                        InningsId = _inningsIdCounter++,
                        MatchId = dto.MatchId,
                        InningsNumber = dto.InningsNumber,
                        BattingTeamId = dto.BattingTeamId,
                        BattingTeamName = teamBat?.Name ?? "Batting Team",
                        BowlingTeamId = dto.BowlingTeamId,
                        BowlingTeamName = teamBowl?.Name ?? "Bowling Team",
                        CurrentStrikerId = dto.StrikerId,
                        CurrentNonStrikerId = dto.NonStrikerId,
                        CurrentBowlerId = dto.OpeningBowlerId,
                        TargetRuns = dto.TargetRuns,
                        StartedAt = DateTime.UtcNow
                    };

                    _innings.Add(inn);
                    match.CurrentInningsId = inn.InningsId;
                    match.Status = "Live";

                    RecalculateInningsInternal(inn.InningsId);
                    innToProcess = inn;
                }
            }

            int dbInningsId = await _repo.SaveInningsAsync(innToProcess);
            if (dbInningsId > 0)
            {
                lock (_lock)
                {
                    innToProcess.InningsId = dbInningsId;
                    var match = _matches.FirstOrDefault(m => m.MatchId == innToProcess.MatchId);
                    if (match != null) match.CurrentInningsId = dbInningsId;
                }
            }

            return innToProcess;
        }

        public async Task<ScorecardResponseDto> AddDeliveryAsync(DeliveryInputDto dto)
        {
            lock (_lock)
            {
                var inn = _innings.FirstOrDefault(i => i.InningsId == dto.InningsId);
                if (inn == null) throw new ArgumentException("Innings not found");

                var batsman = _players.FirstOrDefault(p => p.PlayerId == dto.BatsmanId);
                var nonStriker = dto.NonStrikerId.HasValue ? _players.FirstOrDefault(p => p.PlayerId == dto.NonStrikerId.Value) : null;
                var bowler = _players.FirstOrDefault(p => p.PlayerId == dto.BowlerId);
                var playerOut = dto.PlayerOutId.HasValue ? _players.FirstOrDefault(p => p.PlayerId == dto.PlayerOutId.Value) : null;
                var fielder = dto.FielderId.HasValue ? _players.FirstOrDefault(p => p.PlayerId == dto.FielderId.Value) : null;

                bool isLegal = dto.ExtraType != "Wide" && dto.ExtraType != "NoBall";

                // Generate automatic commentary if empty
                string commentary = dto.Commentary ?? GenerateCommentary(bowler?.Name, batsman?.Name, dto);

                var delivery = new Delivery
                {
                    DeliveryId = _deliveryIdCounter++,
                    InningsId = dto.InningsId,
                    OverNumber = (inn.TotalLegalBalls / 6) + 1,
                    BallNumber = (inn.TotalLegalBalls % 6) + 1,
                    BatsmanId = dto.BatsmanId,
                    BatsmanName = batsman?.Name,
                    NonStrikerId = dto.NonStrikerId,
                    NonStrikerName = nonStriker?.Name,
                    BowlerId = dto.BowlerId,
                    BowlerName = bowler?.Name,
                    RunsScored = dto.RunsScored,
                    ExtraType = dto.ExtraType,
                    ExtraRuns = dto.ExtraRuns,
                    IsWicket = dto.IsWicket,
                    WicketType = dto.WicketType,
                    PlayerOutId = dto.PlayerOutId,
                    PlayerOutName = playerOut?.Name,
                    FielderId = dto.FielderId,
                    FielderName = fielder?.Name,
                    Commentary = commentary,
                    IsDeleted = false,
                    CreatedAt = DateTime.UtcNow
                };

                _deliveries.Add(delivery);

                // --- STRIKE ROTATION & INNINGS LOGIC ---
                var match = _matches.FirstOrDefault(m => m.MatchId == inn.MatchId);
                bool allowLMS = match?.AllowLastManStanding ?? false;

                int currentStriker = dto.BatsmanId;
                int? currentNonStriker = dto.NonStrikerId;

                // 1. If wicket fell
                if (dto.IsWicket)
                {
                    if (dto.NextBatsmanId.HasValue)
                    {
                        if (dto.PlayerOutId == currentNonStriker)
                        {
                            currentNonStriker = dto.NextBatsmanId.Value;
                        }
                        else
                        {
                            currentStriker = dto.NextBatsmanId.Value;
                        }
                    }
                    else if (allowLMS)
                    {
                        // Lone batsman remaining: non-striker becomes striker or vice versa
                        if (dto.PlayerOutId == currentStriker)
                        {
                            if (currentNonStriker.HasValue)
                            {
                                currentStriker = currentNonStriker.Value;
                            }
                        }
                        currentNonStriker = null;
                    }
                }

                // If non-striker exists, normal strike rotation applies
                if (currentNonStriker.HasValue && currentNonStriker.Value != currentStriker)
                {
                    // 2. Odd runs strike swap (1s, 3s, 5s)
                    int totalRunsThisBall = dto.RunsScored + (dto.ExtraType == "Bye" || dto.ExtraType == "LegBye" ? dto.ExtraRuns : 0);
                    if (totalRunsThisBall % 2 != 0)
                    {
                        (currentStriker, currentNonStriker) = (currentNonStriker.Value, currentStriker);
                    }

                    // 3. End of over strike swap (if 6th legal ball completed)
                    int newLegalBalls = inn.TotalLegalBalls + (isLegal ? 1 : 0);
                    if (isLegal && (newLegalBalls % 6 == 0))
                    {
                        // Over completed: swap strike for start of next over
                        (currentStriker, currentNonStriker) = (currentNonStriker.Value, currentStriker);
                    }
                }
                else
                {
                    // Single batsman mode (LMS): lone player keeps strike regardless of runs or end of over
                    currentNonStriker = null;
                }

                inn.CurrentStrikerId = currentStriker;
                inn.CurrentNonStrikerId = currentNonStriker;

                RecalculateInningsInternal(dto.InningsId);

                var deliveryToSave = delivery;
                var innToSave = inn;
                var matchToSave = _matches.FirstOrDefault(m => m.MatchId == dto.MatchId);
                _ = Task.Run(async () => await _repo.SaveDeliveryAsync(deliveryToSave, innToSave, matchToSave));
            }

            return (await GetScorecardAsync(dto.MatchId))!;
        }

        public async Task<ScorecardResponseDto> UndoDeliveryAsync(int matchId, int inningsId)
        {
            Delivery? lastDelivery = null;
            Innings? innToSave = null;
            lock (_lock)
            {
                lastDelivery = _deliveries
                    .Where(d => d.InningsId == inningsId && !d.IsDeleted)
                    .OrderByDescending(d => d.DeliveryId)
                    .FirstOrDefault();

                if (lastDelivery != null)
                {
                    lastDelivery.IsDeleted = true;
                    RecalculateInningsInternal(inningsId);
                    innToSave = _innings.FirstOrDefault(i => i.InningsId == inningsId);
                }
            }

            if (lastDelivery != null && innToSave != null)
            {
                int delId = lastDelivery.DeliveryId;
                _ = Task.Run(async () => await _repo.SaveUndoDeliveryAsync(delId, innToSave));
            }

            return (await GetScorecardAsync(matchId))!;
        }

        public async Task<ScorecardResponseDto> SwapStrikeAsync(int matchId, int inningsId)
        {
            Innings? innToSave = null;
            lock (_lock)
            {
                var inn = _innings.FirstOrDefault(i => i.InningsId == inningsId);
                if (inn != null && inn.CurrentStrikerId.HasValue && inn.CurrentNonStrikerId.HasValue)
                {
                    (inn.CurrentStrikerId, inn.CurrentNonStrikerId) = (inn.CurrentNonStrikerId, inn.CurrentStrikerId);
                    innToSave = inn;
                }
            }

            if (innToSave != null)
            {
                _ = Task.Run(async () => await _repo.SaveInningsStrikeOrBowlerAsync(innToSave));
            }

            return (await GetScorecardAsync(matchId))!;
        }

        public async Task<ScorecardResponseDto> ChangeBowlerAsync(int matchId, int inningsId, int bowlerId)
        {
            Innings? innToSave = null;
            lock (_lock)
            {
                var inn = _innings.FirstOrDefault(i => i.InningsId == inningsId);
                if (inn != null)
                {
                    inn.CurrentBowlerId = bowlerId;
                    innToSave = inn;
                }
            }

            if (innToSave != null)
            {
                _ = Task.Run(async () => await _repo.SaveInningsStrikeOrBowlerAsync(innToSave));
            }

            return (await GetScorecardAsync(matchId))!;
        }

        private void RecalculateInningsInternal(int inningsId)
        {
            var inn = _innings.FirstOrDefault(i => i.InningsId == inningsId);
            if (inn == null) return;

            var match = _matches.FirstOrDefault(m => m.MatchId == inn.MatchId);

            var activeDeliveries = _deliveries.Where(d => d.InningsId == inningsId && !d.IsDeleted).ToList();

            // A. Totals
            int runs = activeDeliveries.Sum(d => d.RunsScored + d.ExtraRuns);
            int wickets = activeDeliveries.Count(d => d.IsWicket);
            int legalBalls = activeDeliveries.Count(d => d.ExtraType != "Wide" && d.ExtraType != "NoBall");
            int extras = activeDeliveries.Sum(d => d.ExtraRuns);

            inn.TotalRuns = runs;
            inn.TotalWickets = wickets;
            inn.TotalLegalBalls = legalBalls;
            inn.TotalOvers = (legalBalls / 6) + (legalBalls % 6) / 10.0;
            inn.Extras = extras;

            // B. Batting Scorecard
            var battingCards = new List<BattingScorecardItem>();
            var batsmanGroups = activeDeliveries.GroupBy(d => d.BatsmanId);

            foreach (var g in batsmanGroups)
            {
                var player = _players.FirstOrDefault(p => p.PlayerId == g.Key);
                var item = new BattingScorecardItem
                {
                    InningsId = inningsId,
                    PlayerId = g.Key,
                    PlayerName = player?.Name ?? $"Player #{g.Key}",
                    RunsScored = g.Sum(d => d.RunsScored),
                    BallsFaced = g.Count(d => d.ExtraType != "Wide"),
                    Fours = g.Count(d => d.RunsScored == 4),
                    Sixes = g.Count(d => d.RunsScored == 6),
                    IsOut = false
                };

                // Check dismissals
                var dismissalDelivery = activeDeliveries.FirstOrDefault(d => d.IsWicket && d.PlayerOutId == g.Key);
                if (dismissalDelivery != null)
                {
                    item.IsOut = true;
                    item.DismissalType = dismissalDelivery.WicketType;
                    item.BowlerId = dismissalDelivery.BowlerId;
                    item.BowlerName = dismissalDelivery.BowlerName;
                    item.FielderId = dismissalDelivery.FielderId;
                    item.FielderName = dismissalDelivery.FielderName;
                }

                battingCards.Add(item);
            }

            // Include current striker & non-striker even if 0 balls faced
            if (inn.CurrentStrikerId.HasValue && !battingCards.Any(b => b.PlayerId == inn.CurrentStrikerId.Value))
            {
                var p = _players.FirstOrDefault(x => x.PlayerId == inn.CurrentStrikerId.Value);
                battingCards.Add(new BattingScorecardItem { InningsId = inningsId, PlayerId = inn.CurrentStrikerId.Value, PlayerName = p?.Name ?? "Striker" });
            }
            if (inn.CurrentNonStrikerId.HasValue && !battingCards.Any(b => b.PlayerId == inn.CurrentNonStrikerId.Value))
            {
                var p = _players.FirstOrDefault(x => x.PlayerId == inn.CurrentNonStrikerId.Value);
                battingCards.Add(new BattingScorecardItem { InningsId = inningsId, PlayerId = inn.CurrentNonStrikerId.Value, PlayerName = p?.Name ?? "Non-Striker" });
            }

            inn.BattingScorecard = battingCards.OrderBy(b => b.IsOut ? 1 : 0).ThenBy(b => b.PlayerId).ToList();

            // C. Bowling Scorecard
            var bowlingCards = new List<BowlingScorecardItem>();
            var bowlerGroups = activeDeliveries.GroupBy(d => d.BowlerId);

            foreach (var g in bowlerGroups)
            {
                var player = _players.FirstOrDefault(p => p.PlayerId == g.Key);
                int bowlerLegalBalls = g.Count(d => d.ExtraType != "Wide" && d.ExtraType != "NoBall");
                int bowlerRunsConceded = g.Sum(d => d.RunsScored + (d.ExtraType == "Wide" || d.ExtraType == "NoBall" ? d.ExtraRuns : 0));
                int bowlerWickets = g.Count(d => d.IsWicket && d.WicketType != "RunOut" && d.WicketType != "TimedOut" && d.WicketType != "RetiredHurt");

                var item = new BowlingScorecardItem
                {
                    InningsId = inningsId,
                    PlayerId = g.Key,
                    PlayerName = player?.Name ?? $"Bowler #{g.Key}",
                    LegalBalls = bowlerLegalBalls,
                    OversBowled = (bowlerLegalBalls / 6) + (bowlerLegalBalls % 6) / 10.0,
                    RunsConceded = bowlerRunsConceded,
                    Wickets = bowlerWickets,
                    Wides = g.Count(d => d.ExtraType == "Wide"),
                    NoBalls = g.Count(d => d.ExtraType == "NoBall")
                };
                bowlingCards.Add(item);
            }

            if (inn.CurrentBowlerId.HasValue && !bowlingCards.Any(b => b.PlayerId == inn.CurrentBowlerId.Value))
            {
                var p = _players.FirstOrDefault(x => x.PlayerId == inn.CurrentBowlerId.Value);
                bowlingCards.Add(new BowlingScorecardItem { InningsId = inningsId, PlayerId = inn.CurrentBowlerId.Value, PlayerName = p?.Name ?? "Bowler" });
            }

            inn.BowlingScorecard = bowlingCards;

            // D. Match & Innings Completion Checks
            if (match != null)
            {
                int oversLimit = match.OversLimit;
                int squadSize = (inn.BattingTeamId == match.Team1Id ? match.Team1PlayerIds?.Count : match.Team2PlayerIds?.Count) 
                                ?? (match.PlayersPerTeam > 0 ? match.PlayersPerTeam : 11);
                if (squadSize <= 0) squadSize = 11;
                int allOutWickets = match.AllowLastManStanding ? squadSize : Math.Max(1, squadSize - 1);

                // If LMS is enabled and 1 batsman remains (wickets == squadSize - 1), ensure lone batsman state
                if (match.AllowLastManStanding && wickets == (squadSize - 1) && inn.CurrentNonStrikerId.HasValue)
                {
                    inn.CurrentNonStrikerId = null;
                }

                if (inn.InningsNumber == 1)
                {
                    if (wickets >= allOutWickets || legalBalls >= (oversLimit * 6))
                    {
                        inn.IsCompleted = true;
                        inn.EndedAt = DateTime.UtcNow;
                        match.Status = "InningsBreak";

                        // Auto setup Innings 2 if not exists
                        var inn2 = _innings.FirstOrDefault(i => i.MatchId == match.MatchId && i.InningsNumber == 2);
                        if (inn2 == null)
                        {
                            var teamBat = _teams.FirstOrDefault(t => t.TeamId == inn.BowlingTeamId);
                            var teamBowl = _teams.FirstOrDefault(t => t.TeamId == inn.BattingTeamId);
                            var chasingSquad = inn.BowlingTeamId == match.Team1Id ? match.Team1PlayerIds : match.Team2PlayerIds;
                            var defendingSquad = inn.BattingTeamId == match.Team1Id ? match.Team1PlayerIds : match.Team2PlayerIds;

                            inn2 = new Innings
                            {
                                InningsId = _inningsIdCounter++,
                                MatchId = match.MatchId,
                                InningsNumber = 2,
                                BattingTeamId = inn.BowlingTeamId,
                                BattingTeamName = teamBat?.Name ?? "Team 2",
                                BowlingTeamId = inn.BattingTeamId,
                                BowlingTeamName = teamBowl?.Name ?? "Team 1",
                                TargetRuns = inn.TotalRuns + 1,
                                CurrentStrikerId = chasingSquad?.ElementAtOrDefault(0) ?? teamBat?.Players.ElementAtOrDefault(0)?.PlayerId,
                                CurrentNonStrikerId = chasingSquad?.ElementAtOrDefault(1) ?? teamBat?.Players.ElementAtOrDefault(1)?.PlayerId,
                                CurrentBowlerId = defendingSquad?.LastOrDefault() ?? teamBowl?.Players.ElementAtOrDefault(4)?.PlayerId,
                                StartedAt = null
                            };
                            _innings.Add(inn2);
                        }
                        else
                        {
                            inn2.TargetRuns = inn.TotalRuns + 1;
                        }
                    }
                }
                else if (inn.InningsNumber == 2 && inn.TargetRuns.HasValue)
                {
                    int chaseSquadSize = (inn.BattingTeamId == match.Team1Id ? match.Team1PlayerIds?.Count : match.Team2PlayerIds?.Count) 
                                        ?? (match.PlayersPerTeam > 0 ? match.PlayersPerTeam : 11);
                    if (chaseSquadSize <= 0) chaseSquadSize = 11;
                    int chaseAllOutWickets = match.AllowLastManStanding ? chaseSquadSize : Math.Max(1, chaseSquadSize - 1);

                    if (match.AllowLastManStanding && wickets == (chaseSquadSize - 1) && inn.CurrentNonStrikerId.HasValue)
                    {
                        inn.CurrentNonStrikerId = null;
                    }

                    if (inn.TotalRuns >= inn.TargetRuns.Value)
                    {
                        inn.IsCompleted = true;
                        inn.EndedAt = DateTime.UtcNow;
                        match.Status = "Completed";
                        match.EndedAt = DateTime.UtcNow;
                        match.WinnerTeamId = inn.BattingTeamId;
                        int wicketsRemaining = chaseAllOutWickets - inn.TotalWickets;
                        match.ResultSummary = $"{inn.BattingTeamName} won by {wicketsRemaining} wicket{(wicketsRemaining != 1 ? "s" : "")}";
                    }
                    else if (wickets >= chaseAllOutWickets || legalBalls >= (oversLimit * 6))
                    {
                        inn.IsCompleted = true;
                        inn.EndedAt = DateTime.UtcNow;
                        match.Status = "Completed";
                        match.EndedAt = DateTime.UtcNow;
                        if (inn.TotalRuns == (inn.TargetRuns.Value - 1))
                        {
                            match.WinnerTeamId = null;
                            match.ResultSummary = "Match Tied";
                        }
                        else
                        {
                            int runsMargin = (inn.TargetRuns.Value - 1) - inn.TotalRuns;
                            match.WinnerTeamId = inn.BowlingTeamId;
                            match.ResultSummary = $"{inn.BowlingTeamName} won by {runsMargin} run{(runsMargin != 1 ? "s" : "")}";
                        }
                    }
                }
            }
        }

        private string GenerateCommentary(string? bowler, string? batsman, DeliveryInputDto dto)
        {
            string b = bowler ?? "Bowler";
            string bat = batsman ?? "Batsman";

            if (dto.IsWicket)
            {
                return $"{b} to {bat}, OUT! {dto.WicketType}!";
            }
            if (dto.ExtraType == "Wide")
            {
                return $"{b} to {bat}, WIDE ball down leg";
            }
            if (dto.ExtraType == "NoBall")
            {
                return $"{b} to {bat}, NO BALL called by umpire!";
            }
            if (dto.RunsScored == 6)
            {
                return $"{b} to {bat}, SIX! Magnificent strike high into the stands!";
            }
            if (dto.RunsScored == 4)
            {
                return $"{b} to {bat}, FOUR! Cracked away through the gap for a boundary!";
            }
            if (dto.RunsScored == 0)
            {
                return $"{b} to {bat}, dot ball, defended safely";
            }
            return $"{b} to {bat}, {dto.RunsScored} run{(dto.RunsScored > 1 ? "s" : "")}";
        }

        // Teams & Players CRUD
        public Task<List<Team>> GetTeamsAsync() => Task.FromResult(_teams.ToList());
        public Task<Team?> GetTeamByIdAsync(int teamId) => Task.FromResult(_teams.FirstOrDefault(t => t.TeamId == teamId));
        public async Task<Team> CreateTeamAsync(Team team)
        {
            lock (_lock)
            {
                if (_teams.Any(t => t.Name.Equals(team.Name, StringComparison.OrdinalIgnoreCase)))
                {
                    throw new InvalidOperationException($"A team with the name '{team.Name}' already exists.");
                }
                if (_teams.Any(t => t.ShortName.Equals(team.ShortName, StringComparison.OrdinalIgnoreCase)))
                {
                    throw new InvalidOperationException($"A team with the short code '{team.ShortName}' already exists.");
                }
            }

            int dbId = await _repo.SaveTeamAsync(team);
            lock (_lock)
            {
                if (dbId > 0)
                {
                    team.TeamId = dbId;
                    FileLogger.Log($"[CricketService] CreateTeamAsync: Team '{team.Name}' saved to SQL Database with ID {team.TeamId}.");
                }
                else
                {
                    team.TeamId = _teamIdCounter++;
                    FileLogger.Log($"[CricketService] CreateTeamAsync WARNING: DB returned 0. Team '{team.Name}' stored in RAM ONLY with ID {team.TeamId}.", "WARN");
                }
                _teams.Add(team);
                return team;
            }
        }

        public async Task<Team?> UpdateTeamAsync(int teamId, Team team)
        {
            lock (_lock)
            {
                var existing = _teams.FirstOrDefault(t => t.TeamId == teamId);
                if (existing == null) return null;

                if (_teams.Any(t => t.TeamId != teamId && t.Name.Equals(team.Name, StringComparison.OrdinalIgnoreCase)))
                {
                    throw new InvalidOperationException($"Another team is already using the name '{team.Name}'.");
                }
                if (_teams.Any(t => t.TeamId != teamId && t.ShortName.Equals(team.ShortName, StringComparison.OrdinalIgnoreCase)))
                {
                    throw new InvalidOperationException($"Another team is already using the short code '{team.ShortName}'.");
                }

                existing.Name = team.Name;
                existing.ShortName = team.ShortName;
                existing.LogoUrl = team.LogoUrl;
                existing.PrimaryColor = team.PrimaryColor;
            }

            _ = Task.Run(async () => await _repo.UpdateTeamAsync(teamId, team));
            return team;
        }

        public async Task<bool> DeleteTeamAsync(int teamId)
        {
            lock (_lock)
            {
                var existing = _teams.FirstOrDefault(t => t.TeamId == teamId);
                if (existing == null) return false;
                _teams.Remove(existing);
            }

            _ = Task.Run(async () => await _repo.DeleteTeamAsync(teamId));
            return true;
        }

        public Task<List<Player>> GetPlayersAsync(int? teamId = null)
        {
            lock (_lock)
            {
                if (teamId.HasValue)
                {
                    var team = _teams.FirstOrDefault(t => t.TeamId == teamId.Value);
                    return Task.FromResult(team?.Players.ToList() ?? new List<Player>());
                }
                return Task.FromResult(_players.ToList());
            }
        }

        public async Task<Player> CreatePlayerAsync(Player player)
        {
            lock (_lock)
            {
                if (player.TeamId.HasValue)
                {
                    var team = _teams.FirstOrDefault(t => t.TeamId == player.TeamId.Value);
                    if (team != null && team.Players.Any(p => p.Name.Equals(player.Name, StringComparison.OrdinalIgnoreCase)))
                    {
                        throw new InvalidOperationException($"Player '{player.Name}' already exists in this team.");
                    }
                }
            }

            int dbId = await _repo.SavePlayerAsync(player, player.TeamId);
            lock (_lock)
            {
                player.PlayerId = dbId > 0 ? dbId : _playerIdCounter++;
                _players.Add(player);

                if (player.TeamId.HasValue)
                {
                    var team = _teams.FirstOrDefault(t => t.TeamId == player.TeamId.Value);
                    if (team != null && !team.Players.Any(p => p.PlayerId == player.PlayerId))
                    {
                        team.Players.Add(player);
                    }
                }
                return player;
            }
        }

        public async Task<Player?> UpdatePlayerAsync(int playerId, Player player)
        {
            lock (_lock)
            {
                var existing = _players.FirstOrDefault(p => p.PlayerId == playerId);
                if (existing == null) return null;

                existing.Name = player.Name;
                existing.BattingStyle = player.BattingStyle;
                existing.BowlingStyle = player.BowlingStyle;
                existing.PlayerRole = player.PlayerRole;
                existing.JerseyNo = player.JerseyNo;
                existing.IsCaptain = player.IsCaptain;
                existing.IsWicketKeeper = player.IsWicketKeeper;

                // Also update in all teams that contain this player
                foreach (var team in _teams)
                {
                    var tp = team.Players.FirstOrDefault(p => p.PlayerId == playerId);
                    if (tp != null)
                    {
                        tp.Name = player.Name;
                        tp.BattingStyle = player.BattingStyle;
                        tp.BowlingStyle = player.BowlingStyle;
                        tp.PlayerRole = player.PlayerRole;
                        tp.JerseyNo = player.JerseyNo;
                        tp.IsCaptain = player.IsCaptain;
                        tp.IsWicketKeeper = player.IsWicketKeeper;
                    }
                }
            }

            _ = Task.Run(async () => await _repo.UpdatePlayerAsync(playerId, player));
            return player;
        }

        public async Task<bool> DeletePlayerAsync(int playerId)
        {
            lock (_lock)
            {
                var existing = _players.FirstOrDefault(p => p.PlayerId == playerId);
                if (existing == null) return false;
                _players.Remove(existing);

                foreach (var team in _teams)
                {
                    team.Players.RemoveAll(p => p.PlayerId == playerId);
                }
            }

            _ = Task.Run(async () => await _repo.DeletePlayerAsync(playerId));
            return true;
        }

        public Task<List<Venue>> GetVenuesAsync() => Task.FromResult(_venues.ToList());
        public Task<Venue?> GetVenueByIdAsync(int venueId) => Task.FromResult(_venues.FirstOrDefault(v => v.VenueId == venueId));

        public async Task<Venue> CreateVenueAsync(Venue venue)
        {
            lock (_lock)
            {
                if (_venues.Any(v => v.Name.Equals(venue.Name, StringComparison.OrdinalIgnoreCase) && 
                                     v.City.Equals(venue.City, StringComparison.OrdinalIgnoreCase)))
                {
                    throw new InvalidOperationException($"A venue with the name '{venue.Name}' in '{venue.City}' already exists.");
                }
            }

            int dbId = await _repo.SaveVenueAsync(venue);
            lock (_lock)
            {
                venue.VenueId = dbId > 0 ? dbId : _venueIdCounter++;
                _venues.Add(venue);
                return venue;
            }
        }

        public async Task<Venue?> UpdateVenueAsync(int venueId, Venue venue)
        {
            lock (_lock)
            {
                var existing = _venues.FirstOrDefault(v => v.VenueId == venueId);
                if (existing == null) return null;

                if (_venues.Any(v => v.VenueId != venueId && 
                                     v.Name.Equals(venue.Name, StringComparison.OrdinalIgnoreCase) && 
                                     v.City.Equals(venue.City, StringComparison.OrdinalIgnoreCase)))
                {
                    throw new InvalidOperationException($"Another venue with the name '{venue.Name}' in '{venue.City}' already exists.");
                }

                existing.Name = venue.Name;
                existing.City = venue.City;
                existing.Address = venue.Address;
                existing.PitchType = venue.PitchType;
                existing.BoundaryLength = venue.BoundaryLength;
                existing.HasFloodlights = venue.HasFloodlights;
            }

            _ = Task.Run(async () => await _repo.UpdateVenueAsync(venueId, venue));
            return venue;
        }

        public async Task<bool> DeleteVenueAsync(int venueId)
        {
            lock (_lock)
            {
                var existing = _venues.FirstOrDefault(v => v.VenueId == venueId);
                if (existing == null) return false;
                _venues.Remove(existing);
            }

            _ = Task.Run(async () => await _repo.DeleteVenueAsync(venueId));
            return true;
        }

        public Task<List<Tournament>> GetTournamentsAsync() => Task.FromResult(_tournaments.ToList());

        public async Task<Tournament> CreateTournamentAsync(Tournament tournament)
        {
            int dbId = await _repo.SaveTournamentAsync(tournament);
            var initialPoints = new List<PointsTableItem>();

            lock (_lock)
            {
                tournament.TournamentId = dbId > 0 ? dbId : (_tournaments.Any() ? _tournaments.Max(t => t.TournamentId) + 1 : 1);
                _tournaments.Add(tournament);

                // Auto-populate all registered teams into this new tournament's points table
                foreach (var t in _teams)
                {
                    if (!_pointsTable.Any(p => p.TournamentId == tournament.TournamentId && p.TeamId == t.TeamId))
                    {
                        var item = new PointsTableItem
                        {
                            TournamentId = tournament.TournamentId,
                            TeamId = t.TeamId,
                            TeamName = t.Name,
                            TeamShortName = t.ShortName,
                            Played = 0,
                            Won = 0,
                            Lost = 0,
                            Tied = 0,
                            NoResult = 0,
                            Points = 0,
                            NetRunRate = 0.0
                        };
                        _pointsTable.Add(item);
                        initialPoints.Add(item);
                    }
                }
            }

            if (initialPoints.Count > 0)
            {
                _ = Task.Run(async () => await _repo.SavePointsTableAsync(tournament.TournamentId, initialPoints));
            }

            return tournament;
        }

        public async Task<bool> DeleteTournamentAsync(int tournamentId)
        {
            lock (_lock)
            {
                var existing = _tournaments.FirstOrDefault(t => t.TournamentId == tournamentId);
                if (existing == null) return false;
                _tournaments.Remove(existing);
                _pointsTable.RemoveAll(p => p.TournamentId == tournamentId);
            }

            _ = Task.Run(async () => await _repo.DeleteTournamentAsync(tournamentId));
            return true;
        }

        public Task<List<PointsTableItem>> GetPointsTableAsync(int tournamentId)
        {
            lock (_lock)
            {
                var existing = _pointsTable.Where(p => p.TournamentId == tournamentId).ToList();

                // If tournament has no points table entries yet, auto-populate all existing teams
                if (existing.Count == 0 && _teams.Count > 0)
                {
                    foreach (var t in _teams)
                    {
                        var item = new PointsTableItem
                        {
                            TournamentId = tournamentId,
                            TeamId = t.TeamId,
                            TeamName = t.Name,
                            TeamShortName = t.ShortName,
                            Played = 0,
                            Won = 0,
                            Lost = 0,
                            Tied = 0,
                            NoResult = 0,
                            Points = 0,
                            NetRunRate = 0.0
                        };
                        _pointsTable.Add(item);
                        existing.Add(item);
                    }
                    _ = Task.Run(async () => await _repo.SavePointsTableAsync(tournamentId, existing));
                }

                return Task.FromResult(existing.OrderByDescending(p => p.Points).ThenByDescending(p => p.NetRunRate).ToList());
            }
        }

        public async Task<List<PointsTableItem>> UpdatePointsTableAsync(int tournamentId, List<PointsTableItem> items)
        {
            if (items == null) items = new List<PointsTableItem>();

            lock (_lock)
            {
                _pointsTable.RemoveAll(p => p.TournamentId == tournamentId);
                foreach (var it in items)
                {
                    it.TournamentId = tournamentId;
                    var team = _teams.FirstOrDefault(t => t.TeamId == it.TeamId);
                    if (team != null)
                    {
                        it.TeamName = team.Name;
                        it.TeamShortName = team.ShortName;
                    }
                    _pointsTable.Add(it);
                }
            }

            await _repo.SavePointsTableAsync(tournamentId, items);
            return await GetPointsTableAsync(tournamentId);
        }

        // ── Match Expiry & Schedule ───────────────────────────────────────────
        public async Task<bool> ExpireMatchAsync(int matchId, string reason)
        {
            try
            {
                lock (_lock)
                {
                    var match = _matches.FirstOrDefault(m => m.MatchId == matchId);
                    if (match != null)
                    {
                        match.Status = "Expired";
                        match.ExpiredAt = DateTime.UtcNow;
                        match.ExpiredReason = string.IsNullOrWhiteSpace(reason) ? "Expired by Admin" : reason.Trim();
                        match.EndedAt = DateTime.UtcNow;
                    }
                }

                bool ok = await _repo.ExpireMatchAsync(matchId, reason);
                FileLogger.Log($"[CricketService.ExpireMatchAsync] MatchId={matchId} Expired: {ok}");
                return ok;
            }
            catch (Exception ex)
            {
                FileLogger.LogError($"[CricketService.ExpireMatchAsync] MatchId={matchId}", ex);
                return false;
            }
        }

        public async Task<bool> UpdateMatchScheduleAsync(int matchId, DateTime scheduledEndTime)
        {
            try
            {
                lock (_lock)
                {
                    var match = _matches.FirstOrDefault(m => m.MatchId == matchId);
                    if (match != null)
                    {
                        match.ScheduledEndTime = scheduledEndTime;
                    }
                }

                bool ok = await _repo.UpdateMatchScheduleAsync(matchId, scheduledEndTime);
                FileLogger.Log($"[CricketService.UpdateMatchScheduleAsync] MatchId={matchId} NewScheduledEndTime={scheduledEndTime}: {ok}");
                return ok;
            }
            catch (Exception ex)
            {
                FileLogger.LogError($"[CricketService.UpdateMatchScheduleAsync] MatchId={matchId}", ex);
                return false;
            }
        }

        // ── Umpires Management ─────────────────────────────────────────────────
        private readonly List<Umpire> _umpires = new();

        public async Task<List<Umpire>> GetUmpiresAsync()
        {
            try
            {
                var dbList = await _repo.GetUmpiresAsync();
                if (dbList.Count > 0)
                {
                    lock (_lock)
                    {
                        _umpires.Clear();
                        _umpires.AddRange(dbList);
                    }
                    return dbList;
                }
                lock (_lock)
                {
                    return _umpires.ToList();
                }
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[CricketService.GetUmpiresAsync]", ex);
                lock (_lock)
                {
                    return _umpires.ToList();
                }
            }
        }

        public async Task<Umpire?> GetUmpireByIdAsync(int umpireId)
        {
            try
            {
                var dbUmp = await _repo.GetUmpireByIdAsync(umpireId);
                if (dbUmp != null) return dbUmp;

                lock (_lock)
                {
                    return _umpires.FirstOrDefault(u => u.UmpireId == umpireId);
                }
            }
            catch (Exception ex)
            {
                FileLogger.LogError($"[CricketService.GetUmpireByIdAsync] UmpireId={umpireId}", ex);
                return null;
            }
        }

        public async Task<Umpire> SaveUmpireAsync(Umpire umpire)
        {
            try
            {
                var saved = await _repo.SaveUmpireAsync(umpire);
                lock (_lock)
                {
                    int idx = _umpires.FindIndex(u => u.UmpireId == saved.UmpireId);
                    if (idx >= 0) _umpires[idx] = saved;
                    else _umpires.Add(saved);
                }
                return saved;
            }
            catch (Exception ex)
            {
                FileLogger.LogError($"[CricketService.SaveUmpireAsync] Name={umpire.Name}", ex);
                return umpire;
            }
        }

        public async Task<bool> DeleteUmpireAsync(int umpireId)
        {
            try
            {
                bool ok = await _repo.DeleteUmpireAsync(umpireId);
                lock (_lock)
                {
                    _umpires.RemoveAll(u => u.UmpireId == umpireId);
                }
                return ok;
            }
            catch (Exception ex)
            {
                FileLogger.LogError($"[CricketService.DeleteUmpireAsync] UmpireId={umpireId}", ex);
                return false;
            }
        }
    }
}
