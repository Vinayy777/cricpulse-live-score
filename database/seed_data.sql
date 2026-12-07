-- ============================================================
-- Seed Sample Data for Testing & Instant Demo
-- ============================================================

USE CricketScoringDb;
GO

SET NOCOUNT ON;

-- 1. Insert Users
INSERT INTO dbo.Users (Name, Email, Phone, Role)
VALUES 
('Rahul Sharma', 'rahul@cricket.local', '+91 9876543210', 'Admin'),
('Amit Patel', 'amit@cricket.local', '+91 9876543211', 'Scorer'),
('Vikram Singh', 'vikram@cricket.local', '+91 9876543212', 'Player');

-- 2. Insert Venues
INSERT INTO dbo.Venues (Name, Address, City, Latitude, Longitude)
VALUES
('Shivaji Park Ground', 'Dadar West', 'Mumbai', 19.0269, 72.8373),
('Marine Drive Turf Arena', 'Nariman Point', 'Mumbai', 18.9242, 72.8223),
('Koramangala Box Arena', '5th Block Koramangala', 'Bangalore', 12.9352, 77.6245);

-- 3. Insert Teams
INSERT INTO dbo.Teams (Name, ShortName, LogoUrl, PrimaryColor)
VALUES
('Mumbai Titans', 'MT', '🏏', '#3b82f6'),
('Bangalore Blasters', 'BB', '⚡', '#ef4444'),
('Chennai Royals', 'CR', '🦁', '#eab308'),
('Delhi Dynamos', 'DD', '🦅', '#8b5cf6');

-- 4. Insert Players
-- Mumbai Titans Players (IDs 1-6)
INSERT INTO dbo.Players (Name, BattingStyle, BowlingStyle, PlayerRole)
VALUES
('Rohit Verma', 'Right Handed Bat', 'Right Arm Offbreak', 'Batsman'),
('Suraj Yadav', 'Right Handed Bat', 'Right Arm Medium', 'Batsman'),
('Hardik Sen', 'Right Handed Bat', 'Right Arm Fast-Medium', 'All-Rounder'),
('Kishan Rao', 'Left Handed Bat', 'None', 'Wicket-Keeper'),
('Jasprit Bumrah', 'Right Handed Bat', 'Right Arm Fast', 'Bowler'),
('Varun Chakra', 'Right Handed Bat', 'Right Arm Legbreak', 'Bowler');

-- Bangalore Blasters Players (IDs 7-12)
INSERT INTO dbo.Players (Name, BattingStyle, BowlingStyle, PlayerRole)
VALUES
('Virat Kohli', 'Right Handed Bat', 'Right Arm Medium', 'Batsman'),
('Faf Duplessis', 'Right Handed Bat', 'Right Arm Legbreak', 'Batsman'),
('Glenn Maxwell', 'Right Handed Bat', 'Right Arm Offbreak', 'All-Rounder'),
('Dinesh Karthik', 'Right Handed Bat', 'None', 'Wicket-Keeper'),
('Mohammed Siraj', 'Right Handed Bat', 'Right Arm Fast', 'Bowler'),
('Harshal Patel', 'Right Handed Bat', 'Right Arm Medium-Fast', 'Bowler');

-- Map Players to Teams
INSERT INTO dbo.TeamPlayers (TeamId, PlayerId, JerseyNo, IsCaptain, IsWicketKeeper)
VALUES
(1, 1, 45, 1, 0),
(1, 2, 63, 0, 0),
(1, 3, 33, 0, 0),
(1, 4, 18, 0, 1),
(1, 5, 93, 0, 0),
(1, 6, 29, 0, 0),
(2, 7, 18, 1, 0),
(2, 8, 13, 0, 0),
(2, 9, 32, 0, 0),
(2, 10, 19, 0, 1),
(2, 11, 73, 0, 0),
(2, 12, 8, 0, 0);

-- 5. Insert Tournament
INSERT INTO dbo.Tournaments (Name, StartDate, EndDate, Format)
VALUES ('Mumbai Premier Turf Championship 2026', '2026-09-01', '2026-09-15', 'T20 League');

-- 6. Insert Match
INSERT INTO dbo.Matches (TournamentId, VenueId, Team1Id, Team2Id, MatchType, OversLimit, MatchDate, TossWonBy, TossDecision, Status)
VALUES (1, 1, 1, 2, 'T20', 20, SYSUTCDATETIME(), 1, 'Bat', 'Live');

-- 7. Insert Innings 1
INSERT INTO dbo.Innings (MatchId, InningsNumber, BattingTeamId, BowlingTeamId, CurrentStrikerId, CurrentNonStrikerId, CurrentBowlerId)
VALUES (1, 1, 1, 2, 1, 2, 11);

UPDATE dbo.Matches SET CurrentInningsId = 1 WHERE MatchId = 1;
GO
