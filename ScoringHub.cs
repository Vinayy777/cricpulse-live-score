using Microsoft.AspNetCore.SignalR;
using Microsoft.AspNetCore.Mvc;
using System.Threading.Tasks;

namespace CricketScoring.Hubs
{
    // Clients join a group per match, so a live-score update for
    // Match #42 only goes to people actually watching Match #42.
    public class ScoringHub : Hub
    {
        public async Task JoinMatch(string matchId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, GetGroupName(matchId));
        }

        public async Task LeaveMatch(string matchId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, GetGroupName(matchId));
        }

        private static string GetGroupName(string matchId) => $"match-{matchId}";
    }
}

// ============================================================
// Program.cs wiring
// ============================================================
//
// builder.Services.AddSignalR();
// ...
// app.MapHub<CricketScoring.Hubs.ScoringHub>("/hubs/scoring");


namespace CricketScoring.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class DeliveriesController : ControllerBase
    {
        private readonly IHubContext<CricketScoring.Hubs.ScoringHub> _hubContext;
        private readonly IDeliveryService _deliveryService; // wraps your BLL/DAL + CustomSqlHelper

        public DeliveriesController(
            IHubContext<CricketScoring.Hubs.ScoringHub> hubContext,
            IDeliveryService deliveryService)
        {
            _hubContext = hubContext;
            _deliveryService = deliveryService;
        }

        // Scorer taps "4 runs" / "wicket" / "wide" -> this fires
        [HttpPost]
        public async Task<IActionResult> AddDelivery([FromBody] DeliveryDto dto)
        {
            // 1. Insert the ball, then call usp_RecalculateInnings via CustomSqlHelper
            var updatedScorecard = _deliveryService.AddDeliveryAndRecalculate(dto);

            // 2. Push the new scorecard to everyone watching this match live
            await _hubContext.Clients
                .Group($"match-{dto.MatchId}")
                .SendAsync("ScoreUpdated", updatedScorecard);

            return Ok(updatedScorecard);
        }

        [HttpPost("undo")]
        public async Task<IActionResult> UndoLastDelivery(int inningsId, int matchId)
        {
            var updatedScorecard = _deliveryService.UndoLastDelivery(inningsId);

            await _hubContext.Clients
                .Group($"match-{matchId}")
                .SendAsync("ScoreUpdated", updatedScorecard);

            return Ok(updatedScorecard);
        }
    }
}

// ============================================================
// Client side (viewer's browser) -- plain JS, works fine
// alongside jQuery pages if you go that route for the viewer UI
// ============================================================
//
// const connection = new signalR.HubConnectionBuilder()
//     .withUrl("/hubs/scoring")
//     .build();
//
// connection.on("ScoreUpdated", (scorecard) => {
//     renderScorecard(scorecard); // update the DOM
// });
//
// connection.start().then(() => connection.invoke("JoinMatch", matchId));
