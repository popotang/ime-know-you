'use strict';

function contribution(freq, weight = 1) {
  return Math.log1p(Math.max(0, Number(freq) || 0)) * (Number(weight) || 1);
}

function evidenceLevel({ evidenceCount = 0, score = 0, dominance = 0 } = {}) {
  if (evidenceCount < 1 || score <= 0) return 'insufficient';
  if (evidenceCount >= 5 && score >= 20 && dominance >= 0.35) return 'strong';
  if (evidenceCount >= 3 && score >= 10) return 'medium';
  return 'weak';
}

module.exports = { contribution, evidenceLevel };
