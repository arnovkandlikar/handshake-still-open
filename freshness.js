// Decides what a listing's history says about whether it is still open.
// No DOM in here, so the rules can be tested on their own (see freshness.test.js).
(function (root) {
  const REPORTS_TO_FLAG = 3; // one student can be wrong, or mean; three is a pattern
  const PROOF_DAYS = 14;     // after two weeks, old evidence stops counting

  // events: [{ type: 'report' | 'applied' | 'employer', daysAgo }]
  function freshness(events) {
    let reports = 0;
    let proof = null;
    const recent = events
      .filter((e) => e.daysAgo <= PROOF_DAYS)
      .sort((a, b) => b.daysAgo - a.daysAgo); // oldest first; ties keep their order
    for (const e of recent) {
      if (e.type === 'report') reports += 1;
      else { proof = e; reports = 0; } // newer proof that it is open clears older reports
    }
    if (reports >= REPORTS_TO_FLAG) return { status: 'closed', reports, proof };
    if (proof) return { status: 'open', reports, proof };
    return { status: 'unknown', reports, proof };
  }

  const api = { freshness, REPORTS_TO_FLAG, PROOF_DAYS };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Freshness = api;
})(typeof window !== 'undefined' ? window : globalThis);
