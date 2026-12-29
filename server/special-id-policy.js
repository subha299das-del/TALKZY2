function isValidSpecialId(specialId, type, level) {
  const id = String(specialId || '').trim();
  const numericLevel = Number(level);
  if (!Number.isInteger(numericLevel) || numericLevel < 1 || numericLevel > 8) return false;
  if (type === 'Digit') return /^\d{1,12}$/.test(id);
  if (type === 'Letter') return numericLevel >= 4 && numericLevel <= 7 && /^[A-Za-z0-9]{5,8}$/.test(id);
  return false;
}

module.exports = { isValidSpecialId };
