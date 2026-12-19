const test = require('node:test');
const assert = require('node:assert');
const { freshness } = require('./freshness.js');
const r = (daysAgo) => ({ type: 'report', daysAgo });
const check = (result, daysAgo = 0) => ({ type: 'check', result, daysAgo });
const applied = (daysAgo) => ({ type: 'applied', daysAgo });
const employer = (daysAgo) => ({ type: 'employer', daysAgo });
const status = (...events) => freshness(events).status;

test('no history says nothing either way', () => assert.equal(status(), 'unknown'));
test('one report is enough when the employer page is closed', () => assert.equal(status(r(0), check('closed')), 'closed'));
test('a fake report does nothing when the page is open', () => assert.equal(status(r(0), check('open')), 'open'));
test('even three fake reports do nothing when the page is open', () => assert.equal(status(r(2), r(1), r(0), check('open')), 'open'));
test('an unreadable page needs three reports', () => {
  assert.equal(status(r(1), r(0), check('unclear')), 'unknown');
  assert.equal(status(r(2), r(1), r(0), check('unclear')), 'closed');
});
test('one "I applied" cancels one report, not all of them', () => {
  assert.equal(freshness([r(3), r(2), applied(1)]).reports, 1);
  assert.equal(status(r(5), r(4), r(3), r(2), applied(1)), 'closed');
});
test('one "I applied" cannot reopen a page we saw closed', () => assert.equal(status(check('closed', 2), applied(0)), 'closed'));
test('the employer can reopen a job', () => assert.equal(status(check('closed', 3), employer(1)), 'open'));
test('reports older than two weeks are ignored', () => assert.equal(status(r(20), r(19), r(0)), 'unknown'));
test('old proof expires, but a closed page stays closed', () => {
  assert.equal(status(applied(30)), 'unknown');
  assert.equal(status(check('closed', 30)), 'closed');
});
