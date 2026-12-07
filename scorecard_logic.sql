-- ============================================================
-- Deliveries is the source of truth. Everything else (innings
-- totals, batting/bowling scorecards) is derived from it.
-- Call usp_RecalculateInnings after every ball is inserted or
-- undone, from your BLL (not as a DB trigger) -- you need the
-- app layer to fire the SignalR broadcast right after too.
--
-- Assumes Deliveries has an IsDeleted BIT column for "undo".
-- ============================================================

CREATE OR ALTER PROCEDURE dbo.usp_RecalculateInnings
    @InningsId INT
AS
BEGIN
    SET NOCOUNT ON;

    -- 1. Innings totals
    UPDATE i
    SET
        TotalRuns    = agg.TotalRuns,
        TotalWickets = agg.TotalWickets,
        TotalOvers   = agg.TotalOvers,
        Extras       = agg.TotalExtras
    FROM Innings i
    CROSS APPLY (
        SELECT
            SUM(d.RunsScored + ISNULL(d.ExtraRuns, 0)) AS TotalRuns,
            SUM(CASE WHEN d.IsWicket = 1 THEN 1 ELSE 0 END) AS TotalWickets,
            -- legal balls only (wides/no-balls don't count toward the over)
            CAST(SUM(CASE WHEN d.ExtraType IS NULL OR d.ExtraType NOT IN ('Wide','NoBall')
                          THEN 1 ELSE 0 END) AS FLOAT) / 6 AS TotalOvers,
            SUM(ISNULL(d.ExtraRuns, 0)) AS TotalExtras
        FROM Deliveries d
        WHERE d.InningsId = @InningsId AND d.IsDeleted = 0
    ) agg
    WHERE i.InningsId = @InningsId;

    -- 2. Batting scorecard (upsert per player)
    ;WITH BattingAgg AS (
        SELECT
            d.BatsmanId AS PlayerId,
            SUM(d.RunsScored) AS RunsScored,
            SUM(CASE WHEN d.ExtraType IS NULL OR d.ExtraType <> 'Wide' THEN 1 ELSE 0 END) AS BallsFaced,
            SUM(CASE WHEN d.RunsScored = 4 THEN 1 ELSE 0 END) AS Fours,
            SUM(CASE WHEN d.RunsScored = 6 THEN 1 ELSE 0 END) AS Sixes
        FROM Deliveries d
        WHERE d.InningsId = @InningsId AND d.IsDeleted = 0
        GROUP BY d.BatsmanId
    )
    MERGE BattingScorecard AS target
    USING BattingAgg AS src
        ON target.InningsId = @InningsId AND target.PlayerId = src.PlayerId
    WHEN MATCHED THEN UPDATE SET
        RunsScored = src.RunsScored,
        BallsFaced = src.BallsFaced,
        Fours      = src.Fours,
        Sixes      = src.Sixes
    WHEN NOT MATCHED THEN
        INSERT (InningsId, PlayerId, RunsScored, BallsFaced, Fours, Sixes)
        VALUES (@InningsId, src.PlayerId, src.RunsScored, src.BallsFaced, src.Fours, src.Sixes);

    -- Dismissals -- separate pass since not every batsman is out
    UPDATE bs
    SET IsOut = 1,
        DismissalType = d.WicketType,
        BowlerId = d.BowlerId,
        FielderId = d.FielderId
    FROM BattingScorecard bs
    JOIN Deliveries d
        ON d.InningsId = bs.InningsId
       AND d.PlayerOutId = bs.PlayerId
       AND d.IsWicket = 1
       AND d.IsDeleted = 0
    WHERE bs.InningsId = @InningsId;

    -- 3. Bowling scorecard (upsert per bowler)
    ;WITH BowlingAgg AS (
        SELECT
            d.BowlerId AS PlayerId,
            SUM(CASE WHEN d.ExtraType IS NULL OR d.ExtraType NOT IN ('Wide','NoBall')
                     THEN 1 ELSE 0 END) AS LegalBalls,
            SUM(d.RunsScored + ISNULL(d.ExtraRuns, 0)) AS RunsConceded,
            SUM(CASE WHEN d.IsWicket = 1 AND d.WicketType <> 'RunOut' THEN 1 ELSE 0 END) AS Wickets
        FROM Deliveries d
        WHERE d.InningsId = @InningsId AND d.IsDeleted = 0
        GROUP BY d.BowlerId
    )
    MERGE BowlingScorecard AS target
    USING BowlingAgg AS src
        ON target.InningsId = @InningsId AND target.PlayerId = src.PlayerId
    WHEN MATCHED THEN UPDATE SET
        OversBowled  = CAST(src.LegalBalls / 6 AS INT) + (src.LegalBalls % 6) / 10.0,
        RunsConceded = src.RunsConceded,
        Wickets      = src.Wickets,
        Economy      = CASE WHEN src.LegalBalls > 0
                             THEN src.RunsConceded / (src.LegalBalls / 6.0)
                             ELSE 0 END
    WHEN NOT MATCHED THEN
        INSERT (InningsId, PlayerId, OversBowled, RunsConceded, Wickets, Economy)
        VALUES (
            @InningsId, src.PlayerId,
            CAST(src.LegalBalls / 6 AS INT) + (src.LegalBalls % 6) / 10.0,
            src.RunsConceded, src.Wickets,
            CASE WHEN src.LegalBalls > 0 THEN src.RunsConceded / (src.LegalBalls / 6.0) ELSE 0 END
        );
END
GO


-- ============================================================
-- Undo the last ball entered for an innings (soft delete),
-- then recompute everything. Scorers WILL mis-tap constantly --
-- build this in from day one.
-- ============================================================
CREATE OR ALTER PROCEDURE dbo.usp_UndoLastDelivery
    @InningsId INT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @LastDeliveryId INT;

    SELECT TOP 1 @LastDeliveryId = DeliveryId
    FROM Deliveries
    WHERE InningsId = @InningsId AND IsDeleted = 0
    ORDER BY DeliveryId DESC;

    IF @LastDeliveryId IS NOT NULL
    BEGIN
        UPDATE Deliveries SET IsDeleted = 1 WHERE DeliveryId = @LastDeliveryId;
        EXEC dbo.usp_RecalculateInnings @InningsId;
    END
END
GO
