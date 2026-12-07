using System;
using System.Collections.Generic;
using System.Data;
using System.Threading.Tasks;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using CricketScoring.Api.Models;

namespace CricketScoring.Api.Services
{
    public class SqlDataRepository
    {
        private readonly string? _connectionString;

        public SqlDataRepository(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            FileLogger.Log($"[SqlDataRepository] Initialized. ConnectionString: '{_connectionString}'");
        }

        public bool IsConfigured => !string.IsNullOrWhiteSpace(_connectionString);

        private SqlConnection GetConnection() => new(_connectionString);

        public async Task<bool> TestConnectionAsync()
        {
            if (!IsConfigured)
            {
                FileLogger.Log("[SqlDataRepository] TestConnectionAsync: ConnectionString is NOT configured.", "WARN");
                return false;
            }
            try
            {
                FileLogger.Log($"[SqlDataRepository] Attempting connection to: '{_connectionString}'...");
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);
                FileLogger.Log($"[SqlDataRepository] Connection SUCCESS! Server: {conn.DataSource}, Database: {conn.Database}, Version: {conn.ServerVersion}");
                return true;
            }
            catch (Exception ex)
            {
                FileLogger.LogError($"[SqlDataRepository] TestConnectionAsync Failed for '{_connectionString}'", ex);
                Console.ForegroundColor = ConsoleColor.Yellow;
                Console.WriteLine($"[SqlDataRepository] TestConnectionAsync Failed: {ex.Message}");
                Console.ResetColor();
                return false;
            }
        }

