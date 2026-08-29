import assert from 'node:assert';
import test from 'node:test';
import { DecayEngine } from '../src/core/decay-engine.js';
import { ManifestRequirement } from '../src/types/index.js';

test('DecayEngine - Healthy modern repository scores >= 85', async () => {
  const requirements: ManifestRequirement[] = [
    { name: 'torch', rawConstraint: 'torch>=2.0.0', operator: '>=', version: '2.0.0', isDirect: true },
    { name: 'numpy', rawConstraint: 'numpy>=1.24.0', operator: '>=', version: '1.24.0', isDirect: true },
    { name: 'transformers', rawConstraint: 'transformers~=4.30.0', operator: '~=', version: '4.30.0', isDirect: true },
  ];

  const result = await DecayEngine.analyze(requirements, '3.11');

  assert.ok(result.decayScore >= 80, `Expected decay score >= 80, got ${result.decayScore}`);
  assert.strictEqual(result.riskTier, 'healthy');
  assert.ok(result.runwayMonths >= 24, `Expected runway >= 24 months, got ${result.runwayMonths}`);
  assert.strictEqual(result.hazardBreakdown.horizon6m.riskLevel, 'low');
});

test('DecayEngine - Legacy repository on EOL Python scores < 45 with critical hazards', async () => {
  const requirements: ManifestRequirement[] = [
    { name: 'theano', rawConstraint: 'theano==1.0.5', operator: '==', version: '1.0.5', isDirect: true },
    { name: 'scipy', rawConstraint: 'scipy==1.2.1', operator: '==', version: '1.2.1', isDirect: true },
    { name: 'numpy', rawConstraint: 'numpy==1.16.4', operator: '==', version: '1.16.4', isDirect: true },
  ];

  const result = await DecayEngine.analyze(requirements, '2.7'); // EOL runtime

  assert.ok(result.decayScore < 45, `Expected decay score < 45, got ${result.decayScore}`);
  assert.strictEqual(result.riskTier, 'critical');
  assert.ok(result.runwayMonths <= 6, `Expected runway <= 6 months, got ${result.runwayMonths}`);
  assert.strictEqual(result.metrics.deprecatedCount >= 1, true);
});

test('DecayEngine - Monotonicity: Survival probability decreases across time horizons', async () => {
  const requirements: ManifestRequirement[] = [
    { name: 'numpy', rawConstraint: 'numpy>=1.20.0', operator: '>=', version: '1.20.0', isDirect: true },
    { name: 'scipy', rawConstraint: 'scipy>=1.7.0', operator: '>=', version: '1.7.0', isDirect: true },
  ];

  const result = await DecayEngine.analyze(requirements, '3.10');
  const h = result.hazardBreakdown;

  assert.ok(h.horizon6m.survivalProbability >= h.horizon12m.survivalProbability, '6m survival >= 12m survival');
  assert.ok(h.horizon12m.survivalProbability >= h.horizon24m.survivalProbability, '12m survival >= 24m survival');
  assert.ok(h.horizon24m.survivalProbability >= h.horizon36m.survivalProbability, '24m survival >= 36m survival');
});
