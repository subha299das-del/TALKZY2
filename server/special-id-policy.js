function isStraight(id) {
  const digits = id.split('').map(Number);
  const ascending = digits.every((digit, index) => index === 0 || digit === (digits[index - 1] + 1) % 10);
  const descending = digits.every((digit, index) => index === 0 || digit === (digits[index - 1] + 9) % 10);
  return ascending || descending;
}

function isMatching(id) {
  return id.length > 1 && id.split('').every(digit => digit === id[0]);
}

function isValidSpecialId(specialId, type, level, category) {
  const id = String(specialId || '').trim();
  const numericLevel = Number(level);
  if (!Number.isInteger(numericLevel) || numericLevel < 1 || numericLevel > 8) return false;

  if (type === 'Letter') {
    return numericLevel >= 4 && numericLevel <= 7 && /^[A-Za-z0-9]{5,8}$/.test(id);
  }
  if (type !== 'Digit' || !/^\d+$/.test(id)) return false;

  const group = String(category || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const length = id.length;
  switch (numericLevel) {
    case 1: return group === '7-8 digits' && length >= 7 && length <= 8;
    case 2: return group === '6 digits' && length === 6;
    case 3: return group === '5-6 digits' && length >= 5 && length <= 6;
    case 4:
      if (group === '5 digits ab') return length === 5;
      if (group === '6-8 digits matching') return length >= 6 && length <= 8 && isMatching(id);
      if (group === '6-8 straights') return length >= 6 && length <= 8 && isStraight(id);
      return false;
    case 5:
      if (group === '4 digits') return length === 4;
      if (group === '5 digits matching') return length === 5 && isMatching(id);
      if (group === '5 straights') return length === 5 && isStraight(id);
      return false;
    case 6:
      if (group === '3 digits') return length === 3;
      if (group === '4 digits matching') return length === 4 && isMatching(id);
      if (group === '4 straights') return length === 4 && isStraight(id);
      return false;
    case 7:
      if (group === '3 digit, 100 increments') return /^(100|200|300|400|500|600|700|800|900)$/.test(id);
      if (group === '3 digits matching') return length === 3 && isMatching(id);
      if (group === '3 straights') return length === 3 && isStraight(id);
      return false;
    case 8:
      if (group === '2 digits') return length === 2;
      if (group === '2 digits matching') return length === 2 && isMatching(id);
      if (group === '2 straights') return length === 2 && isStraight(id);
      return false;
    default: return false;
  }
}

module.exports = { isValidSpecialId };
