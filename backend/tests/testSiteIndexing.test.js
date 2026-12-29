const { test } = require('node:test');
const assert = require('node:assert/strict');
const testSiteIndexing = require('../middleware/testSiteIndexing');

test('only the Render test host receives a noindex header', () => {
  for (const [hostname, expected] of [
    ['salt-and-fade-clothing-cdan.onrender.com', 'noindex, nofollow'],
    ['saltandfade.com', undefined],
    ['www.saltandfade.com', undefined],
  ]) {
    let value;
    let continued = false;
    testSiteIndexing({ hostname }, { set: (_name, header) => { value = header; } }, () => { continued = true; });
    assert.equal(value, expected);
    assert.equal(continued, true);
  }
});
