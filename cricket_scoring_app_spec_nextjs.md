# Local Cricket Scoring App — Full Build Spec (Next.js Frontend)

## 1. What this project is

A web/mobile app for scoring and following **local cricket matches** (turf matches,
local tournaments, gully cricket leagues) — same idea as Cricbuzz/ESPNcricinfo, but
for matches that will never appear on those platforms.

Core value:
- **Live ball-by-ball scoring**, entered by a scorer at the ground
- **Live scorecards** viewers can follow in real time
- **Match & tournament management** (teams, fixtures, points table)
- **Local discovery** — find matches happening nearby / at a given turf

Not in scope for v1: news, video, fantasy, commentary, DLS calculations.

---

## 2. User roles

| Role | Can do |
|---|---|
| Admin/Organizer | Create tournaments, teams, matches, venues |
| Scorer | Enter ball-by-ball data for a live match |
| Player | Has a profile; accumulates career stats across matches |
| Viewer | Follows live scores/scorecards, browses past matches, no login required |

---

## 3. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Backend API | ASP.NET Core Web API | Clean REST, decoupled from UI, ready for a future mobile client |
| Real-time | SignalR | Native .NET, integrates directly with Core Web API |
| Database | SQL Server | Stored procs for scorecard aggregation |
| Frontend | **Next.js (App Router)** | File-based routing, SSR/SSG for fast + indexable match/scorecard pages, client components for the live/real-time parts |
| Mobile (v2) | Flutter or React Native | Hits the same Web API, no backend duplication |
| Auth | ASP.NET Core Identity / JWT | Standard, works for both web and future mobile |

**Next.js-specific notes:**
- Match list, completed scorecards, player/team/tournament profile pages -> **Server Components** (SSR/SSG). Good for SEO and fast first load.
- Live scoring page (scorer) and live-viewer scorecard page -> **Client Components** (`"use client"` at the top of the file). SignalR's client library needs a real browser WebSocket context and cannot run in a server component.
- Next.js talks to the ASP.NET Core API over plain REST (`fetch`) — the .NET backend, DB schema, stored procs, and SignalR hub are unchanged from the design below regardless of frontend framework.

---

## 4. Database schema

Design principle: **`Deliveries` is the single source of truth.** Innings totals and
batting/bowling scorecards are *derived* from it (via stored proc), never
hand-maintained in parallel.

