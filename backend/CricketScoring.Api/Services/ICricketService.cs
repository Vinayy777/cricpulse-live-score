using System.Collections.Generic;
using System.Threading.Tasks;
using CricketScoring.Api.Models;

namespace CricketScoring.Api.Services
{
    public interface ICricketService
    {
        Task<List<CricketMatch>> GetMatchesAsync(string? status = null, System.DateTime? fromDate = null, System.DateTime? toDate = null, string? dateFilter = null);
        Task<CricketMatch?> GetMatchByIdAsync(int matchId);
        Task<ScorecardResponseDto?> GetScorecardAsync(int matchId);
        Task<CricketMatch> CreateMatchAsync(CreateMatchDto dto);
        Task<CricketMatch?> RecordTossAsync(int matchId, RecordTossDto dto);
        Task<Innings?> StartInningsAsync(StartInningsDto dto);
        Task<ScorecardResponseDto> AddDeliveryAsync(DeliveryInputDto dto);
        Task<ScorecardResponseDto> UndoDeliveryAsync(int matchId, int inningsId);
        Task<ScorecardResponseDto> SwapStrikeAsync(int matchId, int inningsId);
        Task<ScorecardResponseDto> ChangeBowlerAsync(int matchId, int inningsId, int bowlerId);
        
        Task<List<Team>> GetTeamsAsync();
        Task<Team?> GetTeamByIdAsync(int teamId);
        Task<Team> CreateTeamAsync(Team team);
        Task<Team?> UpdateTeamAsync(int teamId, Team team);
        Task<bool> DeleteTeamAsync(int teamId);
        
        Task<List<Player>> GetPlayersAsync(int? teamId = null);
        Task<Player> CreatePlayerAsync(Player player);
        Task<Player?> UpdatePlayerAsync(int playerId, Player player);
        Task<bool> DeletePlayerAsync(int playerId);
        
        Task<List<Venue>> GetVenuesAsync();
        Task<Venue?> GetVenueByIdAsync(int venueId);
        Task<Venue> CreateVenueAsync(Venue venue);
        Task<Venue?> UpdateVenueAsync(int venueId, Venue venue);
        Task<bool> DeleteVenueAsync(int venueId);

        Task<List<Tournament>> GetTournamentsAsync();
        Task<Tournament> CreateTournamentAsync(Tournament tournament);
        Task<bool> DeleteTournamentAsync(int tournamentId);
        Task<List<PointsTableItem>> GetPointsTableAsync(int tournamentId);
        Task<List<PointsTableItem>> UpdatePointsTableAsync(int tournamentId, List<PointsTableItem> items);

        // Match Lifecycle & Expiry
        Task<bool> ExpireMatchAsync(int matchId, string reason);
        Task<bool> UpdateMatchScheduleAsync(int matchId, System.DateTime scheduledEndTime);

        // Umpires Management
        Task<List<Umpire>> GetUmpiresAsync();
        Task<Umpire?> GetUmpireByIdAsync(int umpireId);
        Task<Umpire> SaveUmpireAsync(Umpire umpire);
        Task<bool> DeleteUmpireAsync(int umpireId);
    }
}
