using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using System.Threading.Tasks;
using CricketScoring.Api.Hubs;
using CricketScoring.Api.Models;
using CricketScoring.Api.Services;

namespace CricketScoring.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class MatchesController : ControllerBase
    {
        private readonly ICricketService _cricketService;
        private readonly IHubContext<ScoringHub> _hubContext;

        public MatchesController(ICricketService cricketService, IHubContext<ScoringHub> hubContext)
        {
            _cricketService = cricketService;
            _hubContext = hubContext;
        }

        [HttpGet]
        public async Task<IActionResult> GetMatches(
            [FromQuery] string? status = null,
            [FromQuery] System.DateTime? fromDate = null,
            [FromQuery] System.DateTime? toDate = null,
            [FromQuery] string? dateFilter = null)
        {
            var matches = await _cricketService.GetMatchesAsync(status, fromDate, toDate, dateFilter);
            return Ok(matches);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetMatch(int id)
        {
            var match = await _cricketService.GetMatchByIdAsync(id);
            if (match == null) return NotFound();
            return Ok(match);
        }

        [HttpGet("{id}/scorecard")]
        public async Task<IActionResult> GetScorecard(int id)
        {
            var scorecard = await _cricketService.GetScorecardAsync(id);
            if (scorecard == null) return NotFound();
            return Ok(scorecard);
        }

        [HttpPost]
        public async Task<IActionResult> CreateMatch([FromBody] CreateMatchDto dto)
        {
            var match = await _cricketService.CreateMatchAsync(dto);
            return CreatedAtAction(nameof(GetMatch), new { id = match.MatchId }, match);
        }

        [HttpPost("{id}/toss")]
        public async Task<IActionResult> RecordToss(int id, [FromBody] RecordTossDto dto)
        {
            var match = await _cricketService.RecordTossAsync(id, dto);
            if (match == null) return NotFound();

            var scorecard = await _cricketService.GetScorecardAsync(id);
            if (scorecard != null)
            {
                await _hubContext.Clients
                    .Group(ScoringHub.GetGroupName(id.ToString()))
                    .SendAsync("ScoreUpdated", scorecard);
            }

            return Ok(match);
        }

        [HttpPost("{id}/start-innings")]
        [HttpPost("innings/start")]
        public async Task<IActionResult> StartInnings([FromRoute] int? id, [FromBody] StartInningsDto dto)
        {
            if (id.HasValue && id.Value > 0)
            {
                dto.MatchId = id.Value;
            }
            var inn = await _cricketService.StartInningsAsync(dto);
            if (inn == null) return NotFound();

            var scorecard = await _cricketService.GetScorecardAsync(dto.MatchId);
            if (scorecard != null)
            {
                await _hubContext.Clients
                    .Group(ScoringHub.GetGroupName(dto.MatchId.ToString()))
                    .SendAsync("ScoreUpdated", scorecard);
            }

            return Ok(inn);
        }

        [HttpPatch("{id}/expire")]
        [HttpPost("{id}/expire")]
        public async Task<IActionResult> ExpireMatch(int id, [FromBody] ExpireMatchDto dto)
        {
            var success = await _cricketService.ExpireMatchAsync(id, dto?.Reason ?? "Expired by Admin");
            if (!success) return NotFound(new { message = $"Match {id} not found." });

            var scorecard = await _cricketService.GetScorecardAsync(id);
            if (scorecard != null)
            {
                await _hubContext.Clients
                    .Group(ScoringHub.GetGroupName(id.ToString()))
                    .SendAsync("ScoreUpdated", scorecard);
            }

            return Ok(new { success = true, matchId = id, status = "Expired", reason = dto?.Reason });
        }

        [HttpPatch("{id}/schedule")]
        [HttpPost("{id}/schedule")]
        public async Task<IActionResult> UpdateSchedule(int id, [FromBody] UpdateScheduleDto dto)
        {
            if (dto == null || dto.ScheduledEndTime == default)
                return BadRequest(new { message = "ScheduledEndTime is required." });

            var success = await _cricketService.UpdateMatchScheduleAsync(id, dto.ScheduledEndTime);
            if (!success) return NotFound(new { message = $"Match {id} not found." });

            return Ok(new { success = true, matchId = id, scheduledEndTime = dto.ScheduledEndTime });
        }
    }
}
