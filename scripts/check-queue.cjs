const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
(async () => {
  const stored = new Map();
  global.sessionStorage = { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value) };
  global.localStorage = { getItem: () => null };
  const source = fs.readFileSync(path.join(__dirname, '../api.js'), 'utf8');
  const api = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  for (const [current, issued, increment, expected] of [
    [0, 0, 1, 1], [0, 0, 5, 5], [0, 0, 10, 10],
    [56, 56, 1, 57], [60, 56, 5, 65], [60, 56, 10, 70],
    [9998, 0, 1, 9999], [9997, 0, 5, 9999], [9995, 0, 10, 9999],
    [9999, 0, 10, 9999]
  ]) {
    stored.set('smartqpass.demo.queue', JSON.stringify({ currentNumber: current, issuedCount: issued, redeemedCount: 0 }));
    const result = await api.callNumbers(increment);
    assert.equal(result.currentNumber, expected);
    assert.equal(result.issuedCount, issued, 'pre-calling must not issue tickets');
    assert.equal(result.redeemedCount, 0, 'pre-calling must not redeem tickets');
    assert.equal(api.nextCallNumber(current, increment), expected, 'confirmation target matches result');
  }
  console.log('Passed: pre-calling without tickets, crossing issued count, +1/+5/+10, 9999 cap, unchanged ticket statistics');
})().catch(error => { console.error(error); process.exit(1); });
