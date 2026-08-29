import assert from 'node:assert';
import test from 'node:test';
import { ManifestParser } from '../src/core/manifest-parser.js';

test('ManifestParser - Parses standard requirements.txt with various operators and comments', () => {
  const content = `
# Core PyTorch dependencies
torch>=2.0.0 # main runtime
torchvision~=0.15.0
numpy==1.24.3; python_version >= '3.8'
scipy
--extra-index-url https://download.pytorch.org/whl/cu118
pillow<=10.0.0
`;

  const reqs = ManifestParser.parse(content, 'requirements.txt');

  assert.strictEqual(reqs.length, 5);

  const torch = reqs.find(r => r.name === 'torch');
  assert.ok(torch);
  assert.strictEqual(torch.operator, '>=');
  assert.strictEqual(torch.version, '2.0.0');

  const numpy = reqs.find(r => r.name === 'numpy');
  assert.ok(numpy);
  assert.strictEqual(numpy.operator, '==');
  assert.strictEqual(numpy.version, '1.24.3');
  assert.strictEqual(numpy.environmentMarker, "python_version >= '3.8'");

  const scipy = reqs.find(r => r.name === 'scipy');
  assert.ok(scipy);
  assert.strictEqual(scipy.operator, 'unpinned');
});

test('ManifestParser - Parses pyproject.toml PEP 621 dependencies section', () => {
  const content = `
[project]
name = "my-ml-model"
version = "0.1.0"
dependencies = [
    "torch>=2.0.0",
    "transformers~=4.30.0",
    "scikit-learn==1.3.0"
]
`;

  const reqs = ManifestParser.parse(content, 'pyproject.toml');

  assert.strictEqual(reqs.length, 3);
  assert.strictEqual(reqs[0].name, 'torch');
  assert.strictEqual(reqs[1].name, 'transformers');
  assert.strictEqual(reqs[2].name, 'scikit-learn');
});
