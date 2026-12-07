using Microsoft.AspNetCore.SignalR;
using System.Threading.Tasks;

namespace CricketScoring.Api.Hubs
{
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

        public static string GetGroupName(string matchId) => $"match-{matchId}";
    }
}
