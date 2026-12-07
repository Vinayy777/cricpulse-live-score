import * as signalR from '@microsoft/signalr';
import { ScorecardResponseDto } from '../types/cricket';

export const getHubUrl = (): string => {
  const envUrl = process.env.NEXT_PUBLIC_HUB_URL;
  if (envUrl && (envUrl.startsWith('/') || !envUrl.includes('localhost'))) {
    return envUrl;
  }
  if (typeof window !== 'undefined' && window.location.hostname) {
    if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      return `${window.location.protocol}//${window.location.hostname}:5000/hubs/scoring`;
    }
  }
  return envUrl || 'http://localhost:5000/hubs/scoring';
};

class SignalRManager {
  private connection: signalR.HubConnection | null = null;
  private currentMatchId: string | null = null;
  private listeners: ((scorecard: ScorecardResponseDto) => void)[] = [];

  public async start(matchId: string, onScoreUpdated: (scorecard: ScorecardResponseDto) => void) {
    this.listeners.push(onScoreUpdated);

    if (this.connection && this.connection.state === signalR.HubConnectionState.Connected) {
      if (this.currentMatchId !== matchId) {
        if (this.currentMatchId) {
          await this.connection.invoke('LeaveMatch', this.currentMatchId);
        }
        this.currentMatchId = matchId;
        await this.connection.invoke('JoinMatch', matchId);
      }
      return;
    }

    try {
      this.connection = new signalR.HubConnectionBuilder()
        .withUrl(getHubUrl(), {
          skipNegotiation: false,
          transport: signalR.HttpTransportType.WebSockets | signalR.HttpTransportType.LongPolling
        })
        .withAutomaticReconnect([0, 2000, 5000, 10000])
        .configureLogging(signalR.LogLevel.Warning)
        .build();

      this.connection.on('ScoreUpdated', (scorecard: ScorecardResponseDto) => {
        this.listeners.forEach(cb => cb(scorecard));
      });

      await this.connection.start();
      this.currentMatchId = matchId;
      await this.connection.invoke('JoinMatch', matchId);
    } catch {
      // Live hub server not reachable right now; fallback local polling/state will seamlessly handle updates
    }
  }

  public async stop() {
    if (this.connection) {
      if (this.currentMatchId) {
        try {
          await this.connection.invoke('LeaveMatch', this.currentMatchId);
        } catch {
          // ignore
        }
      }
      try {
        await this.connection.stop();
      } catch {
        // ignore
      }
      this.connection = null;
      this.currentMatchId = null;
      this.listeners = [];
    }
  }
}

export const signalRManager = new SignalRManager();