        public async Task<(List<Venue> venues, List<Team> teams, List<Player> players, List<Tournament> tournaments, List<CricketMatch> matches, List<Innings> innings, List<Delivery> deliveries, List<PointsTableItem> pointsTable)> LoadAllDataAsync()
        {
            var venues = new List<Venue>();
            var teams = new List<Team>();
            var players = new List<Player>();
            var tournaments = new List<Tournament>();
            var matches = new List<CricketMatch>();
            var innings = new List<Innings>();
            var deliveries = new List<Delivery>();
            var pointsTable = new List<PointsTableItem>();

            if (!IsConfigured) return (venues, teams, players, tournaments, matches, innings, deliveries, pointsTable);

            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                // 1. Venues
                try
                {
                    using var cmd = new SqlCommand("SELECT VenueId, Name, Address, City, Latitude, Longitude, PitchType, BoundaryLength, HasFloodlights FROM dbo.Venues", conn);
                    using var r = await cmd.ExecuteReaderAsync();
                    while (await r.ReadAsync())
                    {
                        venues.Add(new Venue
                        {
                            VenueId = r.GetInt32(0),
                            Name = r.GetString(1),
                            Address = r.IsDBNull(2) ? null : r.GetString(2),
                            City = r.GetString(3),
                            Latitude = r.IsDBNull(4) ? null : r.GetDouble(4),
                            Longitude = r.IsDBNull(5) ? null : r.GetDouble(5),
                            PitchType = r.FieldCount > 6 && !r.IsDBNull(6) ? r.GetString(6) : "Artificial Turf",
                            BoundaryLength = r.FieldCount > 7 && !r.IsDBNull(7) ? r.GetString(7) : "50 meters",
                            HasFloodlights = r.FieldCount <= 8 || r.IsDBNull(8) || r.GetBoolean(8)
                        });
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[SqlDataRepository] Venues read notice: {ex.Message}");
                }

                // 2. Players
                try
                {
                    using var cmd = new SqlCommand("SELECT PlayerId, Name, BattingStyle, BowlingStyle, PlayerRole, AvatarUrl FROM dbo.Players", conn);
                    using var r = await cmd.ExecuteReaderAsync();
                    while (await r.ReadAsync())
                    {
                        players.Add(new Player
                        {
                            PlayerId = r.GetInt32(0),
                            Name = r.GetString(1),
                            BattingStyle = r.IsDBNull(2) ? "Right Handed Bat" : r.GetString(2),
                            BowlingStyle = r.IsDBNull(3) ? "Right Arm Medium" : r.GetString(3),
                            PlayerRole = r.IsDBNull(4) ? "All-Rounder" : r.GetString(4),
                            AvatarUrl = r.IsDBNull(5) ? null : r.GetString(5)
                        });
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[SqlDataRepository] Players read notice: {ex.Message}");
                }

                // 3. Teams
                try
                {
                    using var cmd = new SqlCommand("SELECT TeamId, Name, ShortName, LogoUrl, PrimaryColor FROM dbo.Teams", conn);
                    using var r = await cmd.ExecuteReaderAsync();
                    while (await r.ReadAsync())
                    {
                        teams.Add(new Team
                        {
                            TeamId = r.GetInt32(0),
                            Name = r.GetString(1),
                            ShortName = r.GetString(2),
                            LogoUrl = r.IsDBNull(3) ? null : r.GetString(3),
                            PrimaryColor = r.IsDBNull(4) ? "#3b82f6" : r.GetString(4),
                            Players = new List<Player>()
                        });
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[SqlDataRepository] Teams read notice: {ex.Message}");
                }

                // 4. TeamPlayers (Map players to teams)
                try
                {
                    using var cmd = new SqlCommand("SELECT TeamId, PlayerId, JerseyNo, IsCaptain, IsWicketKeeper FROM dbo.TeamPlayers", conn);
                    using var r = await cmd.ExecuteReaderAsync();
                    while (await r.ReadAsync())
                    {
                        int tId = r.GetInt32(0);
                        int pId = r.GetInt32(1);
                        var team = teams.Find(t => t.TeamId == tId);
                        var player = players.Find(p => p.PlayerId == pId);
                        if (team != null && player != null)
                        {
                            var clone = new Player
                            {
                                PlayerId = player.PlayerId,
                                Name = player.Name,
                                BattingStyle = player.BattingStyle,
                                BowlingStyle = player.BowlingStyle,
                                PlayerRole = player.PlayerRole,
                                JerseyNo = r.IsDBNull(2) ? null : r.GetInt32(2),
                                IsCaptain = !r.IsDBNull(3) && r.GetBoolean(3),
                                IsWicketKeeper = !r.IsDBNull(4) && r.GetBoolean(4),
                                TeamId = tId
                            };
                            team.Players.Add(clone);
                        }
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[SqlDataRepository] TeamPlayers read notice: {ex.Message}");
                }

                // 5. Tournaments
                try
                {
                    using var cmd = new SqlCommand("SELECT TournamentId, Name, StartDate, EndDate, Format, BannerUrl FROM dbo.Tournaments", conn);
                    using var r = await cmd.ExecuteReaderAsync();
                    while (await r.ReadAsync())
                    {
                        tournaments.Add(new Tournament
                        {
                            TournamentId = r.GetInt32(0),
                            Name = r.GetString(1),
                            StartDate = r.IsDBNull(2) ? null : r.GetDateTime(2),
                            EndDate = r.IsDBNull(3) ? null : r.GetDateTime(3),
                            Format = r.IsDBNull(4) ? "T20 League" : r.GetString(4),
                            BannerUrl = r.IsDBNull(5) ? null : r.GetString(5)
                        });
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[SqlDataRepository] Tournaments read notice: {ex.Message}");
                }

                // 6. Matches
                try
                {
                    using var cmd = new SqlCommand(@"
                        SELECT m.MatchId, m.TournamentId, m.VenueId, m.Team1Id, m.Team2Id, 
                               m.MatchType, m.OversLimit, m.MatchDate, m.TossWonBy, m.TossDecision, 
                               m.Status, m.CurrentInningsId, m.WinnerTeamId, m.ResultSummary, 
                               m.StartedAt, m.EndedAt, m.CreatedAt,
                               v.Name as VenueName, v.City
                        FROM dbo.Matches m
                        LEFT JOIN dbo.Venues v ON m.VenueId = v.VenueId", conn);
                    using var r = await cmd.ExecuteReaderAsync();
                    while (await r.ReadAsync())
                    {
                        int t1Id = r.GetInt32(3);
                        int t2Id = r.GetInt32(4);
                        matches.Add(new CricketMatch
                        {
                            MatchId = r.GetInt32(0),
                            TournamentId = r.IsDBNull(1) ? null : r.GetInt32(1),
                            VenueId = r.GetInt32(2),
                            Team1Id = t1Id,
                            Team1 = teams.Find(t => t.TeamId == t1Id),
                            Team2Id = t2Id,
                            Team2 = teams.Find(t => t.TeamId == t2Id),
                            MatchType = r.IsDBNull(5) ? "T20" : r.GetString(5),
                            OversLimit = r.GetInt32(6),
                            MatchDate = r.GetDateTime(7),
                            TossWonBy = r.IsDBNull(8) ? null : r.GetInt32(8),
                            TossDecision = r.IsDBNull(9) ? null : r.GetString(9),
                            Status = r.GetString(10),
                            CurrentInningsId = r.IsDBNull(11) ? null : r.GetInt32(11),
                            WinnerTeamId = r.IsDBNull(12) ? null : r.GetInt32(12),
                            ResultSummary = r.IsDBNull(13) ? null : r.GetString(13),
                            StartedAt = r.IsDBNull(14) ? null : r.GetDateTime(14),
                            EndedAt = r.IsDBNull(15) ? null : r.GetDateTime(15),
                            CreatedAt = r.GetDateTime(16),
                            VenueName = r.IsDBNull(17) ? null : r.GetString(17),
                            City = r.IsDBNull(18) ? null : r.GetString(18)
                        });
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[SqlDataRepository] Matches read notice: {ex.Message}");
                }

                // 6b. MatchUmpires
                try
                {
                    using var muCmd = new SqlCommand(@"
                        SELECT mu.MatchId, mu.UmpireId, mu.UmpireRole, u.Name
                        FROM dbo.MatchUmpires mu
                        LEFT JOIN dbo.Umpires u ON mu.UmpireId = u.UmpireId", conn);
                    using var muR = await muCmd.ExecuteReaderAsync();
                    while (await muR.ReadAsync())
                    {
                        int mId = muR.GetInt32(0);
                        var targetMatch = matches.Find(m => m.MatchId == mId);
                        if (targetMatch != null)
                        {
                            targetMatch.Umpires.Add(new MatchUmpire
                            {
                                MatchId = mId,
                                UmpireId = muR.GetInt32(1),
                                UmpireRole = muR.IsDBNull(2) ? "First" : muR.GetString(2),
                                UmpireName = muR.IsDBNull(3) ? "Official Umpire" : muR.GetString(3)
                            });
                        }
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[SqlDataRepository] MatchUmpires read notice: {ex.Message}");
                }

                // 7. Innings
                try
                {
                    using var cmd = new SqlCommand(@"
                        SELECT InningsId, MatchId, InningsNumber, BattingTeamId, BowlingTeamId, 
                               TotalRuns, TotalWickets, TotalOvers, TotalLegalBalls, Extras, 
                               IsCompleted, CurrentStrikerId, CurrentNonStrikerId, CurrentBowlerId, 
                               TargetRuns, StartedAt, EndedAt, CreatedAt 
                        FROM dbo.Innings", conn);
                    using var r = await cmd.ExecuteReaderAsync();
                    while (await r.ReadAsync())
                    {
                        int bTeamId = r.GetInt32(3);
                        int bwTeamId = r.GetInt32(4);
                        innings.Add(new Innings
                        {
                            InningsId = r.GetInt32(0),
                            MatchId = r.GetInt32(1),
                            InningsNumber = r.GetInt32(2),
                            BattingTeamId = bTeamId,
                            BattingTeamName = teams.Find(t => t.TeamId == bTeamId)?.Name ?? "Batting Team",
                            BowlingTeamId = bwTeamId,
                            BowlingTeamName = teams.Find(t => t.TeamId == bwTeamId)?.Name ?? "Bowling Team",
                            TotalRuns = r.GetInt32(5),
                            TotalWickets = r.GetInt32(6),
                            TotalOvers = r.GetDouble(7),
                            TotalLegalBalls = r.GetInt32(8),
                            Extras = r.GetInt32(9),
                            IsCompleted = r.GetBoolean(10),
                            CurrentStrikerId = r.IsDBNull(11) ? null : r.GetInt32(11),
                            CurrentNonStrikerId = r.IsDBNull(12) ? null : r.GetInt32(12),
                            CurrentBowlerId = r.IsDBNull(13) ? null : r.GetInt32(13),
                            TargetRuns = r.IsDBNull(14) ? null : r.GetInt32(14),
                            StartedAt = r.IsDBNull(15) ? null : r.GetDateTime(15),
                            EndedAt = r.IsDBNull(16) ? null : r.GetDateTime(16),
                            CreatedAt = r.GetDateTime(17)
                        });
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[SqlDataRepository] Innings read notice: {ex.Message}");
                }

                // 8. Deliveries
                try
                {
                    using var cmd = new SqlCommand(@"
                        SELECT d.DeliveryId, d.InningsId, d.OverNumber, d.BallNumber, 
                               d.BatsmanId, d.NonStrikerId, d.BowlerId, d.RunsScored, 
                               d.ExtraType, d.ExtraRuns, d.IsWicket, d.WicketType, 
                               d.PlayerOutId, d.FielderId, d.Commentary, d.IsDeleted, d.CreatedAt,
                               pBat.Name as BatsmanName, pNon.Name as NonStrikerName, pBowl.Name as BowlerName
                        FROM dbo.Deliveries d
                        LEFT JOIN dbo.Players pBat ON d.BatsmanId = pBat.PlayerId
                        LEFT JOIN dbo.Players pNon ON d.NonStrikerId = pNon.PlayerId
                        LEFT JOIN dbo.Players pBowl ON d.BowlerId = pBowl.PlayerId", conn);
                    using var r = await cmd.ExecuteReaderAsync();
                    while (await r.ReadAsync())
                    {
                        deliveries.Add(new Delivery
                        {
                            DeliveryId = r.GetInt32(0),
                            InningsId = r.GetInt32(1),
                            OverNumber = r.GetInt32(2),
                            BallNumber = r.GetInt32(3),
                            BatsmanId = r.GetInt32(4),
                            NonStrikerId = r.GetInt32(5),
                            BowlerId = r.GetInt32(6),
                            RunsScored = r.GetInt32(7),
                            ExtraType = r.IsDBNull(8) ? null : r.GetString(8),
                            ExtraRuns = r.GetInt32(9),
                            IsWicket = r.GetBoolean(10),
                            WicketType = r.IsDBNull(11) ? null : r.GetString(11),
                            PlayerOutId = r.IsDBNull(12) ? null : r.GetInt32(12),
                            FielderId = r.IsDBNull(13) ? null : r.GetInt32(13),
                            Commentary = r.IsDBNull(14) ? null : r.GetString(14),
                            IsDeleted = r.GetBoolean(15),
                            CreatedAt = r.GetDateTime(16),
                            BatsmanName = r.IsDBNull(17) ? null : r.GetString(17),
                            NonStrikerName = r.IsDBNull(18) ? null : r.GetString(18),
                            BowlerName = r.IsDBNull(19) ? null : r.GetString(19)
                        });
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[SqlDataRepository] Deliveries read notice: {ex.Message}");
                }

                // 9. PointsTable
                try
                {
                    using var cmd = new SqlCommand(@"
                        SELECT pt.TournamentId, pt.TeamId, pt.Played, pt.Won, pt.Lost, pt.Tied, pt.NoResult, pt.Points, pt.NetRunRate,
                               t.Name as TeamName, t.ShortName as TeamShortName
                        FROM dbo.PointsTable pt
                        LEFT JOIN dbo.Teams t ON pt.TeamId = t.TeamId", conn);
                    using var r = await cmd.ExecuteReaderAsync();
                    while (await r.ReadAsync())
                    {
                        pointsTable.Add(new PointsTableItem
                        {
                            TournamentId = r.GetInt32(0),
                            TeamId = r.GetInt32(1),
                            Played = r.GetInt32(2),
                            Won = r.GetInt32(3),
                            Lost = r.GetInt32(4),
                            Tied = r.GetInt32(5),
                            NoResult = r.GetInt32(6),
                            Points = r.GetInt32(7),
                            NetRunRate = r.GetDouble(8),
                            TeamName = r.IsDBNull(9) ? "Team" : r.GetString(9),
                            TeamShortName = r.IsDBNull(10) ? "TM" : r.GetString(10)
                        });
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[SqlDataRepository] PointsTable read notice: {ex.Message}");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[SqlDataRepository] Error loading data from SQL Server: {ex.Message}");
            }

            return (venues, teams, players, tournaments, matches, innings, deliveries, pointsTable);
        }

        public async Task<int> SaveTeamAsync(Team team)
        {
            if (!IsConfigured)
            {
                FileLogger.Log($"[SqlDataRepository] SaveTeamAsync skipped for '{team.Name}' because ConnectionString is empty.", "WARN");
                return 0;
            }
            try
            {
                FileLogger.Log($"[SqlDataRepository] SaveTeamAsync starting INSERT for team '{team.Name}' (Short: '{team.ShortName}')...");
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);
                using var cmd = new SqlCommand(@"
                    INSERT INTO dbo.Teams (Name, ShortName, LogoUrl, PrimaryColor, CreatedAt)
                    OUTPUT INSERTED.TeamId
                    VALUES (@Name, @ShortName, @LogoUrl, @PrimaryColor, SYSUTCDATETIME());", conn);

                cmd.Parameters.AddWithValue("@Name", team.Name);
                cmd.Parameters.AddWithValue("@ShortName", team.ShortName);
                cmd.Parameters.AddWithValue("@LogoUrl", (object?)team.LogoUrl ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@PrimaryColor", (object?)team.PrimaryColor ?? "#3b82f6");

                var scalar = await cmd.ExecuteScalarAsync();
                var newId = scalar != null ? Convert.ToInt32(scalar) : 0;
                FileLogger.Log($"[SqlDataRepository] SaveTeamAsync SUCCESS! Inserted team '{team.Name}' with TeamId: {newId}");
                return newId;
            }
            catch (Exception ex)
            {
                FileLogger.LogError($"[SqlDataRepository] SaveTeamAsync FAILED for team '{team.Name}'", ex);
                Console.ForegroundColor = ConsoleColor.Red;
                Console.WriteLine($"[CRITICAL SQL ERROR] SaveTeamAsync Error: {ex.Message}");
                Console.ResetColor();
                return 0;
            }
        }

        public async Task UpdateTeamAsync(int teamId, Team team)
        {
            if (!IsConfigured) return;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);
                using var cmd = new SqlCommand(@"
                    UPDATE dbo.Teams
                    SET Name = @Name, ShortName = @ShortName, LogoUrl = @LogoUrl, PrimaryColor = @PrimaryColor
                    WHERE TeamId = @TeamId;", conn);

                cmd.Parameters.AddWithValue("@TeamId", teamId);
                cmd.Parameters.AddWithValue("@Name", team.Name);
                cmd.Parameters.AddWithValue("@ShortName", team.ShortName);
                cmd.Parameters.AddWithValue("@LogoUrl", (object?)team.LogoUrl ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@PrimaryColor", (object?)team.PrimaryColor ?? "#3b82f6");

                await cmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[SqlDataRepository] UpdateTeamAsync Error: {ex.Message}");
            }
        }

        public async Task DeleteTeamAsync(int teamId)
        {
            if (!IsConfigured) return;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);
                using var cmd = new SqlCommand(@"
                    DELETE FROM dbo.TeamPlayers WHERE TeamId = @TeamId;
                    DELETE FROM dbo.Teams WHERE TeamId = @TeamId;", conn);
                cmd.Parameters.AddWithValue("@TeamId", teamId);
                await cmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[SqlDataRepository] DeleteTeamAsync Error: {ex.Message}");
            }
        }

        public async Task<int> SavePlayerAsync(Player player, int? teamId = null)
        {
            if (!IsConfigured) return 0;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand(@"
                    INSERT INTO dbo.Players (Name, BattingStyle, BowlingStyle, PlayerRole, AvatarUrl, CreatedAt)
                    OUTPUT INSERTED.PlayerId
                    VALUES (@Name, @BattingStyle, @BowlingStyle, @PlayerRole, @AvatarUrl, SYSUTCDATETIME());", conn);

                cmd.Parameters.AddWithValue("@Name", player.Name);
                cmd.Parameters.AddWithValue("@BattingStyle", (object?)player.BattingStyle ?? "Right Handed Bat");
                cmd.Parameters.AddWithValue("@BowlingStyle", (object?)player.BowlingStyle ?? "Right Arm Medium");
                cmd.Parameters.AddWithValue("@PlayerRole", (object?)player.PlayerRole ?? "All-Rounder");
                cmd.Parameters.AddWithValue("@AvatarUrl", (object?)player.AvatarUrl ?? DBNull.Value);

                var scalar = await cmd.ExecuteScalarAsync();
                var newPlayerId = scalar != null ? Convert.ToInt32(scalar) : 0;

                int? targetTeamId = teamId ?? player.TeamId;
                if (newPlayerId > 0 && targetTeamId.HasValue)
                {
                    using var linkCmd = new SqlCommand(@"
                        INSERT INTO dbo.TeamPlayers (TeamId, PlayerId, JerseyNo, IsCaptain, IsWicketKeeper)
                        VALUES (@TeamId, @PlayerId, @JerseyNo, @IsCaptain, @IsWicketKeeper);", conn);

                    linkCmd.Parameters.AddWithValue("@TeamId", targetTeamId.Value);
                    linkCmd.Parameters.AddWithValue("@PlayerId", newPlayerId);
                    linkCmd.Parameters.AddWithValue("@JerseyNo", (object?)player.JerseyNo ?? DBNull.Value);
                    linkCmd.Parameters.AddWithValue("@IsCaptain", player.IsCaptain);
                    linkCmd.Parameters.AddWithValue("@IsWicketKeeper", player.IsWicketKeeper);

                    await linkCmd.ExecuteNonQueryAsync();
                }

                FileLogger.Log($"[SqlDataRepository] SavePlayerAsync SUCCESS! Player '{player.Name}' saved with PlayerId: {newPlayerId}");
                return newPlayerId;
            }
            catch (Exception ex)
            {
                FileLogger.LogError($"[SqlDataRepository] SavePlayerAsync FAILED for player '{player.Name}'", ex);
                Console.WriteLine($"[SqlDataRepository] SavePlayerAsync Error: {ex.Message}");
                return 0;
            }
        }

        public async Task UpdatePlayerAsync(int playerId, Player player)
        {
            if (!IsConfigured) return;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand(@"
                    UPDATE dbo.Players
                    SET Name = @Name, BattingStyle = @BattingStyle, BowlingStyle = @BowlingStyle, PlayerRole = @PlayerRole
                    WHERE PlayerId = @PlayerId;", conn);

                cmd.Parameters.AddWithValue("@PlayerId", playerId);
                cmd.Parameters.AddWithValue("@Name", player.Name);
                cmd.Parameters.AddWithValue("@BattingStyle", (object?)player.BattingStyle ?? "Right Handed Bat");
                cmd.Parameters.AddWithValue("@BowlingStyle", (object?)player.BowlingStyle ?? "Right Arm Medium");
                cmd.Parameters.AddWithValue("@PlayerRole", (object?)player.PlayerRole ?? "All-Rounder");

                await cmd.ExecuteNonQueryAsync();

                // If team player link exists, update jersey, captain, keeper
                using var linkCmd = new SqlCommand(@"
                    UPDATE dbo.TeamPlayers
                    SET JerseyNo = @JerseyNo, IsCaptain = @IsCaptain, IsWicketKeeper = @IsWicketKeeper
                    WHERE PlayerId = @PlayerId;", conn);
                linkCmd.Parameters.AddWithValue("@PlayerId", playerId);
                linkCmd.Parameters.AddWithValue("@JerseyNo", (object?)player.JerseyNo ?? DBNull.Value);
                linkCmd.Parameters.AddWithValue("@IsCaptain", player.IsCaptain);
                linkCmd.Parameters.AddWithValue("@IsWicketKeeper", player.IsWicketKeeper);

                await linkCmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[SqlDataRepository] UpdatePlayerAsync Error: {ex.Message}");
            }
        }

        public async Task DeletePlayerAsync(int playerId)
        {
            if (!IsConfigured) return;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand(@"
                    DELETE FROM dbo.TeamPlayers WHERE PlayerId = @PlayerId;
                    DELETE FROM dbo.Players WHERE PlayerId = @PlayerId;", conn);
                cmd.Parameters.AddWithValue("@PlayerId", playerId);

                await cmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[SqlDataRepository] DeletePlayerAsync Error: {ex.Message}");
            }
        }

        public async Task<int> SaveVenueAsync(Venue venue)
        {
            if (!IsConfigured) return 0;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                // Ensure columns exist in dbo.Venues if created from older schema
                using var checkCol = new SqlCommand(@"
                    IF COL_LENGTH('dbo.Venues', 'PitchType') IS NULL ALTER TABLE dbo.Venues ADD PitchType NVARCHAR(50) DEFAULT 'Artificial Turf';
                    IF COL_LENGTH('dbo.Venues', 'BoundaryLength') IS NULL ALTER TABLE dbo.Venues ADD BoundaryLength NVARCHAR(50) DEFAULT '50 meters';
                    IF COL_LENGTH('dbo.Venues', 'HasFloodlights') IS NULL ALTER TABLE dbo.Venues ADD HasFloodlights BIT DEFAULT 1;
                ", conn);
                await checkCol.ExecuteNonQueryAsync();

                using var cmd = new SqlCommand(@"
                    INSERT INTO dbo.Venues (Name, Address, City, Latitude, Longitude, PitchType, BoundaryLength, HasFloodlights)
                    OUTPUT INSERTED.VenueId
                    VALUES (@Name, @Address, @City, @Latitude, @Longitude, @PitchType, @BoundaryLength, @HasFloodlights);", conn);

                cmd.Parameters.AddWithValue("@Name", venue.Name);
                cmd.Parameters.AddWithValue("@Address", (object?)venue.Address ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@City", venue.City);
                cmd.Parameters.AddWithValue("@Latitude", (object?)venue.Latitude ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@Longitude", (object?)venue.Longitude ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@PitchType", (object?)venue.PitchType ?? "Artificial Turf");
                cmd.Parameters.AddWithValue("@BoundaryLength", (object?)venue.BoundaryLength ?? "50 meters");
                cmd.Parameters.AddWithValue("@HasFloodlights", venue.HasFloodlights);

                var scalar = await cmd.ExecuteScalarAsync();
                var newId = scalar != null ? Convert.ToInt32(scalar) : 0;
                FileLogger.Log($"[SqlDataRepository] SaveVenueAsync SUCCESS! Venue '{venue.Name}' saved with VenueId: {newId}");
                return newId;
            }
            catch (Exception ex)
            {
                FileLogger.LogError($"[SqlDataRepository] SaveVenueAsync FAILED for venue '{venue.Name}'", ex);
                Console.WriteLine($"[SqlDataRepository] SaveVenueAsync Error: {ex.Message}");
                return 0;
            }
        }

        public async Task UpdateVenueAsync(int venueId, Venue venue)
        {
            if (!IsConfigured) return;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand(@"
                    UPDATE dbo.Venues
                    SET Name = @Name, Address = @Address, City = @City, PitchType = @PitchType, BoundaryLength = @BoundaryLength, HasFloodlights = @HasFloodlights
                    WHERE VenueId = @VenueId;", conn);

                cmd.Parameters.AddWithValue("@VenueId", venueId);
                cmd.Parameters.AddWithValue("@Name", venue.Name);
                cmd.Parameters.AddWithValue("@Address", (object?)venue.Address ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@City", venue.City);
                cmd.Parameters.AddWithValue("@PitchType", (object?)venue.PitchType ?? "Artificial Turf");
                cmd.Parameters.AddWithValue("@BoundaryLength", (object?)venue.BoundaryLength ?? "50 meters");
                cmd.Parameters.AddWithValue("@HasFloodlights", venue.HasFloodlights);

                await cmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[SqlDataRepository] UpdateVenueAsync Error: {ex.Message}");
            }
        }

        public async Task DeleteVenueAsync(int venueId)
        {
            if (!IsConfigured) return;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand("DELETE FROM dbo.Venues WHERE VenueId = @VenueId;", conn);
                cmd.Parameters.AddWithValue("@VenueId", venueId);
                await cmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[SqlDataRepository] DeleteVenueAsync Error: {ex.Message}");
            }
        }

        public async Task<int> SaveTournamentAsync(Tournament tournament)
        {
            if (!IsConfigured) return 0;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand(@"
                    INSERT INTO dbo.Tournaments (Name, StartDate, EndDate, Format, BannerUrl, CreatedAt)
                    OUTPUT INSERTED.TournamentId
                    VALUES (@Name, @StartDate, @EndDate, @Format, @BannerUrl, SYSUTCDATETIME());", conn);

                cmd.Parameters.AddWithValue("@Name", tournament.Name);
                cmd.Parameters.AddWithValue("@StartDate", (object?)tournament.StartDate ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@EndDate", (object?)tournament.EndDate ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@Format", (object?)tournament.Format ?? "T20 League");
                cmd.Parameters.AddWithValue("@BannerUrl", (object?)tournament.BannerUrl ?? DBNull.Value);

                var scalar = await cmd.ExecuteScalarAsync();
                var newId = scalar != null ? Convert.ToInt32(scalar) : 0;
                FileLogger.Log($"[SqlDataRepository] SaveTournamentAsync SUCCESS! Tournament '{tournament.Name}' saved with TournamentId: {newId}");
                return newId;
            }
            catch (Exception ex)
            {
                FileLogger.LogError($"[SqlDataRepository] SaveTournamentAsync FAILED for '{tournament.Name}'", ex);
                Console.WriteLine($"[SqlDataRepository] SaveTournamentAsync Error: {ex.Message}");
                return 0;
            }
        }

        public async Task SavePointsTableAsync(int tournamentId, List<PointsTableItem> items)
        {
            if (!IsConfigured || items == null || items.Count == 0) return;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                // Ensure dbo.PointsTable table exists
                using var tableCheck = new SqlCommand(@"
                    IF OBJECT_ID('dbo.PointsTable', 'U') IS NULL
                    CREATE TABLE dbo.PointsTable (
                        TournamentId INT NOT NULL,
                        TeamId INT NOT NULL,
                        Played INT NOT NULL DEFAULT 0,
                        Won INT NOT NULL DEFAULT 0,
                        Lost INT NOT NULL DEFAULT 0,
                        Tied INT NOT NULL DEFAULT 0,
                        NoResult INT NOT NULL DEFAULT 0,
                        Points INT NOT NULL DEFAULT 0,
                        NetRunRate FLOAT NOT NULL DEFAULT 0.0,
                        PRIMARY KEY (TournamentId, TeamId)
                    );", conn);
                await tableCheck.ExecuteNonQueryAsync();

                foreach (var item in items)
                {
                    using var cmd = new SqlCommand(@"
                        IF EXISTS (SELECT 1 FROM dbo.PointsTable WHERE TournamentId = @TournamentId AND TeamId = @TeamId)
                        BEGIN
                            UPDATE dbo.PointsTable
                            SET Played = @Played, Won = @Won, Lost = @Lost, Tied = @Tied, NoResult = @NoResult, Points = @Points, NetRunRate = @NetRunRate
                            WHERE TournamentId = @TournamentId AND TeamId = @TeamId;
                        END
                        ELSE
                        BEGIN
                            INSERT INTO dbo.PointsTable (TournamentId, TeamId, Played, Won, Lost, Tied, NoResult, Points, NetRunRate)
                            VALUES (@TournamentId, @TeamId, @Played, @Won, @Lost, @Tied, @NoResult, @Points, @NetRunRate);
                        END", conn);

                    cmd.Parameters.AddWithValue("@TournamentId", tournamentId);
                    cmd.Parameters.AddWithValue("@TeamId", item.TeamId);
                    cmd.Parameters.AddWithValue("@Played", item.Played);
                    cmd.Parameters.AddWithValue("@Won", item.Won);
                    cmd.Parameters.AddWithValue("@Lost", item.Lost);
                    cmd.Parameters.AddWithValue("@Tied", item.Tied);
                    cmd.Parameters.AddWithValue("@NoResult", item.NoResult);
                    cmd.Parameters.AddWithValue("@Points", item.Points);
                    cmd.Parameters.AddWithValue("@NetRunRate", item.NetRunRate);

                    await cmd.ExecuteNonQueryAsync();
                }

                FileLogger.Log($"[SqlDataRepository] SavePointsTableAsync SUCCESS! Saved {items.Count} team standings for Tournament {tournamentId}");
            }
            catch (Exception ex)
            {
                FileLogger.LogError($"[SqlDataRepository] SavePointsTableAsync FAILED for Tournament {tournamentId}", ex);
                Console.WriteLine($"[SqlDataRepository] SavePointsTableAsync Error: {ex.Message}");
            }
        }

        public async Task DeleteTournamentAsync(int tournamentId)
        {
            if (!IsConfigured) return;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand(@"
                    IF OBJECT_ID('dbo.PointsTable', 'U') IS NOT NULL
                        DELETE FROM dbo.PointsTable WHERE TournamentId = @TournamentId;
                    
                    UPDATE dbo.Matches SET TournamentId = NULL WHERE TournamentId = @TournamentId;

                    DELETE FROM dbo.Tournaments WHERE TournamentId = @TournamentId;", conn);
                cmd.Parameters.AddWithValue("@TournamentId", tournamentId);
                await cmd.ExecuteNonQueryAsync();

                FileLogger.Log($"[SqlDataRepository] DeleteTournamentAsync SUCCESS! Deleted Tournament {tournamentId}");
            }
            catch (Exception ex)
            {
                FileLogger.LogError($"[SqlDataRepository] DeleteTournamentAsync FAILED for Tournament {tournamentId}", ex);
                Console.WriteLine($"[SqlDataRepository] DeleteTournamentAsync Error: {ex.Message}");
            }
        }

        public async Task<(int matchId, int inningsId)> SaveMatchAsync(CricketMatch match, Innings innings)
        {
            if (!IsConfigured) return (0, 0);
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var matchCmd = new SqlCommand(@"
                    INSERT INTO dbo.Matches (TournamentId, VenueId, Team1Id, Team2Id, MatchType, OversLimit, MatchDate, TossWonBy, TossDecision, Status, StartedAt, CreatedAt)
                    OUTPUT INSERTED.MatchId
                    VALUES (@TournamentId, @VenueId, @Team1Id, @Team2Id, @MatchType, @OversLimit, @MatchDate, @TossWonBy, @TossDecision, @Status, @StartedAt, SYSUTCDATETIME());", conn);

                matchCmd.Parameters.AddWithValue("@TournamentId", (object?)match.TournamentId ?? DBNull.Value);
                matchCmd.Parameters.AddWithValue("@VenueId", match.VenueId);
                matchCmd.Parameters.AddWithValue("@Team1Id", match.Team1Id);
                matchCmd.Parameters.AddWithValue("@Team2Id", match.Team2Id);
                matchCmd.Parameters.AddWithValue("@MatchType", match.MatchType);
                matchCmd.Parameters.AddWithValue("@OversLimit", match.OversLimit);
                matchCmd.Parameters.AddWithValue("@MatchDate", match.MatchDate);
                matchCmd.Parameters.AddWithValue("@TossWonBy", (object?)match.TossWonBy ?? DBNull.Value);
                matchCmd.Parameters.AddWithValue("@TossDecision", (object?)match.TossDecision ?? DBNull.Value);
                matchCmd.Parameters.AddWithValue("@Status", match.Status);
                matchCmd.Parameters.AddWithValue("@StartedAt", (object?)match.StartedAt ?? DBNull.Value);

                var matchScalar = await matchCmd.ExecuteScalarAsync();
                var matchId = matchScalar != null ? Convert.ToInt32(matchScalar) : 0;

                // Insert Innings 1
                using var innCmd = new SqlCommand(@"
                    INSERT INTO dbo.Innings (MatchId, InningsNumber, BattingTeamId, BowlingTeamId, CurrentStrikerId, CurrentNonStrikerId, CurrentBowlerId, StartedAt, CreatedAt)
                    OUTPUT INSERTED.InningsId
                    VALUES (@MatchId, 1, @BattingTeamId, @BowlingTeamId, @StrikerId, @NonStrikerId, @BowlerId, @StartedAt, SYSUTCDATETIME());", conn);

                innCmd.Parameters.AddWithValue("@MatchId", matchId);
                innCmd.Parameters.AddWithValue("@BattingTeamId", innings.BattingTeamId);
                innCmd.Parameters.AddWithValue("@BowlingTeamId", innings.BowlingTeamId);
                innCmd.Parameters.AddWithValue("@StrikerId", (object?)innings.CurrentStrikerId ?? DBNull.Value);
                innCmd.Parameters.AddWithValue("@NonStrikerId", (object?)innings.CurrentNonStrikerId ?? DBNull.Value);
                innCmd.Parameters.AddWithValue("@BowlerId", (object?)innings.CurrentBowlerId ?? DBNull.Value);
                innCmd.Parameters.AddWithValue("@StartedAt", (object?)innings.StartedAt ?? DBNull.Value);

                var innScalar = await innCmd.ExecuteScalarAsync();
                var inningsId = innScalar != null ? Convert.ToInt32(innScalar) : 0;

                // Update CurrentInningsId on Match
                using var updateMatch = new SqlCommand("UPDATE dbo.Matches SET CurrentInningsId = @InningsId WHERE MatchId = @MatchId", conn);
                updateMatch.Parameters.AddWithValue("@InningsId", inningsId);
                updateMatch.Parameters.AddWithValue("@MatchId", matchId);
                await updateMatch.ExecuteNonQueryAsync();

                // Persist Match Umpires (optional, 0 to 3)
                if (match.Umpires != null && match.Umpires.Count > 0)
                {
                    foreach (var u in match.Umpires.Take(3))
                    {
                        try
                        {
                            using var uCmd = new SqlCommand(@"
                                INSERT INTO dbo.MatchUmpires (MatchId, UmpireId, UmpireRole)
                                VALUES (@MatchId, @UmpireId, @UmpireRole);", conn);
                            uCmd.Parameters.AddWithValue("@MatchId", matchId);
                            uCmd.Parameters.AddWithValue("@UmpireId", u.UmpireId);
                            uCmd.Parameters.AddWithValue("@UmpireRole", string.IsNullOrEmpty(u.UmpireRole) ? "First" : u.UmpireRole);
                            await uCmd.ExecuteNonQueryAsync();
                        }
                        catch (Exception uEx)
                        {
                            FileLogger.LogWarn($"[SqlDataRepository.SaveMatchAsync] Could not save MatchUmpire: {uEx.Message}");
                        }
                    }
                }

                FileLogger.Log($"[SqlDataRepository] SaveMatchAsync SUCCESS! Created MatchId: {matchId}, InningsId: {inningsId}");
                return (matchId, inningsId);
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[SqlDataRepository] SaveMatchAsync FAILED", ex);
                Console.WriteLine($"[SqlDataRepository] SaveMatchAsync Error: {ex.Message}");
                return (0, 0);
            }
        }

        public async Task<int> SaveInningsAsync(Innings innings)
        {
            if (!IsConfigured) return 0;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                // 1. Check if Innings already exists in DB
                using var checkCmd = new SqlCommand("SELECT InningsId FROM dbo.Innings WHERE MatchId = @MatchId AND InningsNumber = @InningsNumber;", conn);
                checkCmd.Parameters.AddWithValue("@MatchId", innings.MatchId);
                checkCmd.Parameters.AddWithValue("@InningsNumber", innings.InningsNumber);
                var existingScalar = await checkCmd.ExecuteScalarAsync();

                if (existingScalar != null && existingScalar != DBNull.Value)
                {
                    int existingId = Convert.ToInt32(existingScalar);
                    using var updateCmd = new SqlCommand(@"
                        UPDATE dbo.Innings
                        SET BattingTeamId = @BattingTeamId, BowlingTeamId = @BowlingTeamId,
                            CurrentStrikerId = @StrikerId, CurrentNonStrikerId = @NonStrikerId, CurrentBowlerId = @BowlerId,
                            TargetRuns = @TargetRuns, StartedAt = COALESCE(StartedAt, @StartedAt)
                        WHERE InningsId = @InningsId;
                        UPDATE dbo.Matches SET CurrentInningsId = @InningsId, Status = 'Live' WHERE MatchId = @MatchId;", conn);
                    updateCmd.Parameters.AddWithValue("@InningsId", existingId);
                    updateCmd.Parameters.AddWithValue("@MatchId", innings.MatchId);
                    updateCmd.Parameters.AddWithValue("@BattingTeamId", innings.BattingTeamId);
                    updateCmd.Parameters.AddWithValue("@BowlingTeamId", innings.BowlingTeamId);
                    updateCmd.Parameters.AddWithValue("@StrikerId", (object?)innings.CurrentStrikerId ?? DBNull.Value);
                    updateCmd.Parameters.AddWithValue("@NonStrikerId", (object?)innings.CurrentNonStrikerId ?? DBNull.Value);
                    updateCmd.Parameters.AddWithValue("@BowlerId", (object?)innings.CurrentBowlerId ?? DBNull.Value);
                    updateCmd.Parameters.AddWithValue("@TargetRuns", (object?)innings.TargetRuns ?? DBNull.Value);
                    updateCmd.Parameters.AddWithValue("@StartedAt", (object?)innings.StartedAt ?? DBNull.Value);
                    await updateCmd.ExecuteNonQueryAsync();

                    FileLogger.Log($"[SqlDataRepository] SaveInningsAsync: Updated Innings {existingId} for Match {innings.MatchId} (Innings #{innings.InningsNumber})");
                    return existingId;
                }

                // 2. Insert new Innings
                using var cmd = new SqlCommand(@"
                    INSERT INTO dbo.Innings (MatchId, InningsNumber, BattingTeamId, BowlingTeamId, CurrentStrikerId, CurrentNonStrikerId, CurrentBowlerId, TargetRuns, StartedAt, CreatedAt)
                    OUTPUT INSERTED.InningsId
                    VALUES (@MatchId, @InningsNumber, @BattingTeamId, @BowlingTeamId, @StrikerId, @NonStrikerId, @BowlerId, @TargetRuns, @StartedAt, SYSUTCDATETIME());", conn);

                cmd.Parameters.AddWithValue("@MatchId", innings.MatchId);
                cmd.Parameters.AddWithValue("@InningsNumber", innings.InningsNumber);
                cmd.Parameters.AddWithValue("@BattingTeamId", innings.BattingTeamId);
                cmd.Parameters.AddWithValue("@BowlingTeamId", innings.BowlingTeamId);
                cmd.Parameters.AddWithValue("@StrikerId", (object?)innings.CurrentStrikerId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@NonStrikerId", (object?)innings.CurrentNonStrikerId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@BowlerId", (object?)innings.CurrentBowlerId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@TargetRuns", (object?)innings.TargetRuns ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@StartedAt", (object?)innings.StartedAt ?? DBNull.Value);

                var scalar = await cmd.ExecuteScalarAsync();
                var newInningsId = scalar != null ? Convert.ToInt32(scalar) : 0;

                if (newInningsId > 0)
                {
                    using var updateMatch = new SqlCommand("UPDATE dbo.Matches SET CurrentInningsId = @InningsId, Status = 'Live' WHERE MatchId = @MatchId;", conn);
                    updateMatch.Parameters.AddWithValue("@InningsId", newInningsId);
                    updateMatch.Parameters.AddWithValue("@MatchId", innings.MatchId);
                    await updateMatch.ExecuteNonQueryAsync();
                }

                FileLogger.Log($"[SqlDataRepository] SaveInningsAsync SUCCESS! Inserted Innings {newInningsId} for Match {innings.MatchId} (Innings #{innings.InningsNumber})");
                return newInningsId;
            }
            catch (Exception ex)
            {
                FileLogger.LogError($"[SqlDataRepository] SaveInningsAsync FAILED for Match {innings.MatchId}", ex);
                return 0;
            }
        }

        public async Task<int> SaveDeliveryAsync(Delivery delivery, Innings inn, CricketMatch? match)
        {
            if (!IsConfigured) return 0;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                // 1. Insert Delivery
                using var cmd = new SqlCommand(@"
                    INSERT INTO dbo.Deliveries 
                    (InningsId, OverNumber, BallNumber, BatsmanId, NonStrikerId, BowlerId, RunsScored, ExtraType, ExtraRuns, IsWicket, WicketType, PlayerOutId, FielderId, Commentary, IsDeleted, CreatedAt)
                    OUTPUT INSERTED.DeliveryId
                    VALUES 
                    (@InningsId, @OverNumber, @BallNumber, @BatsmanId, @NonStrikerId, @BowlerId, @RunsScored, @ExtraType, @ExtraRuns, @IsWicket, @WicketType, @PlayerOutId, @FielderId, @Commentary, 0, SYSUTCDATETIME());", conn);

                cmd.Parameters.AddWithValue("@InningsId", delivery.InningsId);
                cmd.Parameters.AddWithValue("@OverNumber", delivery.OverNumber);
                cmd.Parameters.AddWithValue("@BallNumber", delivery.BallNumber);
                cmd.Parameters.AddWithValue("@BatsmanId", delivery.BatsmanId);
                cmd.Parameters.AddWithValue("@NonStrikerId", (object?)delivery.NonStrikerId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@BowlerId", delivery.BowlerId);
                cmd.Parameters.AddWithValue("@RunsScored", delivery.RunsScored);
                cmd.Parameters.AddWithValue("@ExtraType", (object?)delivery.ExtraType ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@ExtraRuns", delivery.ExtraRuns);
                cmd.Parameters.AddWithValue("@IsWicket", delivery.IsWicket);
                cmd.Parameters.AddWithValue("@WicketType", (object?)delivery.WicketType ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@PlayerOutId", (object?)delivery.PlayerOutId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@FielderId", (object?)delivery.FielderId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@Commentary", (object?)delivery.Commentary ?? DBNull.Value);

                var deliveryId = (int)(await cmd.ExecuteScalarAsync() ?? 0);

                // 2. Update Innings State
                using var innCmd = new SqlCommand(@"
                    UPDATE dbo.Innings 
                    SET TotalRuns = @TotalRuns, TotalWickets = @TotalWickets, TotalOvers = @TotalOvers, TotalLegalBalls = @TotalLegalBalls, Extras = @Extras,
                        CurrentStrikerId = @StrikerId, CurrentNonStrikerId = @NonStrikerId, CurrentBowlerId = @BowlerId,
                        IsCompleted = @IsCompleted, EndedAt = @EndedAt
                    WHERE InningsId = @InningsId;", conn);

                innCmd.Parameters.AddWithValue("@InningsId", inn.InningsId);
                innCmd.Parameters.AddWithValue("@TotalRuns", inn.TotalRuns);
                innCmd.Parameters.AddWithValue("@TotalWickets", inn.TotalWickets);
                innCmd.Parameters.AddWithValue("@TotalOvers", inn.TotalOvers);
                innCmd.Parameters.AddWithValue("@TotalLegalBalls", inn.TotalLegalBalls);
                innCmd.Parameters.AddWithValue("@Extras", inn.Extras);
                innCmd.Parameters.AddWithValue("@StrikerId", (object?)inn.CurrentStrikerId ?? DBNull.Value);
                innCmd.Parameters.AddWithValue("@NonStrikerId", (object?)inn.CurrentNonStrikerId ?? DBNull.Value);
                innCmd.Parameters.AddWithValue("@BowlerId", (object?)inn.CurrentBowlerId ?? DBNull.Value);
                innCmd.Parameters.AddWithValue("@IsCompleted", inn.IsCompleted);
                innCmd.Parameters.AddWithValue("@EndedAt", (object?)inn.EndedAt ?? DBNull.Value);

                await innCmd.ExecuteNonQueryAsync();

                // 3. Update Match if state changed
                if (match != null)
                {
                    using var matchCmd = new SqlCommand(@"
                        UPDATE dbo.Matches
                        SET Status = @Status, EndedAt = @EndedAt, WinnerTeamId = @WinnerTeamId, ResultSummary = @ResultSummary
                        WHERE MatchId = @MatchId;", conn);

                    matchCmd.Parameters.AddWithValue("@MatchId", match.MatchId);
                    matchCmd.Parameters.AddWithValue("@Status", match.Status);
                    matchCmd.Parameters.AddWithValue("@EndedAt", (object?)match.EndedAt ?? DBNull.Value);
                    matchCmd.Parameters.AddWithValue("@WinnerTeamId", (object?)match.WinnerTeamId ?? DBNull.Value);
                    matchCmd.Parameters.AddWithValue("@ResultSummary", (object?)match.ResultSummary ?? DBNull.Value);

                    await matchCmd.ExecuteNonQueryAsync();
                }

                return deliveryId;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[SqlDataRepository] SaveDeliveryAsync Error: {ex.Message}");
                return 0;
            }
        }

        public async Task SaveUndoDeliveryAsync(int deliveryId, Innings inn)
        {
            if (!IsConfigured) return;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand("UPDATE dbo.Deliveries SET IsDeleted = 1 WHERE DeliveryId = @DeliveryId", conn);
                cmd.Parameters.AddWithValue("@DeliveryId", deliveryId);
                await cmd.ExecuteNonQueryAsync();

                using var innCmd = new SqlCommand(@"
                    UPDATE dbo.Innings 
                    SET TotalRuns = @TotalRuns, TotalWickets = @TotalWickets, TotalOvers = @TotalOvers, TotalLegalBalls = @TotalLegalBalls, Extras = @Extras,
                        CurrentStrikerId = @StrikerId, CurrentNonStrikerId = @NonStrikerId, CurrentBowlerId = @BowlerId
                    WHERE InningsId = @InningsId;", conn);

                innCmd.Parameters.AddWithValue("@InningsId", inn.InningsId);
                innCmd.Parameters.AddWithValue("@TotalRuns", inn.TotalRuns);
                innCmd.Parameters.AddWithValue("@TotalWickets", inn.TotalWickets);
                innCmd.Parameters.AddWithValue("@TotalOvers", inn.TotalOvers);
                innCmd.Parameters.AddWithValue("@TotalLegalBalls", inn.TotalLegalBalls);
                innCmd.Parameters.AddWithValue("@Extras", inn.Extras);
                innCmd.Parameters.AddWithValue("@StrikerId", (object?)inn.CurrentStrikerId ?? DBNull.Value);
                innCmd.Parameters.AddWithValue("@NonStrikerId", (object?)inn.CurrentNonStrikerId ?? DBNull.Value);
                innCmd.Parameters.AddWithValue("@BowlerId", (object?)inn.CurrentBowlerId ?? DBNull.Value);

                await innCmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[SqlDataRepository] SaveUndoDeliveryAsync Error: {ex.Message}");
            }
        }

        public async Task SaveInningsStrikeOrBowlerAsync(Innings inn)
        {
            if (!IsConfigured) return;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand(@"
                    UPDATE dbo.Innings 
                    SET CurrentStrikerId = @StrikerId, CurrentNonStrikerId = @NonStrikerId, CurrentBowlerId = @BowlerId
                    WHERE InningsId = @InningsId;", conn);

                cmd.Parameters.AddWithValue("@InningsId", inn.InningsId);
                cmd.Parameters.AddWithValue("@StrikerId", (object?)inn.CurrentStrikerId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@NonStrikerId", (object?)inn.CurrentNonStrikerId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@BowlerId", (object?)inn.CurrentBowlerId ?? DBNull.Value);

                await cmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"[SqlDataRepository] SaveInningsStrikeOrBowlerAsync Error: {ex.Message}");
            }
        }

        public async Task SaveTossAsync(int matchId, int tossWonBy, string tossDecision)
        {
            if (!IsConfigured) return;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand(@"
                    UPDATE dbo.Matches 
                    SET TossWonBy = @TossWonBy, TossDecision = @TossDecision, Status = 'Live'
                    WHERE MatchId = @MatchId;", conn);

                cmd.Parameters.AddWithValue("@MatchId", matchId);
                cmd.Parameters.AddWithValue("@TossWonBy", tossWonBy);
                cmd.Parameters.AddWithValue("@TossDecision", tossDecision);

                await cmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[SqlDataRepository.SaveTossAsync]", ex);
            }
        }

        // ── Schema Auto-Migration ──────────────────────────────────────────────
        private static bool _schemaEnsured = false;
        private static readonly object _schemaLock = new();

        public async Task EnsureSchemaAsync(SqlConnection conn)
        {
            if (_schemaEnsured) return;
            try
            {
                using var cmd = new SqlCommand(@"
                    -- AppUsers Table
                    IF OBJECT_ID('dbo.AppUsers', 'U') IS NULL
                    BEGIN
                        CREATE TABLE dbo.AppUsers (
                            UserId INT IDENTITY(1,1) PRIMARY KEY,
                            GoogleId NVARCHAR(128) NULL,
                            Email NVARCHAR(256) NOT NULL UNIQUE,
                            Name NVARCHAR(256) NOT NULL,
                            AvatarUrl NVARCHAR(512) NULL,
                            Role NVARCHAR(32) NOT NULL DEFAULT 'Fan',
                            IsActive BIT NOT NULL DEFAULT 1,
                            CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                            LastLoginAt DATETIME2 NULL,
                            PasswordHash NVARCHAR(512) NULL
                        );
                    END

                    -- Umpires Table
                    IF OBJECT_ID('dbo.Umpires', 'U') IS NULL
                    BEGIN
                        CREATE TABLE dbo.Umpires (
                            UmpireId INT IDENTITY(1,1) PRIMARY KEY,
                            Name NVARCHAR(256) NOT NULL,
                            PhoneNumber NVARCHAR(50) NULL,
                            Email NVARCHAR(256) NULL,
                            IsActive BIT NOT NULL DEFAULT 1,
                            CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE()
                        );
                    END

                    -- MatchUmpires Table
                    IF OBJECT_ID('dbo.MatchUmpires', 'U') IS NULL
                    BEGIN
                        CREATE TABLE dbo.MatchUmpires (
                            MatchUmpireId INT IDENTITY(1,1) PRIMARY KEY,
                            MatchId INT NOT NULL,
                            UmpireId INT NOT NULL,
                            UmpireRole NVARCHAR(32) NOT NULL DEFAULT 'First'
                        );
                    END

                    -- Matches Expiry / Scheduling columns
                    IF COL_LENGTH('dbo.Matches', 'ScheduledEndTime') IS NULL ALTER TABLE dbo.Matches ADD ScheduledEndTime DATETIME2 NULL;
                    IF COL_LENGTH('dbo.Matches', 'ExpiredAt') IS NULL ALTER TABLE dbo.Matches ADD ExpiredAt DATETIME2 NULL;
                    IF COL_LENGTH('dbo.Matches', 'ExpiredReason') IS NULL ALTER TABLE dbo.Matches ADD ExpiredReason NVARCHAR(512) NULL;
                ", conn);

                await cmd.ExecuteNonQueryAsync();
                lock (_schemaLock)
                {
                    _schemaEnsured = true;
                }
                FileLogger.Log("[SqlDataRepository] Schema auto-migration checked & ensured.");
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[SqlDataRepository.EnsureSchemaAsync]", ex);
            }
        }

        // ── AppUsers CRUD ──────────────────────────────────────────────────────
        public async Task<AppUser?> UpsertAppUserAsync(AppUser user)
        {
            if (!IsConfigured) return null;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand(@"
                    IF EXISTS (SELECT 1 FROM dbo.AppUsers WHERE Email = @Email)
                    BEGIN
                        UPDATE dbo.AppUsers
                        SET Name = @Name,
                            GoogleId = COALESCE(@GoogleId, GoogleId),
                            AvatarUrl = COALESCE(@AvatarUrl, AvatarUrl),
                            PasswordHash = COALESCE(@PasswordHash, PasswordHash),
                            LastLoginAt = GETUTCDATE()
                        OUTPUT INSERTED.UserId, INSERTED.GoogleId, INSERTED.Email, INSERTED.Name, 
                               INSERTED.AvatarUrl, INSERTED.Role, INSERTED.IsActive, INSERTED.CreatedAt, 
                               INSERTED.LastLoginAt, INSERTED.PasswordHash
                        WHERE Email = @Email;
                    END
                    ELSE
                    BEGIN
                        INSERT INTO dbo.AppUsers (GoogleId, Email, Name, AvatarUrl, Role, IsActive, CreatedAt, LastLoginAt, PasswordHash)
                        OUTPUT INSERTED.UserId, INSERTED.GoogleId, INSERTED.Email, INSERTED.Name, 
                               INSERTED.AvatarUrl, INSERTED.Role, INSERTED.IsActive, INSERTED.CreatedAt, 
                               INSERTED.LastLoginAt, INSERTED.PasswordHash
                        VALUES (@GoogleId, @Email, @Name, @AvatarUrl, @Role, 1, GETUTCDATE(), GETUTCDATE(), @PasswordHash);
                    END", conn);

                cmd.Parameters.AddWithValue("@Email", user.Email.Trim().ToLower());
                cmd.Parameters.AddWithValue("@Name", user.Name.Trim());
                cmd.Parameters.AddWithValue("@GoogleId", (object?)user.GoogleId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@AvatarUrl", (object?)user.AvatarUrl ?? DBNull.Value);
                cmd.Parameters.AddWithValue("@Role", string.IsNullOrEmpty(user.Role) ? "Fan" : user.Role);
                cmd.Parameters.AddWithValue("@PasswordHash", (object?)user.PasswordHash ?? DBNull.Value);

                using var r = await cmd.ExecuteReaderAsync();
                if (await r.ReadAsync())
                {
                    var u = new AppUser
                    {
                        UserId = r.GetInt32(0),
                        GoogleId = r.IsDBNull(1) ? null : r.GetString(1),
                        Email = r.GetString(2),
                        Name = r.GetString(3),
                        AvatarUrl = r.IsDBNull(4) ? null : r.GetString(4),
                        Role = r.GetString(5),
                        IsActive = r.GetBoolean(6),
                        CreatedAt = r.GetDateTime(7),
                        LastLoginAt = r.IsDBNull(8) ? null : r.GetDateTime(8),
                        PasswordHash = r.IsDBNull(9) ? null : r.GetString(9)
                    };
                    FileLogger.Log($"[SqlDataRepository] UpsertAppUserAsync SUCCESS: {u.Email} (UserId={u.UserId}, Role={u.Role})");
                    return u;
                }
                return null;
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[SqlDataRepository.UpsertAppUserAsync]", ex);
                return null;
            }
        }

        public async Task<AppUser?> GetAppUserByEmailAsync(string email)
        {
            if (!IsConfigured) return null;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand(@"
                    SELECT UserId, GoogleId, Email, Name, AvatarUrl, Role, IsActive, CreatedAt, LastLoginAt, PasswordHash
                    FROM dbo.AppUsers
                    WHERE Email = @Email", conn);
                cmd.Parameters.AddWithValue("@Email", email.Trim().ToLower());

                using var r = await cmd.ExecuteReaderAsync();
                if (await r.ReadAsync())
                {
                    return new AppUser
                    {
                        UserId = r.GetInt32(0),
                        GoogleId = r.IsDBNull(1) ? null : r.GetString(1),
                        Email = r.GetString(2),
                        Name = r.GetString(3),
                        AvatarUrl = r.IsDBNull(4) ? null : r.GetString(4),
                        Role = r.GetString(5),
                        IsActive = r.GetBoolean(6),
                        CreatedAt = r.GetDateTime(7),
                        LastLoginAt = r.IsDBNull(8) ? null : r.GetDateTime(8),
                        PasswordHash = r.IsDBNull(9) ? null : r.GetString(9)
                    };
                }
                return null;
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[SqlDataRepository.GetAppUserByEmailAsync]", ex);
                return null;
            }
        }

        public async Task<AppUser?> GetAppUserByIdAsync(int userId)
        {
            if (!IsConfigured) return null;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand(@"
                    SELECT UserId, GoogleId, Email, Name, AvatarUrl, Role, IsActive, CreatedAt, LastLoginAt, PasswordHash
                    FROM dbo.AppUsers
                    WHERE UserId = @UserId", conn);
                cmd.Parameters.AddWithValue("@UserId", userId);

                using var r = await cmd.ExecuteReaderAsync();
                if (await r.ReadAsync())
                {
                    return new AppUser
                    {
                        UserId = r.GetInt32(0),
                        GoogleId = r.IsDBNull(1) ? null : r.GetString(1),
                        Email = r.GetString(2),
                        Name = r.GetString(3),
                        AvatarUrl = r.IsDBNull(4) ? null : r.GetString(4),
                        Role = r.GetString(5),
                        IsActive = r.GetBoolean(6),
                        CreatedAt = r.GetDateTime(7),
                        LastLoginAt = r.IsDBNull(8) ? null : r.GetDateTime(8),
                        PasswordHash = r.IsDBNull(9) ? null : r.GetString(9)
                    };
                }
                return null;
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[SqlDataRepository.GetAppUserByIdAsync]", ex);
                return null;
            }
        }

        public async Task<List<AppUser>> GetAllAppUsersAsync()
        {
            var list = new List<AppUser>();
            if (!IsConfigured) return list;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand(@"
                    SELECT UserId, GoogleId, Email, Name, AvatarUrl, Role, IsActive, CreatedAt, LastLoginAt
                    FROM dbo.AppUsers
                    ORDER BY UserId DESC", conn);

                using var r = await cmd.ExecuteReaderAsync();
                while (await r.ReadAsync())
                {
                    list.Add(new AppUser
                    {
                        UserId = r.GetInt32(0),
                        GoogleId = r.IsDBNull(1) ? null : r.GetString(1),
                        Email = r.GetString(2),
                        Name = r.GetString(3),
                        AvatarUrl = r.IsDBNull(4) ? null : r.GetString(4),
                        Role = r.GetString(5),
                        IsActive = r.GetBoolean(6),
                        CreatedAt = r.GetDateTime(7),
                        LastLoginAt = r.IsDBNull(8) ? null : r.GetDateTime(8)
                    });
                }
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[SqlDataRepository.GetAllAppUsersAsync]", ex);
            }
            return list;
        }

        public async Task<bool> UpdateAppUserRoleAsync(int userId, string newRole)
        {
            if (!IsConfigured) return false;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand(@"
                    UPDATE dbo.AppUsers
                    SET Role = @Role
                    WHERE UserId = @UserId", conn);
                cmd.Parameters.AddWithValue("@Role", newRole);
                cmd.Parameters.AddWithValue("@UserId", userId);

                int rows = await cmd.ExecuteNonQueryAsync();
                FileLogger.Log($"[SqlDataRepository] UpdateAppUserRoleAsync: UserId={userId} NewRole={newRole} RowsAffected={rows}");
                return rows > 0;
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[SqlDataRepository.UpdateAppUserRoleAsync]", ex);
                return false;
            }
        }

        public async Task<bool> UpdateAppUserLastLoginAsync(int userId)
        {
            if (!IsConfigured) return false;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();

                using var cmd = new SqlCommand(@"
                    UPDATE dbo.AppUsers
                    SET LastLoginAt = GETUTCDATE()
                    WHERE UserId = @UserId", conn);
                cmd.Parameters.AddWithValue("@UserId", userId);
                return await cmd.ExecuteNonQueryAsync() > 0;
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[SqlDataRepository.UpdateAppUserLastLoginAsync]", ex);
                return false;
            }
        }

        // ── Umpires CRUD ───────────────────────────────────────────────────────
        public async Task<List<Umpire>> GetUmpiresAsync()
        {
            var list = new List<Umpire>();
            if (!IsConfigured) return list;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand(@"
                    SELECT UmpireId, Name, PhoneNumber, Email, IsActive, CreatedAt
                    FROM dbo.Umpires
                    ORDER BY Name ASC", conn);

                using var r = await cmd.ExecuteReaderAsync();
                while (await r.ReadAsync())
                {
                    list.Add(new Umpire
                    {
                        UmpireId = r.GetInt32(0),
                        Name = r.GetString(1),
                        PhoneNumber = r.IsDBNull(2) ? null : r.GetString(2),
                        Email = r.IsDBNull(3) ? null : r.GetString(3),
                        IsActive = r.GetBoolean(4),
                        CreatedAt = r.GetDateTime(5)
                    });
                }
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[SqlDataRepository.GetUmpiresAsync]", ex);
            }
            return list;
        }

        public async Task<Umpire?> GetUmpireByIdAsync(int umpireId)
        {
            if (!IsConfigured) return null;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand(@"
                    SELECT UmpireId, Name, PhoneNumber, Email, IsActive, CreatedAt
                    FROM dbo.Umpires
                    WHERE UmpireId = @UmpireId", conn);
                cmd.Parameters.AddWithValue("@UmpireId", umpireId);

                using var r = await cmd.ExecuteReaderAsync();
                if (await r.ReadAsync())
                {
                    return new Umpire
                    {
                        UmpireId = r.GetInt32(0),
                        Name = r.GetString(1),
                        PhoneNumber = r.IsDBNull(2) ? null : r.GetString(2),
                        Email = r.IsDBNull(3) ? null : r.GetString(3),
                        IsActive = r.GetBoolean(4),
                        CreatedAt = r.GetDateTime(5)
                    };
                }
                return null;
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[SqlDataRepository.GetUmpireByIdAsync]", ex);
                return null;
            }
        }

        public async Task<Umpire> SaveUmpireAsync(Umpire umpire)
        {
            if (!IsConfigured) return umpire;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                if (umpire.UmpireId > 0)
                {
                    using var cmd = new SqlCommand(@"
                        UPDATE dbo.Umpires
                        SET Name = @Name, PhoneNumber = @PhoneNumber, Email = @Email, IsActive = @IsActive
                        WHERE UmpireId = @UmpireId", conn);
                    cmd.Parameters.AddWithValue("@UmpireId", umpire.UmpireId);
                    cmd.Parameters.AddWithValue("@Name", umpire.Name.Trim());
                    cmd.Parameters.AddWithValue("@PhoneNumber", (object?)umpire.PhoneNumber ?? DBNull.Value);
                    cmd.Parameters.AddWithValue("@Email", (object?)umpire.Email ?? DBNull.Value);
                    cmd.Parameters.AddWithValue("@IsActive", umpire.IsActive);
                    await cmd.ExecuteNonQueryAsync();
                    FileLogger.Log($"[SqlDataRepository] SaveUmpireAsync UPDATED UmpireId={umpire.UmpireId}");
                    return umpire;
                }
                else
                {
                    using var cmd = new SqlCommand(@"
                        INSERT INTO dbo.Umpires (Name, PhoneNumber, Email, IsActive, CreatedAt)
                        OUTPUT INSERTED.UmpireId, INSERTED.CreatedAt
                        VALUES (@Name, @PhoneNumber, @Email, @IsActive, GETUTCDATE())", conn);
                    cmd.Parameters.AddWithValue("@Name", umpire.Name.Trim());
                    cmd.Parameters.AddWithValue("@PhoneNumber", (object?)umpire.PhoneNumber ?? DBNull.Value);
                    cmd.Parameters.AddWithValue("@Email", (object?)umpire.Email ?? DBNull.Value);
                    cmd.Parameters.AddWithValue("@IsActive", umpire.IsActive);

                    using var r = await cmd.ExecuteReaderAsync();
                    if (await r.ReadAsync())
                    {
                        umpire.UmpireId = r.GetInt32(0);
                        umpire.CreatedAt = r.GetDateTime(1);
                    }
                    FileLogger.Log($"[SqlDataRepository] SaveUmpireAsync CREATED Umpire '{umpire.Name}' with UmpireId={umpire.UmpireId}");
                    return umpire;
                }
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[SqlDataRepository.SaveUmpireAsync]", ex);
                return umpire;
            }
        }

        public async Task<bool> DeleteUmpireAsync(int umpireId)
        {
            if (!IsConfigured) return false;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();

                using var cmd = new SqlCommand("DELETE FROM dbo.Umpires WHERE UmpireId = @UmpireId", conn);
                cmd.Parameters.AddWithValue("@UmpireId", umpireId);
                int rows = await cmd.ExecuteNonQueryAsync();
                FileLogger.Log($"[SqlDataRepository] DeleteUmpireAsync: UmpireId={umpireId} RowsAffected={rows}");
                return rows > 0;
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[SqlDataRepository.DeleteUmpireAsync]", ex);
                return false;
            }
        }

        // ── Match Expiry & Schedule ───────────────────────────────────────────
        public async Task<bool> ExpireMatchAsync(int matchId, string reason)
        {
            if (!IsConfigured) return false;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand(@"
                    UPDATE dbo.Matches
                    SET Status = 'Expired',
                        ExpiredAt = GETUTCDATE(),
                        ExpiredReason = @Reason,
                        EndedAt = GETUTCDATE()
                    WHERE MatchId = @MatchId", conn);
                cmd.Parameters.AddWithValue("@MatchId", matchId);
                cmd.Parameters.AddWithValue("@Reason", string.IsNullOrWhiteSpace(reason) ? "Match expired / time elapsed" : reason.Trim());

                int rows = await cmd.ExecuteNonQueryAsync();
                FileLogger.Log($"[SqlDataRepository] ExpireMatchAsync: MatchId={matchId} Status=Expired Reason='{reason}' RowsAffected={rows}");
                return rows > 0;
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[SqlDataRepository.ExpireMatchAsync]", ex);
                return false;
            }
        }

        public async Task<bool> UpdateMatchScheduleAsync(int matchId, DateTime scheduledEndTime)
        {
            if (!IsConfigured) return false;
            try
            {
                using var conn = GetConnection();
                await conn.OpenAsync();
                await EnsureSchemaAsync(conn);

                using var cmd = new SqlCommand(@"
                    UPDATE dbo.Matches
                    SET ScheduledEndTime = @ScheduledEndTime
                    WHERE MatchId = @MatchId", conn);
                cmd.Parameters.AddWithValue("@MatchId", matchId);
                cmd.Parameters.AddWithValue("@ScheduledEndTime", scheduledEndTime);

                int rows = await cmd.ExecuteNonQueryAsync();
                FileLogger.Log($"[SqlDataRepository] UpdateMatchScheduleAsync: MatchId={matchId} ScheduledEndTime={scheduledEndTime} RowsAffected={rows}");
                return rows > 0;
            }
            catch (Exception ex)
            {
                FileLogger.LogError("[SqlDataRepository.UpdateMatchScheduleAsync]", ex);
                return false;
            }
        }
    }
}
