using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using CricketScoring.Api.Models;
using CricketScoring.Api.Services;
using Microsoft.Extensions.Configuration;

namespace CricketScoring.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class TeamsController : ControllerBase
    {
        private readonly ICricketService _cricketService;

        public TeamsController(ICricketService cricketService)
        {
            _cricketService = cricketService;
        }

        [HttpGet]
        public async Task<IActionResult> GetTeams()
        {
            var teams = await _cricketService.GetTeamsAsync();
            return Ok(teams);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetTeam(int id)
        {
            var team = await _cricketService.GetTeamByIdAsync(id);
            if (team == null) return NotFound(new { message = $"Team {id} not found." });
            return Ok(team);
        }

        [HttpPost]
        public async Task<IActionResult> CreateTeam([FromBody] Team team)
        {
            FileLogger.Log($"[TeamsController] Received POST /api/teams: Name='{team?.Name}', ShortName='{team?.ShortName}'");
            if (team == null || string.IsNullOrWhiteSpace(team.Name))
                return BadRequest(new { message = "Team name is required." });

            try
            {
                var created = await _cricketService.CreateTeamAsync(team);
                FileLogger.Log($"[TeamsController] Responding 201 Created for Team '{created.Name}', TeamId={created.TeamId}");
                return CreatedAtAction(nameof(GetTeam), new { id = created.TeamId }, created);
            }
            catch (InvalidOperationException ex)
            {
                FileLogger.Log($"[TeamsController] Conflict creating team: {ex.Message}", "WARN");
                return Conflict(new { message = ex.Message });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateTeam(int id, [FromBody] Team team)
        {
            if (team == null) return BadRequest(new { message = "Team data is required." });

            try
            {
                var updated = await _cricketService.UpdateTeamAsync(id, team);
                if (updated == null) return NotFound(new { message = $"Team {id} not found." });
                return Ok(updated);
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteTeam(int id)
        {
            var success = await _cricketService.DeleteTeamAsync(id);
            if (!success) return NotFound(new { message = $"Team {id} not found." });
            return Ok(new { success = true, message = $"Team {id} deleted successfully." });
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class PlayersController : ControllerBase
    {
        private readonly ICricketService _cricketService;

        public PlayersController(ICricketService cricketService)
        {
            _cricketService = cricketService;
        }

        [HttpGet]
        public async Task<IActionResult> GetPlayers([FromQuery] int? teamId = null)
        {
            var players = await _cricketService.GetPlayersAsync(teamId);
            return Ok(players);
        }

        [HttpPost]
        public async Task<IActionResult> CreatePlayer([FromBody] Player player)
        {
            if (player == null || string.IsNullOrWhiteSpace(player.Name))
                return BadRequest(new { message = "Player name is required." });

            var created = await _cricketService.CreatePlayerAsync(player);
            return Ok(created);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdatePlayer(int id, [FromBody] Player player)
        {
            if (player == null) return BadRequest(new { message = "Player data is required." });

            var updated = await _cricketService.UpdatePlayerAsync(id, player);
            if (updated == null) return NotFound(new { message = $"Player {id} not found." });
            return Ok(updated);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeletePlayer(int id)
        {
            var success = await _cricketService.DeletePlayerAsync(id);
            if (!success) return NotFound(new { message = $"Player {id} not found." });
            return Ok(new { success = true, message = $"Player {id} deleted successfully." });
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class VenuesController : ControllerBase
    {
        private readonly ICricketService _cricketService;

        public VenuesController(ICricketService cricketService)
        {
            _cricketService = cricketService;
        }

        [HttpGet]
        public async Task<IActionResult> GetVenues()
        {
            var venues = await _cricketService.GetVenuesAsync();
            return Ok(venues);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetVenue(int id)
        {
            var venue = await _cricketService.GetVenueByIdAsync(id);
            if (venue == null) return NotFound(new { message = $"Venue {id} not found." });
            return Ok(venue);
        }

        [HttpPost]
        public async Task<IActionResult> CreateVenue([FromBody] Venue venue)
        {
            if (venue == null || string.IsNullOrWhiteSpace(venue.Name))
                return BadRequest(new { message = "Venue name is required." });

            try
            {
                var created = await _cricketService.CreateVenueAsync(venue);
                return CreatedAtAction(nameof(GetVenue), new { id = created.VenueId }, created);
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateVenue(int id, [FromBody] Venue venue)
        {
            if (venue == null) return BadRequest(new { message = "Venue data is required." });

            try
            {
                var updated = await _cricketService.UpdateVenueAsync(id, venue);
                if (updated == null) return NotFound(new { message = $"Venue {id} not found." });
                return Ok(updated);
            }
            catch (InvalidOperationException ex)
            {
                return Conflict(new { message = ex.Message });
            }
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteVenue(int id)
        {
            var success = await _cricketService.DeleteVenueAsync(id);
            if (!success) return NotFound(new { message = $"Venue {id} not found." });
            return Ok(new { success = true, message = $"Venue {id} deleted successfully." });
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class TournamentsController : ControllerBase
    {
        private readonly ICricketService _cricketService;

        public TournamentsController(ICricketService cricketService)
        {
            _cricketService = cricketService;
        }

        [HttpGet]
        public async Task<IActionResult> GetTournaments()
        {
            var tournaments = await _cricketService.GetTournamentsAsync();
            return Ok(tournaments);
        }

        [HttpPost]
        public async Task<IActionResult> CreateTournament([FromBody] Tournament tournament)
        {
            if (tournament == null || string.IsNullOrWhiteSpace(tournament.Name))
                return BadRequest(new { message = "Tournament name is required." });

            var created = await _cricketService.CreateTournamentAsync(tournament);
            return Ok(created);
        }

        [HttpGet("{id}/points")]
        public async Task<IActionResult> GetPointsTable(int id)
        {
            var points = await _cricketService.GetPointsTableAsync(id);
            return Ok(points);
        }

        [HttpPut("{id}/points")]
        public async Task<IActionResult> UpdatePointsTable(int id, [FromBody] List<PointsTableItem> items)
        {
            if (items == null) return BadRequest(new { message = "Points table data is required." });
            FileLogger.Log($"[TournamentsController] Updating PointsTable for Tournament {id} ({items.Count} teams)");
            var updated = await _cricketService.UpdatePointsTableAsync(id, items);
            return Ok(updated);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteTournament(int id)
        {
            FileLogger.Log($"[TournamentsController] Deleting Tournament {id}");
            var success = await _cricketService.DeleteTournamentAsync(id);
            if (!success) return NotFound(new { message = $"Tournament {id} not found." });
            return Ok(new { success = true, message = $"Tournament {id} deleted successfully." });
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class UmpiresController : ControllerBase
    {
        private readonly ICricketService _cricketService;

        public UmpiresController(ICricketService cricketService)
        {
            _cricketService = cricketService;
        }

        [HttpGet]
        public async Task<IActionResult> GetUmpires()
        {
            var list = await _cricketService.GetUmpiresAsync();
            return Ok(list);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetUmpire(int id)
        {
            var item = await _cricketService.GetUmpireByIdAsync(id);
            if (item == null) return NotFound(new { message = $"Umpire {id} not found." });
            return Ok(item);
        }

        [HttpPost]
        public async Task<IActionResult> CreateUmpire([FromBody] Umpire umpire)
        {
            if (umpire == null || string.IsNullOrWhiteSpace(umpire.Name))
                return BadRequest(new { message = "Umpire name is required." });

            var created = await _cricketService.SaveUmpireAsync(umpire);
            return Ok(created);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateUmpire(int id, [FromBody] Umpire umpire)
        {
            if (umpire == null) return BadRequest(new { message = "Umpire data is required." });
            umpire.UmpireId = id;
            var updated = await _cricketService.SaveUmpireAsync(umpire);
            return Ok(updated);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteUmpire(int id)
        {
            var success = await _cricketService.DeleteUmpireAsync(id);
            if (!success) return NotFound(new { message = $"Umpire {id} not found." });
            return Ok(new { success = true, message = $"Umpire {id} deleted." });
        }
    }
}
