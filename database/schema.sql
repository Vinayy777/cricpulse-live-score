-- ============================================================
-- Local Cricket Live Scoring Database Schema (SQL Server)
-- ============================================================

IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'CricketScoringDb')
BEGIN
    CREATE DATABASE CricketScoringDb;
END
GO

USE CricketScoringDb;
GO

-- 1. USERS & ROLES
IF OBJECT_ID('dbo.Users', 'U') IS NULL
CREATE TABLE dbo.Users (
    UserId INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(100) NOT NULL,
    Email NVARCHAR(150) NULL,
    Phone NVARCHAR(20) NULL,
    Role NVARCHAR(20) NOT NULL DEFAULT 'Viewer', -- Admin, Scorer, Player, Viewer
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 2. VENUES
IF OBJECT_ID('dbo.Venues', 'U') IS NULL
CREATE TABLE dbo.Venues (
    VenueId INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(150) NOT NULL,
    Address NVARCHAR(255) NULL,
    City NVARCHAR(100) NOT NULL,
    Latitude FLOAT NULL,
    Longitude FLOAT NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 3. TEAMS
IF OBJECT_ID('dbo.Teams', 'U') IS NULL
CREATE TABLE dbo.Teams (
    TeamId INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(100) NOT NULL,
    ShortName NVARCHAR(10) NOT NULL,
    LogoUrl NVARCHAR(255) NULL,
    PrimaryColor NVARCHAR(20) DEFAULT '#0ea5e9',
    CreatedBy INT NULL FOREIGN KEY REFERENCES dbo.Users(UserId),
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 4. PLAYERS
IF OBJECT_ID('dbo.Players', 'U') IS NULL
CREATE TABLE dbo.Players (
    PlayerId INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NULL FOREIGN KEY REFERENCES dbo.Users(UserId),
    Name NVARCHAR(100) NOT NULL,
    BattingStyle NVARCHAR(30) DEFAULT 'Right Handed Bat', -- Right Handed Bat, Left Handed Bat
    BowlingStyle NVARCHAR(40) DEFAULT 'Right Arm Medium', -- Right Arm Fast, Right Arm Spin, etc.
    PlayerRole NVARCHAR(30) DEFAULT 'All-Rounder', -- Batsman, Bowler, All-Rounder, Wicket-Keeper
    AvatarUrl NVARCHAR(255) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 5. TEAM PLAYERS
IF OBJECT_ID('dbo.TeamPlayers', 'U') IS NULL
CREATE TABLE dbo.TeamPlayers (
    TeamId INT NOT NULL FOREIGN KEY REFERENCES dbo.Teams(TeamId) ON DELETE CASCADE,
    PlayerId INT NOT NULL FOREIGN KEY REFERENCES dbo.Players(PlayerId) ON DELETE CASCADE,
    JerseyNo INT NULL,
    IsCaptain BIT NOT NULL DEFAULT 0,
    IsWicketKeeper BIT NOT NULL DEFAULT 0,
    PRIMARY KEY (TeamId, PlayerId)
);
GO

-- 6. TOURNAMENTS
IF OBJECT_ID('dbo.Tournaments', 'U') IS NULL
CREATE TABLE dbo.Tournaments (
    TournamentId INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(150) NOT NULL,
    StartDate DATE NULL,
    EndDate DATE NULL,
    Format NVARCHAR(30) DEFAULT 'League', -- Knockout, League, Round-Robin
    BannerUrl NVARCHAR(255) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 7. MATCHES
IF OBJECT_ID('dbo.Matches', 'U') IS NULL
CREATE TABLE dbo.Matches (
    MatchId INT IDENTITY(1,1) PRIMARY KEY,
    TournamentId INT NULL FOREIGN KEY REFERENCES dbo.Tournaments(TournamentId),
    VenueId INT NOT NULL FOREIGN KEY REFERENCES dbo.Venues(VenueId),
    Team1Id INT NOT NULL FOREIGN KEY REFERENCES dbo.Teams(TeamId),
    Team2Id INT NOT NULL FOREIGN KEY REFERENCES dbo.Teams(TeamId),
    MatchType NVARCHAR(20) DEFAULT 'T20', -- T20, ODI, 10-Over, Box Cricket
    OversLimit INT NOT NULL DEFAULT 20,
    MatchDate DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    TossWonBy INT NULL FOREIGN KEY REFERENCES dbo.Teams(TeamId),
    TossDecision NVARCHAR(10) NULL, -- Bat, Bowl
    Status NVARCHAR(20) NOT NULL DEFAULT 'Scheduled', -- Scheduled, Toss, Live, InningsBreak, Completed, Abandoned
    CurrentInningsId INT NULL,
    WinnerTeamId INT NULL FOREIGN KEY REFERENCES dbo.Teams(TeamId),
    ResultSummary NVARCHAR(255) NULL,
    StartedAt DATETIME2 NULL,
    EndedAt DATETIME2 NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 8. INNINGS
IF OBJECT_ID('dbo.Innings', 'U') IS NULL
CREATE TABLE dbo.Innings (
    InningsId INT IDENTITY(1,1) PRIMARY KEY,
    MatchId INT NOT NULL FOREIGN KEY REFERENCES dbo.Matches(MatchId) ON DELETE CASCADE,
    InningsNumber INT NOT NULL, -- 1 or 2
    BattingTeamId INT NOT NULL FOREIGN KEY REFERENCES dbo.Teams(TeamId),
    BowlingTeamId INT NOT NULL FOREIGN KEY REFERENCES dbo.Teams(TeamId),
    TotalRuns INT NOT NULL DEFAULT 0,
    TotalWickets INT NOT NULL DEFAULT 0,
    TotalOvers FLOAT NOT NULL DEFAULT 0.0,
    TotalLegalBalls INT NOT NULL DEFAULT 0,
    Extras INT NOT NULL DEFAULT 0,
    IsCompleted BIT NOT NULL DEFAULT 0,
    CurrentStrikerId INT NULL FOREIGN KEY REFERENCES dbo.Players(PlayerId),
    CurrentNonStrikerId INT NULL FOREIGN KEY REFERENCES dbo.Players(PlayerId),
    CurrentBowlerId INT NULL FOREIGN KEY REFERENCES dbo.Players(PlayerId),
    TargetRuns INT NULL,
    StartedAt DATETIME2 NULL,
    EndedAt DATETIME2 NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 9. DELIVERIES (Single Source of Truth)
IF OBJECT_ID('dbo.Deliveries', 'U') IS NULL
CREATE TABLE dbo.Deliveries (
    DeliveryId INT IDENTITY(1,1) PRIMARY KEY,
    InningsId INT NOT NULL FOREIGN KEY REFERENCES dbo.Innings(InningsId) ON DELETE CASCADE,
    OverNumber INT NOT NULL, -- 0-indexed or 1-indexed (e.g. 1st over = 1)
    BallNumber INT NOT NULL, -- 1-6 for legal balls, increments for extras
    BatsmanId INT NOT NULL FOREIGN KEY REFERENCES dbo.Players(PlayerId),
    NonStrikerId INT NOT NULL FOREIGN KEY REFERENCES dbo.Players(PlayerId),
    BowlerId INT NOT NULL FOREIGN KEY REFERENCES dbo.Players(PlayerId),
    RunsScored INT NOT NULL DEFAULT 0, -- Runs scored off the bat
    ExtraType NVARCHAR(20) NULL, -- Wide, NoBall, Bye, LegBye, Penalty, NULL
    ExtraRuns INT NOT NULL DEFAULT 0,
    IsWicket BIT NOT NULL DEFAULT 0,
    WicketType NVARCHAR(30) NULL, -- Bowled, Caught, RunOut, LBW, Stumped, HitWicket, HandledBall, TimedOut, RetiredHurt
    PlayerOutId INT NULL FOREIGN KEY REFERENCES dbo.Players(PlayerId),
    FielderId INT NULL FOREIGN KEY REFERENCES dbo.Players(PlayerId),
    Commentary NVARCHAR(255) NULL,
    IsDeleted BIT NOT NULL DEFAULT 0, -- Soft-delete flag for Undo
    CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

CREATE INDEX IX_Deliveries_Innings_Deleted ON dbo.Deliveries(InningsId, IsDeleted);
GO

-- 10. BATTING SCORECARD (Aggregated view per player)
IF OBJECT_ID('dbo.BattingScorecard', 'U') IS NULL
CREATE TABLE dbo.BattingScorecard (
    InningsId INT NOT NULL FOREIGN KEY REFERENCES dbo.Innings(InningsId) ON DELETE CASCADE,
    PlayerId INT NOT NULL FOREIGN KEY REFERENCES dbo.Players(PlayerId),
    BattingPosition INT NOT NULL DEFAULT 1,
    RunsScored INT NOT NULL DEFAULT 0,
    BallsFaced INT NOT NULL DEFAULT 0,
    Fours INT NOT NULL DEFAULT 0,
    Sixes INT NOT NULL DEFAULT 0,
    IsOut BIT NOT NULL DEFAULT 0,
    DismissalType NVARCHAR(30) NULL,
    BowlerId INT NULL FOREIGN KEY REFERENCES dbo.Players(PlayerId),
    FielderId INT NULL FOREIGN KEY REFERENCES dbo.Players(PlayerId),
    StrikeRate AS (CASE WHEN BallsFaced > 0 THEN CAST(RunsScored AS FLOAT) * 100.0 / BallsFaced ELSE 0.0 END),
    PRIMARY KEY (InningsId, PlayerId)
);
GO

-- 11. BOWLING SCORECARD (Aggregated view per bowler)
IF OBJECT_ID('dbo.BowlingScorecard', 'U') IS NULL
CREATE TABLE dbo.BowlingScorecard (
    InningsId INT NOT NULL FOREIGN KEY REFERENCES dbo.Innings(InningsId) ON DELETE CASCADE,
    PlayerId INT NOT NULL FOREIGN KEY REFERENCES dbo.Players(PlayerId),
    OversBowled FLOAT NOT NULL DEFAULT 0.0,
    LegalBalls INT NOT NULL DEFAULT 0,
    Maidens INT NOT NULL DEFAULT 0,
    RunsConceded INT NOT NULL DEFAULT 0,
    Wickets INT NOT NULL DEFAULT 0,
    Wides INT NOT NULL DEFAULT 0,
    NoBalls INT NOT NULL DEFAULT 0,
    Economy FLOAT NOT NULL DEFAULT 0.0,
    BowlingOrder INT NOT NULL DEFAULT 1,
    PRIMARY KEY (InningsId, PlayerId)
);
GO

-- 12. PLAYER CAREER STATS
IF OBJECT_ID('dbo.PlayerCareerStats', 'U') IS NULL
CREATE TABLE dbo.PlayerCareerStats (
    PlayerId INT PRIMARY KEY FOREIGN KEY REFERENCES dbo.Players(PlayerId) ON DELETE CASCADE,
    MatchesPlayed INT NOT NULL DEFAULT 0,
    InningsBatted INT NOT NULL DEFAULT 0,
    RunsTotal INT NOT NULL DEFAULT 0,
    BallsFacedTotal INT NOT NULL DEFAULT 0,
    HighestScore INT NOT NULL DEFAULT 0,
    Fifties INT NOT NULL DEFAULT 0,
    Hundreds INT NOT NULL DEFAULT 0,
    OversBowledTotal FLOAT NOT NULL DEFAULT 0.0,
    RunsConcededTotal INT NOT NULL DEFAULT 0,
    WicketsTotal INT NOT NULL DEFAULT 0,
    BestBowling NVARCHAR(20) DEFAULT '0/0',
    CatchesTotal INT NOT NULL DEFAULT 0,
    UpdatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- 13. TOURNAMENT POINTS TABLE
IF OBJECT_ID('dbo.PointsTable', 'U') IS NULL
CREATE TABLE dbo.PointsTable (
    TournamentId INT NOT NULL FOREIGN KEY REFERENCES dbo.Tournaments(TournamentId) ON DELETE CASCADE,
    TeamId INT NOT NULL FOREIGN KEY REFERENCES dbo.Teams(TeamId) ON DELETE CASCADE,
    Played INT NOT NULL DEFAULT 0,
    Won INT NOT NULL DEFAULT 0,
    Lost INT NOT NULL DEFAULT 0,
    Tied INT NOT NULL DEFAULT 0,
    NoResult INT NOT NULL DEFAULT 0,
    Points INT NOT NULL DEFAULT 0,
    NetRunRate FLOAT NOT NULL DEFAULT 0.0,
    PRIMARY KEY (TournamentId, TeamId)
);
GO
