const test = require('node:test');
const assert = require('node:assert/strict');
const { isValidSpecialId } = require('./special-id-policy');

test('accepts numeric digit IDs across the supported levels', () => {
  assert.equal(isValidSpecialId('70000001', 'Digit', 1), true);
  assert.equal(isValidSpecialId('123', 'Digit', 8), true);
});

test('rejects non-numeric digit IDs', () => {
  assert.equal(isValidSpecialId('12A45', 'Digit', 4), false);
});

test('accepts ordinary letter IDs only from L4 to L7 and 5-8 characters', () => {
  assert.equal(isValidSpecialId('ABC12', 'Letter', 4), true);
  assert.equal(isValidSpecialId('ABCDEFGH', 'Letter', 7), true);
});

test('rejects out-of-policy letter IDs and invalid levels', () => {
  assert.equal(isValidSpecialId('AURA', 'Letter', 4), false);
  assert.equal(isValidSpecialId('FOUNDER', 'Letter', 8), false);
  assert.equal(isValidSpecialId('ABCDE', 'Letter', 3), false);
  assert.equal(isValidSpecialId('12345', 'Other', 4), false);
});