```sql
CREATE TABLE Users (
    UserId INT IDENTITY PRIMARY KEY,
    Name NVARCHAR(100) NOT NULL,
    Phone NVARCHAR(20),
    Role NVARCHAR(20) NOT NULL, -- Admin, Scorer, Player, Viewer
    CreatedAt DATETIME DEFAULT GETDATE()
);

CREATE TABLE Venues (
    VenueId INT IDENTITY PRIMARY KEY,
    Name NVARCHAR(150) NOT NULL,
    Address NVARCHAR(255),
    City NVARCHAR(100),
    Latitude FLOAT,
    Longitude FLOAT
);

CREATE TABLE Teams (
    TeamId INT IDENTITY PRIMARY KEY,
    Name NVARCHAR(100) NOT NULL,
    LogoUrl NVARCHAR(255),
    CreatedBy INT FOREIGN KEY REFERENCES Users(UserId)
);

CREATE TABLE Players (
    PlayerId INT IDENTITY PRIMARY KEY,
    UserId INT NULL FOREIGN KEY REFERENCES Users(UserId),
    Name NVARCHAR(100) NOT NULL,
    BattingStyle NVARCHAR(20),
    BowlingStyle NVARCHAR(30)
);

CREATE TABLE TeamPlayers (
    TeamId INT FOREIGN KEY REFERENCES Teams(TeamId),
    PlayerId INT FOREIGN KEY REFERENCES Players(PlayerId),
    JerseyNo INT,
    IsCaptain BIT DEFAULT 0,
    IsWicketKeeper BIT DEFAULT 0,
    PRIMARY KEY (TeamId, PlayerId)
);

CREATE TABLE Tournaments (
    TournamentId INT IDENTITY PRIMARY KEY,
    Name NVARCHAR(150) NOT NULL,
    StartDate DATE,
    EndDate DATE,
    Format NVARCHAR(20) -- Knockout, League, etc.
);

CREATE TABLE Matches (
    MatchId INT IDENTITY PRIMARY KEY,
    TournamentId INT NULL FOREIGN KEY REFERENCES Tournaments(TournamentId),
    VenueId INT FOREIGN KEY REFERENCES Venues(VenueId),
    Team1Id INT FOREIGN KEY REFERENCES Teams(TeamId),
    Team2Id INT FOREIGN KEY REFERENCES Teams(TeamId),
    MatchType NVARCHAR(20), -- T20, ODI, Custom
    OversLimit INT,
    MatchDate DATETIME,
    TossWonBy INT NULL,
    TossDecision NVARCHAR(10), -- Bat, Bowl
    Status NVARCHAR(20) DEFAULT 'Scheduled', -- Scheduled, Live, Completed, Abandoned
    WinnerTeamId INT NULL,
    ResultSummary NVARCHAR(255)
);

CREATE TABLE Innings (
    InningsId INT IDENTITY PRIMARY KEY,
    MatchId INT FOREIGN KEY REFERENCES Matches(MatchId),
    InningsNumber INT NOT NULL, -- 1 or 2
    BattingTeamId INT FOREIGN KEY REFERENCES Teams(TeamId),
    BowlingTeamId INT FOREIGN KEY REFERENCES Teams(TeamId),
    TotalRuns INT DEFAULT 0,
    TotalWickets INT DEFAULT 0,
    TotalOvers FLOAT DEFAULT 0,
    Extras INT DEFAULT 0
);

CREATE TABLE Deliveries (
    DeliveryId INT IDENTITY PRIMARY KEY,
    InningsId INT FOREIGN KEY REFERENCES Innings(InningsId),
    OverNumber INT NOT NULL,
    BallNumber INT NOT NULL,
    BatsmanId INT FOREIGN KEY REFERENCES Players(PlayerId),
    NonStrikerId INT FOREIGN KEY REFERENCES Players(PlayerId),
    BowlerId INT FOREIGN KEY REFERENCES Players(PlayerId),
    RunsScored INT DEFAULT 0,
    ExtraType NVARCHAR(10) NULL, -- Wide, NoBall, Bye, LegBye, NULL
    ExtraRuns INT DEFAULT 0,
    IsWicket BIT DEFAULT 0,
    WicketType NVARCHAR(20) NULL, -- Bowled, Caught, RunOut, LBW, Stumped...
    PlayerOutId INT NULL FOREIGN KEY REFERENCES Players(PlayerId),
    FielderId INT NULL FOREIGN KEY REFERENCES Players(PlayerId),
    IsDeleted BIT DEFAULT 0, -- soft delete for "undo last ball"
    CreatedAt DATETIME DEFAULT GETDATE()
);

CREATE TABLE BattingScorecard (
    InningsId INT FOREIGN KEY REFERENCES Innings(InningsId),
    PlayerId INT FOREIGN KEY REFERENCES Players(PlayerId),
    RunsScored INT DEFAULT 0,
    BallsFaced INT DEFAULT 0,
    Fours INT DEFAULT 0,
    Sixes INT DEFAULT 0,
    IsOut BIT DEFAULT 0,
    DismissalType NVARCHAR(20),
    BowlerId INT NULL,
    FielderId INT NULL,
    BattingPosition INT,
    PRIMARY KEY (InningsId, PlayerId)
);

CREATE TABLE BowlingScorecard (
    InningsId INT FOREIGN KEY REFERENCES Innings(InningsId),
    PlayerId INT FOREIGN KEY REFERENCES Players(PlayerId),
    OversBowled FLOAT DEFAULT 0,
    Maidens INT DEFAULT 0,
    RunsConceded INT DEFAULT 0,
    Wickets INT DEFAULT 0,
    Economy FLOAT DEFAULT 0,
    PRIMARY KEY (InningsId, PlayerId)
);

CREATE TABLE PlayerCareerStats (
    PlayerId INT PRIMARY KEY FOREIGN KEY REFERENCES Players(PlayerId),
    MatchesPlayed INT DEFAULT 0,
    RunsTotal INT DEFAULT 0,
    WicketsTotal INT DEFAULT 0,
    HighestScore INT DEFAULT 0,
    BestBowling NVARCHAR(10)
);

CREATE TABLE PointsTable (
    TournamentId INT FOREIGN KEY REFERENCES Tournaments(TournamentId),
    TeamId INT FOREIGN KEY REFERENCES Teams(TeamId),
    Played INT DEFAULT 0,
    Won INT DEFAULT 0,
    Lost INT DEFAULT 0,
    Points INT DEFAULT 0,
    NRR FLOAT DEFAULT 0,
    PRIMARY KEY (TournamentId, TeamId)
);
```

