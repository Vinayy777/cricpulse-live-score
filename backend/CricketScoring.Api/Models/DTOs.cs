using System;
using System.Collections.Generic;

namespace CricketScoring.Api.Models
{
    public class DeliveryInputDto
    {
        public int MatchId { get; set; }
        public int InningsId { get; set; }
        public int OverNumber { get; set; }
        public int BallNumber { get; set; }
        public int BatsmanId { get; set; }
        public int? NonStrikerId { get; set; }
        public int BowlerId { get; set; }
        public int RunsScored { get; set; }
        public string? ExtraType { get; set; } // Wide, NoBall, Bye, LegBye, Penalty, null
        public int ExtraRuns { get; set; }
        public bool IsWicket { get; set; }
        public string? WicketType { get; set; } // Bowled, Caught, RunOut, LBW, Stumped, HitWicket...
        public int? PlayerOutId { get; set; }
        public int? FielderId { get; set; }
        public string? Commentary { get; set; }
        public int? NextBatsmanId { get; set; } // If a wicket fell, scorer can pick the new incoming batsman right away
    }

    public class UndoDeliveryDto
    {
        public int InningsId { get; set; }
        public int MatchId { get; set; }
    }

    public class CreateMatchDto
    {
        public int? TournamentId { get; set; }
        public int VenueId { get; set; }
        public int Team1Id { get; set; }
        public int Team2Id { get; set; }
        public string MatchType { get; set; } = "T20";
        public int OversLimit { get; set; } = 20;
        public DateTime MatchDate { get; set; } = DateTime.UtcNow;
        public int? TossWonBy { get; set; }
        public string? TossDecision { get; set; }
        public bool AllowLastManStanding { get; set; } = false;
        public int PlayersPerTeam { get; set; } = 11;
        public List<int> Team1PlayerIds { get; set; } = new();
        public List<int> Team2PlayerIds { get; set; } = new();
        public int? Team1CaptainId { get; set; }
        public int? Team1WicketKeeperId { get; set; }
        public int? Team2CaptainId { get; set; }
        public int? Team2WicketKeeperId { get; set; }
        public List<MatchUmpireDto>? Umpires { get; set; } = new();
    }

    public class MatchUmpireDto
    {
        public int UmpireId { get; set; }
        public string? UmpireRole { get; set; } = "First";
        public string? UmpireName { get; set; }
    }

    public class RecordTossDto
    {
        public int TossWonBy { get; set; }
        public string TossDecision { get; set; } = "Bat"; // Bat or Bowl
    }

    public class StartInningsDto
    {
        public int MatchId { get; set; }
        public int InningsNumber { get; set; } // 1 or 2
        public int BattingTeamId { get; set; }
        public int BowlingTeamId { get; set; }
        public int StrikerId { get; set; }
        public int? NonStrikerId { get; set; }
        public int OpeningBowlerId { get; set; }
        public int? TargetRuns { get; set; }
    }

    public class ChangeBowlerDto
    {
        public int InningsId { get; set; }
        public int BowlerId { get; set; }
    }

    public class SwapStrikeDto
    {
        public int InningsId { get; set; }
    }

    public class ScorecardResponseDto
    {
        public CricketMatch Match { get; set; } = new();
        public Innings CurrentInnings { get; set; } = new();
        public List<Innings> AllInnings { get; set; } = new();
        public BattingScorecardItem? CurrentStriker { get; set; }
        public BattingScorecardItem? CurrentNonStriker { get; set; }
        public BowlingScorecardItem? CurrentBowler { get; set; }
        public List<Delivery> RecentDeliveries { get; set; } = new();
        public double CurrentRunRate { get; set; }
        public double? RequiredRunRate { get; set; }
        public int? RunsNeeded { get; set; }
        public int? BallsRemaining { get; set; }
        public string StatusSummary { get; set; } = string.Empty;
    }
}
