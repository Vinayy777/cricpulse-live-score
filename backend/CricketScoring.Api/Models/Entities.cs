using System;
using System.Collections.Generic;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace CricketScoring.Api.Models
{
    public class FlexibleStringConverter : JsonConverter<string>
    {
        public override string? Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
        {
            if (reader.TokenType == JsonTokenType.Number)
            {
                if (reader.TryGetInt64(out long l)) return l.ToString();
                if (reader.TryGetDouble(out double d)) return d.ToString();
            }
            if (reader.TokenType == JsonTokenType.True) return "true";
            if (reader.TokenType == JsonTokenType.False) return "false";
            if (reader.TokenType == JsonTokenType.Null) return null;
            return reader.GetString();
        }

        public override void Write(Utf8JsonWriter writer, string value, JsonSerializerOptions options)
        {
            writer.WriteStringValue(value);
        }
    }

    // ─── App User (registered via Google OAuth or email) ─────────────────────
    public class AppUser
    {
        public int UserId { get; set; }
        public string? GoogleId { get; set; }         // null for email-only users
        public string Email { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string? AvatarUrl { get; set; }
        /// <summary>Fan | Scorer | Umpire | Admin | SuperAdmin</summary>
        public string Role { get; set; } = "Fan";
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? LastLoginAt { get; set; }
        public string? PasswordHash { get; set; }     // null for Google-only users
    }

    // ─── JWT Auth response DTO ────────────────────────────────────────────────
    public class AuthResponseDto
    {
        public string Token { get; set; } = string.Empty;
        public AppUser User { get; set; } = new();
    }

    // ─── Umpire ───────────────────────────────────────────────────────────────
    public class Umpire
    {
        public int UmpireId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? PhoneNumber { get; set; }
        public string? Email { get; set; }
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    // ─── Match Umpire Assignment ──────────────────────────────────────────────
    public class MatchUmpire
    {
        public int MatchUmpireId { get; set; }
        public int MatchId { get; set; }
        public int UmpireId { get; set; }
        public string UmpireName { get; set; } = string.Empty;
        /// <summary>First | Second | ThirdUmpire</summary>
        public string UmpireRole { get; set; } = "First";
    }

    // ─── Assign Role DTO ─────────────────────────────────────────────────────
    public class AssignRoleDto
    {
        public int TargetUserId { get; set; }
        public string NewRole { get; set; } = "Fan";
    }

    public class ExpireMatchDto
    {
        public string Reason { get; set; } = string.Empty;
    }

    public class UpdateScheduleDto
    {
        public DateTime ScheduledEndTime { get; set; }
    }

    // ─── Legacy User (kept for compatibility) ─────────────────────────────────
    public class User
    {
        public int UserId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string Role { get; set; } = "Viewer";
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    public class Venue
    {
        public int VenueId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Address { get; set; }
        public string City { get; set; } = string.Empty;
        public string PitchType { get; set; } = "Artificial Turf";
        
        [JsonConverter(typeof(FlexibleStringConverter))]
        public string BoundaryLength { get; set; } = "50 meters";
        public bool HasFloodlights { get; set; } = true;
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
    }

    public class Team
    {
        public int TeamId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string ShortName { get; set; } = string.Empty;
        public string? LogoUrl { get; set; }
        public string PrimaryColor { get; set; } = "#3b82f6";
        public int? CreatedBy { get; set; }
        public List<Player> Players { get; set; } = new();
    }

    public class Player
    {
        public int PlayerId { get; set; }
        public int? UserId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string BattingStyle { get; set; } = "Right Handed Bat";
        public string BowlingStyle { get; set; } = "Right Arm Medium";
        public string PlayerRole { get; set; } = "All-Rounder";
        public string? AvatarUrl { get; set; }
        public int? JerseyNo { get; set; }
        public bool IsCaptain { get; set; }
        public bool IsWicketKeeper { get; set; }
        public int? TeamId { get; set; }
    }

    public class Tournament
    {
        public int TournamentId { get; set; }
        public string Name { get; set; } = string.Empty;
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public string Format { get; set; } = "T20 League";
        public string? BannerUrl { get; set; }
    }

    public class CricketMatch
    {
        public int MatchId { get; set; }
        public int? TournamentId { get; set; }
        public int VenueId { get; set; }
        public string? VenueName { get; set; }
        public string? City { get; set; }
        public int Team1Id { get; set; }
        public Team? Team1 { get; set; }
        public int Team2Id { get; set; }
        public Team? Team2 { get; set; }
        public string MatchType { get; set; } = "T20";
        public int OversLimit { get; set; } = 20;
        public DateTime MatchDate { get; set; } = DateTime.UtcNow;
        public int? TossWonBy { get; set; }
        public string? TossDecision { get; set; } // Bat or Bowl
        public string Status { get; set; } = "Scheduled"; // Scheduled, Toss, Live, InningsBreak, Completed, Abandoned, Expired
        public int? CurrentInningsId { get; set; }
        public int? WinnerTeamId { get; set; }
        public string? ResultSummary { get; set; }
        public bool AllowLastManStanding { get; set; } = false;
        public int PlayersPerTeam { get; set; } = 11;
        public List<int> Team1PlayerIds { get; set; } = new();
        public List<int> Team2PlayerIds { get; set; } = new();
        public int? Team1CaptainId { get; set; }
        public int? Team1WicketKeeperId { get; set; }
        public int? Team2CaptainId { get; set; }
        public int? Team2WicketKeeperId { get; set; }
        public DateTime? StartedAt { get; set; }
        public DateTime? EndedAt { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        // ── Match lifecycle / expiry ──
        public DateTime? ScheduledEndTime { get; set; }   // Admin-editable; defaults to matchDate + 4h
        public DateTime? ExpiredAt { get; set; }          // Set when Admin expires match
        public string? ExpiredReason { get; set; }        // Mandatory reason on expiry
        public List<MatchUmpire> Umpires { get; set; } = new();
    }

    public class Innings
    {
        public int InningsId { get; set; }
        public int MatchId { get; set; }
        public int InningsNumber { get; set; } // 1 or 2
        public int BattingTeamId { get; set; }
        public string BattingTeamName { get; set; } = string.Empty;
        public int BowlingTeamId { get; set; }
        public string BowlingTeamName { get; set; } = string.Empty;
        public int TotalRuns { get; set; }
        public int TotalWickets { get; set; }
        public double TotalOvers { get; set; }
        public int TotalLegalBalls { get; set; }
        public int Extras { get; set; }
        public bool IsCompleted { get; set; }
        public int? CurrentStrikerId { get; set; }
        public int? CurrentNonStrikerId { get; set; }
        public int? CurrentBowlerId { get; set; }
        public int? TargetRuns { get; set; }
        public DateTime? StartedAt { get; set; }
        public DateTime? EndedAt { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public List<Delivery> Deliveries { get; set; } = new();
        public List<BattingScorecardItem> BattingScorecard { get; set; } = new();
        public List<BowlingScorecardItem> BowlingScorecard { get; set; } = new();
    }

    public class Delivery
    {
        public int DeliveryId { get; set; }
        public int InningsId { get; set; }
        public int OverNumber { get; set; }
        public int BallNumber { get; set; }
        public int BatsmanId { get; set; }
        public string? BatsmanName { get; set; }
        public int? NonStrikerId { get; set; }
        public string? NonStrikerName { get; set; }
        public int BowlerId { get; set; }
        public string? BowlerName { get; set; }
        public int RunsScored { get; set; }
        public string? ExtraType { get; set; } // Wide, NoBall, Bye, LegBye, Penalty, null
        public int ExtraRuns { get; set; }
        public bool IsWicket { get; set; }
        public string? WicketType { get; set; } // Bowled, Caught, RunOut, LBW, Stumped, HitWicket...
        public int? PlayerOutId { get; set; }
        public string? PlayerOutName { get; set; }
        public int? FielderId { get; set; }
        public string? FielderName { get; set; }
        public string? Commentary { get; set; }
        public bool IsDeleted { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    public class BattingScorecardItem
    {
        public int InningsId { get; set; }
        public int PlayerId { get; set; }
        public string PlayerName { get; set; } = string.Empty;
        public int BattingPosition { get; set; }
        public int RunsScored { get; set; }
        public int BallsFaced { get; set; }
        public int Fours { get; set; }
        public int Sixes { get; set; }
        public bool IsOut { get; set; }
        public string? DismissalType { get; set; }
        public int? BowlerId { get; set; }
        public string? BowlerName { get; set; }
        public int? FielderId { get; set; }
        public string? FielderName { get; set; }
        public double StrikeRate => BallsFaced > 0 ? (RunsScored * 100.0 / BallsFaced) : 0.0;
        public bool IsOnCrease { get; set; }
        public bool IsStriker { get; set; }
    }

    public class BowlingScorecardItem
    {
        public int InningsId { get; set; }
        public int PlayerId { get; set; }
        public string PlayerName { get; set; } = string.Empty;
        public int LegalBalls { get; set; }
        public double OversBowled { get; set; }
        public int Maidens { get; set; }
        public int RunsConceded { get; set; }
        public int Wickets { get; set; }
        public int Wides { get; set; }
        public int NoBalls { get; set; }
        public double Economy => LegalBalls > 0 ? (RunsConceded / (LegalBalls / 6.0)) : 0.0;
        public bool IsCurrentBowler { get; set; }
    }

    public class PointsTableItem
    {
        public int TournamentId { get; set; }
        public int TeamId { get; set; }
        public string TeamName { get; set; } = string.Empty;
        public string TeamShortName { get; set; } = string.Empty;
        public int Played { get; set; }
        public int Won { get; set; }
        public int Lost { get; set; }
        public int Tied { get; set; }
        public int NoResult { get; set; }
        public int Points { get; set; }
        public double NetRunRate { get; set; }
    }
}
