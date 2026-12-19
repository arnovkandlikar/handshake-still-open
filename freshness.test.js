const test = require('node:test');
const assert = require('node:assert');
const { freshness } = require('./freshness.js');
const r = (daysAgo) => ({ type: 'report', daysAgo });

test('no history says nothing either way', () => assert.equal(freshness([]).status, 'unknown'));
test('two reports do not flag a job', () => assert.equal(freshness([r(2), r(1)]).status, 'unknown'));
test('three reports flag it', () => assert.equal(freshness([r(2), r(1), r(0)]).status, 'closed'));
test('reports older than two weeks are ignored', () => assert.equal(freshness([r(20), r(19), r(0)]).status, 'unknown'));
test('employer confirming clears earlier reports', () =>
  assert.equal(freshness([r(5), r(4), r(3), { type: 'employer', daysAgo: 1 }]).status, 'open'));
test('new reports after a confirmation can flag it again', () =>
  assert.equal(freshness([{ type: 'employer', daysAgo: 9 }, r(3), r(2), r(0)]).status, 'closed'));
test('old proof expires', () => assert.equal(freshness([{ type: 'applied', daysAgo: 30 }]).status, 'unknown'));
