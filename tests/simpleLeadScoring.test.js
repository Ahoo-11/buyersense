// Simple sanity tests for the lead scoring engine
// Focused quick validation to ensure core scoring path works as expected
const LeadScoringEngine = require('../server/services/leadScoring');

describe('Simple Lead Scoring sanity', () => {
  test('enterprise size should yield top score (1.0)', () => {
    const engine = new LeadScoringEngine();
    expect(engine.scoreCompanySize('enterprise')).toBe(1.0);
  });

  test('unknown size should default to 0.5', () => {
    const engine = new LeadScoringEngine();
    expect(engine.scoreCompanySize('unknown')).toBe(0.5);
  });
});
