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
    public class DeliveriesController : ControllerBase
    {
        private readonly ICricketService _cricketService;
        private readonly IHubContext<ScoringHub> _hubContext;

        public DeliveriesController(ICricketService cricketService, IHubContext<ScoringHub> hubContext)
        {
            _cricketService = cricketService;
            _hubContext = hubContext;
        }

        [HttpPost]
        public async Task<IActionResult> AddDelivery([FromBody] DeliveryInputDto dto)
        {
            var updatedScorecard = await _cricketService.AddDeliveryAsync(dto);

            // Broadcast real-time score to everyone watching this match
            await _hubContext.Clients
                .Group(ScoringHub.GetGroupName(dto.MatchId.ToString()))
                .SendAsync("ScoreUpdated", updatedScorecard);

            return Ok(updatedScorecard);
        }

        [HttpPost("undo")]
        public async Task<IActionResult> UndoDelivery([FromBody] UndoDeliveryDto dto)
        {
            var updatedScorecard = await _cricketService.UndoDeliveryAsync(dto.MatchId, dto.InningsId);

            await _hubContext.Clients
                .Group(ScoringHub.GetGroupName(dto.MatchId.ToString()))
                .SendAsync("ScoreUpdated", updatedScorecard);

            return Ok(updatedScorecard);
        }

        [HttpPost("swap-strike")]
        public async Task<IActionResult> SwapStrike([FromQuery] int matchId, [FromQuery] int inningsId)
        {
            var updatedScorecard = await _cricketService.SwapStrikeAsync(matchId, inningsId);

            await _hubContext.Clients
                .Group(ScoringHub.GetGroupName(matchId.ToString()))
                .SendAsync("ScoreUpdated", updatedScorecard);

            return Ok(updatedScorecard);
        }

        [HttpPost("change-bowler")]
        public async Task<IActionResult> ChangeBowler([FromBody] ChangeBowlerDto dto, [FromQuery] int matchId)
        {
            var updatedScorecard = await _cricketService.ChangeBowlerAsync(matchId, dto.InningsId, dto.BowlerId);

            await _hubContext.Clients
                .Group(ScoringHub.GetGroupName(matchId.ToString()))
                .SendAsync("ScoreUpdated", updatedScorecard);

            return Ok(updatedScorecard);
        }
    }
}
