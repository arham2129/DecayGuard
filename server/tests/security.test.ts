import assert from 'node:assert';
import test from 'node:test';
import { SecurityGuard } from '../src/core/security.js';

test('SecurityGuard - Validates authentic GitHub URLs', () => {
  const res1 = SecurityGuard.validateGitHubUrl('https://github.com/huggingface/transformers');
  assert.strictEqual(res1.isValid, true);
  assert.strictEqual(res1.owner, 'huggingface');
  assert.strictEqual(res1.repo, 'transformers');

  const res2 = SecurityGuard.validateGitHubUrl('https://github.com/pytorch/vision.git');
  assert.strictEqual(res2.isValid, true);
  assert.strictEqual(res2.repo, 'vision');

  const res3 = SecurityGuard.validateGitHubUrl('https://evil-site.com/malware');
  assert.strictEqual(res3.isValid, false);
});

test('SecurityGuard - SSRF: Blocks private, loopback, and metadata network targets', () => {
  assert.strictEqual(SecurityGuard.isSafeOutboundUrl('http://169.254.169.254/latest/meta-data'), false);
  assert.strictEqual(SecurityGuard.isSafeOutboundUrl('http://127.0.0.1:8080/admin'), false);
  assert.strictEqual(SecurityGuard.isSafeOutboundUrl('http://10.0.0.1/secrets'), false);
  assert.strictEqual(SecurityGuard.isSafeOutboundUrl('https://raw.githubusercontent.com/owner/repo/main/requirements.txt'), true);
  assert.strictEqual(SecurityGuard.isSafeOutboundUrl('https://pypi.org/pypi/numpy/json'), true);
});
