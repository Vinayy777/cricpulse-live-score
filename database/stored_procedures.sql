-- ============================================================
-- Stored Procedures for Derived Scorecard Recalculation and Undo
-- ============================================================

USE CricketScoringDb;
GO

-- 1. RECALCULATE INNINGS (Derives all scorecards from active Deliveries)
CREATE OR ALTER PROCEDURE dbo.usp_RecalculateInnings
    @InningsId INT
AS
BEGIN
    SET NOCOUNT ON;

    -- A. Innings Totals
    UPDATE i
    SET
        TotalRuns       = ISNULL(agg.TotalRuns, 0),
        TotalWickets    = ISNULL(agg.TotalWickets, 0),
        TotalLegalBalls = ISNULL(agg.LegalBalls, 0),
        TotalOvers      = CAST(ISNULL(agg.LegalBalls, 0) / 6 AS INT) + (ISNULL(agg.LegalBalls, 0) % 6) / 10.0,
        Extras          = ISNULL(agg.TotalExtras, 0)
    FROM dbo.Innings i
    CROSS APPLY (
        SELECT
            SUM(d.RunsScored + ISNULL(d.ExtraRuns, 0)) AS TotalRuns,
            SUM(CASE WHEN d.IsWicket = 1 THEN 1 ELSE 0 END) AS TotalWickets,
            SUM(CASE WHEN d.ExtraType IS NULL OR d.ExtraType NOT IN ('Wide', 'NoBall') THEN 1 ELSE 0 END) AS LegalBalls,
            SUM(ISNULL(d.ExtraRuns, 0)) AS TotalExtras
        FROM dbo.Deliveries d
        WHERE d.InningsId = @InningsId AND d.IsDeleted = 0
    ) agg
    WHERE i.InningsId = @InningsId;

    -- B. Batting Scorecard (Upsert per batsman)
    ;WITH BattingAgg AS (
        SELECT
            d.BatsmanId AS PlayerId,
            SUM(d.RunsScored) AS RunsScored,
            SUM(CASE WHEN d.ExtraType IS NULL OR d.ExtraType <> 'Wide' THEN 1 ELSE 0 END) AS BallsFaced,
            SUM(CASE WHEN d.RunsScored = 4 THEN 1 ELSE 0 END) AS Fours,
            SUM(CASE WHEN d.RunsScored = 6 THEN 1 ELSE 0 END) AS Sixes
        FROM dbo.Deliveries d
        WHERE d.InningsId = @InningsId AND d.IsDeleted = 0
        GROUP BY d.BatsmanId
    )
    MERGE dbo.BattingScorecard AS target
    USING BattingAgg AS src
        ON target.InningsId = @InningsId AND target.PlayerId = src.PlayerId
    WHEN MATCHED THEN UPDATE SET
        RunsScored = src.RunsScored,
        BallsFaced = src.BallsFaced,
        Fours      = src.Fours,
        Sixes      = src.Sixes
    WHEN NOT MATCHED THEN
        INSERT (InningsId, PlayerId, RunsScored, BallsFaced, Fours, Sixes, IsOut)
        VALUES (@InningsId, src.PlayerId, src.RunsScored, src.BallsFaced, src.Fours, src.Sixes, 0);

    -- Also ensure non-strikers who haven't faced balls are registered in scorecard
    INSERT INTO dbo.BattingScorecard (InningsId, PlayerId, RunsScored, BallsFaced, Fours, Sixes, IsOut)
    SELECT DISTINCT d.InningsId, d.NonStrikerId, 0, 0, 0, 0, 0
    FROM dbo.Deliveries d
    WHERE d.InningsId = @InningsId AND d.IsDeleted = 0
      AND NOT EXISTS (
          SELECT 1 FROM dbo.BattingScorecard bs 
          WHERE bs.InningsId = @InningsId AND bs.PlayerId = d.NonStrikerId
      );

    -- Reset dismissal info and re-apply from active deliveries
    UPDATE bs
    SET IsOut = 0,
        DismissalType = NULL,
        BowlerId = NULL,
        FielderId = NULL
    FROM dbo.BattingScorecard bs
    WHERE bs.InningsId = @InningsId;

    -- Apply dismissals
    UPDATE bs
    SET IsOut = 1,
        DismissalType = d.WicketType,
        BowlerId = d.BowlerId,
        FielderId = d.FielderId
    FROM dbo.BattingScorecard bs
    JOIN dbo.Deliveries d
        ON d.InningsId = bs.InningsId
       AND d.PlayerOutId = bs.PlayerId
       AND d.IsWicket = 1
       AND d.IsDeleted = 0
    WHERE bs.InningsId = @InningsId;

    -- C. Bowling Scorecard (Upsert per bowler)
    ;WITH BowlingAgg AS (
        SELECT
            d.BowlerId AS PlayerId,
            SUM(CASE WHEN d.ExtraType IS NULL OR d.ExtraType NOT IN ('Wide', 'NoBall') THEN 1 ELSE 0 END) AS LegalBalls,
            -- Bowler concedes runs from bat + Wides + NoBalls (Byes and LegByes don't count against bowler)
            SUM(d.RunsScored + CASE WHEN d.ExtraType IN ('Wide', 'NoBall') THEN ISNULL(d.ExtraRuns, 0) ELSE 0 END) AS RunsConceded,
            SUM(CASE WHEN d.IsWicket = 1 AND d.WicketType NOT IN ('RunOut', 'TimedOut', 'HandledBall', 'RetiredHurt') THEN 1 ELSE 0 END) AS Wickets,
            SUM(CASE WHEN d.ExtraType = 'Wide' THEN 1 ELSE 0 END) AS Wides,
            SUM(CASE WHEN d.ExtraType = 'NoBall' THEN 1 ELSE 0 END) AS NoBalls
        FROM dbo.Deliveries d
        WHERE d.InningsId = @InningsId AND d.IsDeleted = 0
        GROUP BY d.BowlerId
    )
    MERGE dbo.BowlingScorecard AS target
    USING BowlingAgg AS src
        ON target.InningsId = @InningsId AND target.PlayerId = src.PlayerId
    WHEN MATCHED THEN UPDATE SET
        LegalBalls   = src.LegalBalls,
        OversBowled  = CAST(src.LegalBalls / 6 AS INT) + (src.LegalBalls % 6) / 10.0,
        RunsConceded = src.RunsConceded,
        Wickets      = src.Wickets,
        Wides        = src.Wides,
        NoBalls      = src.NoBalls,
        Economy      = CASE WHEN src.LegalBalls > 0 THEN CAST(src.RunsConceded AS FLOAT) / (src.LegalBalls / 6.0) ELSE 0.0 END
    WHEN NOT MATCHED THEN
        INSERT (InningsId, PlayerId, LegalBalls, OversBowled, RunsConceded, Wickets, Wides, NoBalls, Economy)
        VALUES (
            @InningsId, src.PlayerId, src.LegalBalls,
            CAST(src.LegalBalls / 6 AS INT) + (src.LegalBalls % 6) / 10.0,
            src.RunsConceded, src.Wickets, src.Wides, src.NoBalls,
            CASE WHEN src.LegalBalls > 0 THEN CAST(src.RunsConceded AS FLOAT) / (src.LegalBalls / 6.0) ELSE 0.0 END
        );

    -- D. Check Match Completion / Target Reached
    DECLARE @MatchId INT, @InningsNumber INT, @TargetRuns INT, @OversLimit INT;
    SELECT @MatchId = i.MatchId, @InningsNumber = i.InningsNumber, @TargetRuns = i.TargetRuns, @OversLimit = m.OversLimit
    FROM dbo.Innings i
    JOIN dbo.Matches m ON m.MatchId = i.MatchId
    WHERE i.InningsId = @InningsId;

    DECLARE @CurrentRuns INT, @CurrentWickets INT, @CurrentLegalBalls INT, @BattingTeamId INT, @BowlingTeamId INT;
    SELECT @CurrentRuns = TotalRuns, @CurrentWickets = TotalWickets, @CurrentLegalBalls = TotalLegalBalls, @BattingTeamId = BattingTeamId, @BowlingTeamId = BowlingTeamId
    FROM dbo.Innings WHERE InningsId = @InningsId;

    IF @InningsNumber = 2 AND @TargetRuns IS NOT NULL
    BEGIN
        IF @CurrentRuns >= @TargetRuns
        BEGIN
            UPDATE dbo.Innings SET IsCompleted = 1, EndedAt = SYSUTCDATETIME() WHERE InningsId = @InningsId;
            UPDATE dbo.Matches
            SET Status = 'Completed',
                EndedAt = SYSUTCDATETIME(),
                WinnerTeamId = @BattingTeamId,
                ResultSummary = (SELECT Name FROM dbo.Teams WHERE TeamId = @BattingTeamId) + ' won by ' + CAST((10 - @CurrentWickets) AS NVARCHAR(10)) + ' wickets'
            WHERE MatchId = @MatchId;
        END
        ELSE IF @CurrentWickets >= 10 OR @CurrentLegalBalls >= (@OversLimit * 6)
        BEGIN
            UPDATE dbo.Innings SET IsCompleted = 1, EndedAt = SYSUTCDATETIME() WHERE InningsId = @InningsId;
            IF @CurrentRuns = (@TargetRuns - 1)
            BEGIN
                UPDATE dbo.Matches SET Status = 'Completed', EndedAt = SYSUTCDATETIME(), WinnerTeamId = NULL, ResultSummary = 'Match Tied' WHERE MatchId = @MatchId;
            END
            ELSE
            BEGIN
                UPDATE dbo.Matches
                SET Status = 'Completed',
                    EndedAt = SYSUTCDATETIME(),
                    WinnerTeamId = @BowlingTeamId,
                    ResultSummary = (SELECT Name FROM dbo.Teams WHERE TeamId = @BowlingTeamId) + ' won by ' + CAST((@TargetRuns - 1 - @CurrentRuns) AS NVARCHAR(10)) + ' runs'
                WHERE MatchId = @MatchId;
            END
        END
    END
END
GO

-- 2. UNDO LAST DELIVERY
CREATE OR ALTER PROCEDURE dbo.usp_UndoLastDelivery
    @InningsId INT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @LastDeliveryId INT;

    SELECT TOP 1 @LastDeliveryId = DeliveryId
    FROM dbo.Deliveries
    WHERE InningsId = @InningsId AND IsDeleted = 0
    ORDER BY DeliveryId DESC;

    IF @LastDeliveryId IS NOT NULL
    BEGIN
        UPDATE dbo.Deliveries SET IsDeleted = 1 WHERE DeliveryId = @LastDeliveryId;
        EXEC dbo.usp_RecalculateInnings @InningsId;
    END
END
GO
