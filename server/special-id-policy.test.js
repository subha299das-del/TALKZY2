const test = require('node:test');
const assert = require('node:assert/strict');
const { isValidSpecialId } = require('./special-id-policy');

test('accepts ordinary Digit ID lengths by level', () => {
  assert.equal(isValidSpecialId('1234567', 'Digit', 1, '7-8 Digits'), true);
  assert.equal(isValidSpecialId('12345678', 'Digit', 1, '7-8 Digits'), true);
  assert.equal(isValidSpecialId('123456', 'Digit', 2, '6 Digits'), true);
  assert.equal(isValidSpecialId('12345', 'Digit', 3, '5-6 Digits'), true);
});

test('enforces matching and straight Digit categories', () => {
  assert.equal(isValidSpecialId('777777', 'Digit', 4, '6-8 Digits matching'), true);
  assert.equal(isValidSpecialId('123456', 'Digit', 4, '6-8 Straights'), true);
  assert.equal(isValidSpecialId('654321', 'Digit', 4, '6-8 Straights'), true);
  assert.equal(isValidSpecialId('67890', 'Digit', 5, '5 Straights'), true);
  assert.equal(isValidSpecialId('09876', 'Digit', 5, '5 Straights'), true);
  assert.equal(isValidSpecialId('123456', 'Digit', 4, '6-8 Digits matching'), false);
  assert.equal(isValidSpecialId('777777', 'Digit', 4, '6-8 Straights'), false);
});

test('enforces the L7 100-increment category', () => {
  for (const id of ['100','200','300','400','500','600','700','800','900']) {
    assert.equal(isValidSpecialId(id, 'Digit', 7, '3 Digit, 100 Increments'), true);
  }
  assert.equal(isValidSpecialId('101', 'Digit', 7, '3 Digit, 100 Increments'), false);
});

test('accepts ordinary letters only at L4-L7 with 5-8 characters', () => {
  assert.equal(isValidSpecialId('ABC12', 'Letter', 4, 'Ordinary Letters'), true);
  assert.equal(isValidSpecialId('ABCDEFGH', 'Letter', 7, 'Ordinary Letters'), true);
  assert.equal(isValidSpecialId('AURA', 'Letter', 4, 'Ordinary Letters'), false);
  assert.equal(isValidSpecialId('FOUNDER', 'Letter', 8, 'Ordinary Letters'), false);
});

test('rejects wrong categories, malformed IDs and invalid levels', () => {
  assert.equal(isValidSpecialId('12A45', 'Digit', 4, '5 Digits AB'), false);
  assert.equal(isValidSpecialId('12345', 'Digit', 4, '6-8 Straights'), false);
  assert.equal(isValidSpecialId('ABCDE', 'Letter', 3, 'Ordinary Letters'), false);
  assert.equal(isValidSpecialId('12345', 'Other', 4, '5 Digits AB'), false);
});