See `scorecard_logic.sql` (already generated separately) for `usp_RecalculateInnings`
and `usp_UndoLastDelivery`, which derive all scorecards from `Deliveries`.

---

## 5. System architecture

```
[Scorer's phone/web]  --POST /api/deliveries-->  [ASP.NET Core Web API]
                                                          |
                                                          v
                                          [Insert row into Deliveries]
                                                          |
                                                          v
                                      [EXEC usp_RecalculateInnings]
                                                          |
                                                          v
                              [SignalR: broadcast to group "match-{id}"]
                                                          |
                                                          v
                [Next.js client components subscribed to that group get the push]
```

- Real-time layer: SignalR hub (`ScoringHub`), one group per `matchId`. See
  `ScoringHub.cs` (already generated separately) for the hub + controller wiring.
- Undo support: soft-delete the last `Deliveries` row (`IsDeleted = 1`), then
  recalculate. Build this in from day one — scorers mis-tap constantly.
- Offline resilience: turf grounds have bad signal. Queue deliveries locally
  (IndexedDB/localStorage on the scorer's client) and sync when back online.
- Local discovery: `Venues.Latitude/Longitude`, query nearby matches with SQL
  Server `geography` type or a haversine calculation.

---

## 6. API endpoints (v1)

```
POST   /api/teams                     Create team
POST   /api/players                   Create player
POST   /api/teams/{id}/players        Add player to team

POST   /api/venues                    Create venue
POST   /api/tournaments               Create tournament

POST   /api/matches                   Create match (teams, venue, overs, date)
POST   /api/matches/{id}/toss         Record toss result
POST   /api/matches/{id}/start        Start match -> creates Innings #1

POST   /api/deliveries                Add a ball (main scoring endpoint)
POST   /api/deliveries/undo           Undo last ball

GET    /api/matches/{id}/scorecard    Full live/completed scorecard
GET    /api/matches/live              List currently live matches
GET    /api/matches/nearby?lat&lng    Local match discovery
GET    /api/tournaments/{id}/points   Points table

GET    /api/players/{id}/stats        Career stats
```

---

## 7. Next.js project structure (App Router)

```
app/
  layout.tsx                     Root layout
  page.tsx                       Home — live matches list (Server Component)
  matches/
    [matchId]/
      page.tsx                   Match scorecard (Server Component, SSR)
      live/
        page.tsx                 Live scoring/viewer view ("use client" — SignalR)
  tournaments/
    [tournamentId]/
      page.tsx                   Tournament page (fixtures, points table)
  players/
    [playerId]/
      page.tsx                   Player profile + career stats
  teams/
    [teamId]/
      page.tsx                   Team profile + match history
  scorer/
    [matchId]/
      page.tsx                   Scorer input UI ("use client" — SignalR)

lib/
  api.ts                         fetch wrappers for the ASP.NET Core API
  signalr.ts                     SignalR connection helper (client-only)

components/
  ScoreCard.tsx
  LiveScoreWidget.tsx             ("use client")
  ScorerControls.tsx              ("use client")
```

---

## 8. Build task list (phase by phase)

### Phase 0 — Setup
- [ ] Create ASP.NET Core Web API project
- [ ] Create SQL Server database, run schema script (Section 4)
- [ ] Set up BLL/DAL pattern with `CustomSqlHelper` (matches existing stack conventions)
- [ ] Create Next.js app (`npx create-next-app`, App Router, TypeScript)
- [ ] Set up SignalR on backend (`AddSignalR()`, map `ScoringHub` at `/hubs/scoring`)
- [ ] Set up `lib/api.ts` in Next.js for calling the ASP.NET Core API

### Phase 1 — Core entities (CRUD)
- [ ] Users + basic auth (JWT or Identity)
- [ ] Teams CRUD
- [ ] Players CRUD + add-to-team
- [ ] Venues CRUD
- [ ] Tournaments CRUD (optional for MVP — a match can exist standalone)

### Phase 2 — Match setup flow
- [ ] Create match (teams, venue, overs limit, date)
- [ ] Toss entry (who won, bat/bowl decision)
- [ ] Start match -> creates `Innings` row, sets `Matches.Status = 'Live'`
- [ ] Select opening batsmen + bowler for the innings

### Phase 3 — Scoring engine (the core of the app)
- [ ] `POST /api/deliveries` endpoint: insert ball, call `usp_RecalculateInnings`
- [ ] Handle all delivery types: runs, wides, no-balls, byes, leg-byes, wickets
- [ ] Strike rotation logic (odd runs / end of over swaps strike)
- [ ] End-of-over handling (new bowler selection prompt)
- [ ] End-of-innings handling (all out / overs complete) -> start Innings #2
- [ ] Match completion -> compute winner, `ResultSummary`
- [ ] Undo last ball (`POST /api/deliveries/undo`)

### Phase 4 — Real-time live scoring
- [ ] Wire `IHubContext<ScoringHub>` into the deliveries controller
- [ ] Broadcast `ScoreUpdated` after every ball
- [ ] `lib/signalr.ts`: connection helper, `joinMatch`/`leaveMatch`
- [ ] `LiveScoreWidget.tsx` ("use client"): joins group, renders on `ScoreUpdated`

### Phase 5 — Scorer UI (Next.js client component)
- [ ] `app/scorer/[matchId]/page.tsx` ("use client")
- [ ] Big-button input: runs (0–6), wide, no-ball, bye, leg-bye, wicket
- [ ] Wicket flow: dismissal type, fielder (if caught/run-out/stumped)
- [ ] Current batsmen + bowler display, strike indicator
- [ ] Undo button
- [ ] Offline queue + sync-on-reconnect

### Phase 6 — Viewer UI (Next.js server + client components)
- [ ] `app/page.tsx` — live match list (Server Component, revalidate on interval)
- [ ] `app/matches/[matchId]/live/page.tsx` — live scorecard ("use client", SignalR)
- [ ] `app/matches/[matchId]/page.tsx` — completed match scorecard (Server Component, SSR/SSG)
- [ ] Nearby matches page (geolocation-based, Server Component + client geolocation hook)

### Phase 7 — Stats & tournaments
- [ ] `PlayerCareerStats` aggregation job (run after each match completes)
- [ ] Points table calculation per tournament
- [ ] `app/players/[playerId]/page.tsx` — player profile (SSR, good for SEO)
- [ ] `app/teams/[teamId]/page.tsx` — team profile (SSR)

### Phase 8 — Polish & deploy
- [ ] Auth hardening, input validation
- [ ] Deploy API (Azure App Service / IIS) + DB (Azure SQL / on-prem SQL Server)
- [ ] Deploy Next.js app (Vercel, or Node standalone build on Azure/IIS)
- [ ] Basic error logging/monitoring

### Phase 9 (v2, optional)
- [ ] Mobile app (Flutter/React Native) hitting the same API
- [ ] Push notifications (match start, milestones)
- [ ] Commentary/highlights text feed

---

## 9. Reference files already generated for this project
- `scorecard_logic.sql` — stored procs to recalculate scorecards from `Deliveries`
- `ScoringHub.cs` — SignalR hub + controller wiring for live score push
- `er_diagram.mermaid` — full entity relationship diagram
