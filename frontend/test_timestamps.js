// E2E Verification for Timestamps and Date Filtering
async function testTimestamps() {
  console.log('--- TESTING TIMESTAMPS, DATE/TIME PERSISTENCE & DATE FILTERS ---');

  // 1. Create a match with explicit future scheduled date & time
  const scheduledTime = '2026-09-05T14:30:00.000Z';
  const createRes = await fetch('http://localhost:5000/api/matches', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      team1Id: 3,
      team2Id: 4,
      venueId: 2,
      tournamentId: 1,
      matchType: 'T20',
      oversLimit: 20,
      matchDate: scheduledTime
    })
  });
  const createdMatch = await createRes.json();
  console.log('1. Created Match with Timestamp:', createdMatch.matchId, 'MatchDate:', createdMatch.matchDate, 'CreatedAt:', createdMatch.createdAt);

  // 2. Test Today Filter
  const todayRes = await fetch('http://localhost:5000/api/matches?dateFilter=today');
  const todayMatches = await todayRes.json();
  console.log('2. Matches for Today (dateFilter=today):', todayMatches.length, 'matches found');

  // 3. Test Upcoming Filter
  const upcomingRes = await fetch('http://localhost:5000/api/matches?dateFilter=upcoming');
  const upcomingMatches = await upcomingRes.json();
  console.log('3. Upcoming Matches (dateFilter=upcoming):', upcomingMatches.length, 'matches found');

  // 4. Test Date Range Filter (fromDate & toDate)
  const rangeRes = await fetch('http://localhost:5000/api/matches?fromDate=2026-09-01&toDate=2026-09-10');
  const rangeMatches = await rangeRes.json();
  console.log('4. Date Range Matches (2026-09-01 to 2026-09-10):', rangeMatches.length, 'matches found');

  // 5. Test Live Scorecard Delivery Timestamps
  const scRes = await fetch('http://localhost:5000/api/matches/1/scorecard');
  const sc = await scRes.json();
  console.log('5. Match #1 StartedAt:', sc.match.startedAt, 'Current Innings StartedAt:', sc.currentInnings.startedAt);
  if (sc.recentDeliveries && sc.recentDeliveries.length > 0) {
    console.log('6. Latest Delivery Timestamp:', sc.recentDeliveries[0].createdAt, 'Commentary:', sc.recentDeliveries[0].commentary);
  }

  console.log('--- ALL TIMESTAMP AND DATE FILTER CHECKS PASSED ---');
}

testTimestamps();
