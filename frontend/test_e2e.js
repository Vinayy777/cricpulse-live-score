// Node E2E Verification Script
async function runTests() {
  console.log('--- E2E VERIFICATION TEST ---');

  // 1. Backend Health
  try {
    const healthRes = await fetch('http://localhost:5000/api/health');
    console.log('1. Backend Health Endpoint:', healthRes.status, await healthRes.json());
  } catch (e) {
    console.log('1. Backend Health Error:', e.message);
  }

  // 2. Scorecard Endpoint
  try {
    const scRes = await fetch('http://localhost:5000/api/matches/1/scorecard');
    const sc = await scRes.json();
    console.log('2. Live Scorecard Endpoint:', scRes.status, `Match #${sc.match.matchId}`, `${sc.currentInnings.battingTeamName}: ${sc.currentInnings.totalRuns}/${sc.currentInnings.totalWickets} (${sc.currentInnings.totalOvers} ov)`);
  } catch (e) {
    console.log('2. Scorecard Error:', e.message);
  }

  // 3. Add Delivery Endpoint
  try {
    const addBallRes = await fetch('http://localhost:5000/api/deliveries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        matchId: 1,
        inningsId: 1,
        overNumber: 2,
        ballNumber: 1,
        batsmanId: 1,
        nonStrikerId: 2,
        bowlerId: 11,
        runsScored: 4,
        extraRuns: 0,
        isWicket: false
      })
    });
    const updatedSc = await addBallRes.json();
    console.log('3. Add Delivery (Boundary 4) Result:', addBallRes.status, `New Score: ${updatedSc.currentInnings.totalRuns}/${updatedSc.currentInnings.totalWickets} (${updatedSc.currentInnings.totalOvers} ov)`);
  } catch (e) {
    console.log('3. Add Delivery Error:', e.message);
  }

  // 4. Next.js Frontend Routes
  const routes = ['/', '/scorer/1', '/matches/1', '/tournaments', '/teams'];
  for (const r of routes) {
    try {
      const pageRes = await fetch(`http://localhost:3005${r}`);
      console.log(`4. Next.js Page [${r}]:`, pageRes.status, pageRes.statusText);
    } catch (e) {
      console.log(`4. Next.js Page [${r}] Error:`, e.message);
    }
  }

  console.log('--- ALL E2E CHECKS COMPLETED ---');
}

runTests();
