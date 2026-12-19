// Decides what a listing's history says about whether it is still open.
// No DOM in here, so the rules can be tested on their own (see freshness.test.js).
(function (root) {
  const REPORTS_TO_FLAG = 3; // only used when the employer's page can't be checked
  const PROOF_DAYS = 14;     // after two weeks, old evidence stops counting

  // events: [{ type: 'report' | 'applied' | 'employer' | 'check', daysAgo, result? }]
  // A check is Handshake reading the employer's page: result is 'open', 'closed' or 'unclear'.
  function freshness(events) {
    let reports = 0;
    let proof = null;  // latest sign that the job is open
    let closed = null; // the check that found it closed
    const counted = events
      .filter((e) => e.daysAgo <= PROOF_DAYS || e.result === 'closed')
      .sort((a, b) => b.daysAgo - a.daysAgo); // oldest first; ties keep their order
    for (const e of counted) {
      if (e.type === 'report') reports += 1;
      else if (e.type === 'applied') { proof = e; reports = Math.max(0, reports - 1); } // one student cancels one student
      else if (e.type === 'employer' || e.result === 'open') { proof = e; reports = 0; closed = null; }
      else if (e.result === 'closed') closed = e;
    }
    if (closed) return { status: 'closed', by: 'check', when: closed.daysAgo, reports, proof };
    if (reports >= REPORTS_TO_FLAG) return { status: 'closed', by: 'reports', reports, proof };
    return { status: proof ? 'open' : 'unknown', reports, proof };
  }

  const api = { freshness, REPORTS_TO_FLAG, PROOF_DAYS };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Freshness = api;
})(typeof window !== 'undefined' ? window : globalThis);
