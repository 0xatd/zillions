import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GRAPHICS_PRESETS,
  coalesceGpuStrings,
  frameStats,
  gpuStringIsMasked,
  nextQualityChoice,
  normalizeQualityChoice,
  gpuProbeReady,
  probeGraphicsTier,
  qualityStatusLabel,
  resolveGraphics,
  stepDownTier,
} from '../src/graphics-quality.js';

test('quality choices normalize and cycle without inventing a tier', () => {
  assert.equal(normalizeQualityChoice('medium'), 'medium');
  assert.equal(normalizeQualityChoice('ultra'), null);
  assert.equal(nextQualityChoice('low'), 'medium');
  assert.equal(nextQualityChoice('auto'), 'low');
  assert.equal(nextQualityChoice('nope'), 'low');
});

test('GPU probe sends software renderers to low and discrete GPUs to high', () => {
  assert.equal(probeGraphicsTier({ renderer: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))' }), 'low');
  assert.equal(probeGraphicsTier({ renderer: 'llvmpipe (LLVM 15)', vendor: 'Mesa' }), 'low');
  assert.equal(probeGraphicsTier({ renderer: '', vendor: '' }), 'low');
  assert.equal(probeGraphicsTier({
    renderer: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
    vendor: 'Google Inc. (Google)', deviceMemory: 16, hardwareConcurrency: 16,
  }), 'low');
  assert.equal(probeGraphicsTier({
    renderer: 'Intel(R) UHD Graphics 620', vendor: 'Intel', deviceMemory: 8, hardwareConcurrency: 8,
  }), 'medium');
  assert.equal(probeGraphicsTier({
    renderer: 'NVIDIA GeForce RTX 4070', vendor: 'NVIDIA', deviceMemory: 16, hardwareConcurrency: 16,
  }), 'high');
  assert.equal(probeGraphicsTier({
    renderer: 'NVIDIA GeForce GTX 1050', vendor: 'NVIDIA', deviceMemory: 4, hardwareConcurrency: 4,
  }), 'medium');
});

test('a masked GPU name is not treated as software', () => {
  assert.equal(gpuStringIsMasked('Brave', 'Brave'), true);
  assert.equal(gpuStringIsMasked('WebKit WebGL', 'WebKit'), true);
  assert.equal(gpuStringIsMasked('NVIDIA GeForce RTX 4070', 'NVIDIA'), false);
  assert.equal(gpuStringIsMasked('', ''), false);
  assert.equal(probeGraphicsTier({
    renderer: 'Brave', vendor: 'Brave', deviceMemory: 16, hardwareConcurrency: 16,
  }), 'high');
  assert.equal(probeGraphicsTier({
    renderer: 'WebKit WebGL', vendor: 'WebKit', deviceMemory: 16, hardwareConcurrency: 8,
  }), 'high');
  assert.equal(probeGraphicsTier({
    renderer: 'WebKit WebGL', vendor: 'WebKit', deviceMemory: 8, hardwareConcurrency: 4,
  }), 'medium');
  assert.equal(probeGraphicsTier({
    renderer: 'Brave', vendor: 'Brave', deviceMemory: 2, hardwareConcurrency: 8,
  }), 'low');
  const hidden = coalesceGpuStrings({
    unmaskedRenderer: '', unmaskedVendor: '', renderer: 'WebKit WebGL', vendor: 'WebKit',
  });
  assert.equal(hidden.masked, true);
  assert.equal(hidden.renderer, 'WebKit WebGL');
  assert.equal(probeGraphicsTier({ ...hidden, deviceMemory: 16, hardwareConcurrency: 12 }), 'high');
  const named = coalesceGpuStrings({
    unmaskedRenderer: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060, OpenGL 4.5)',
    unmaskedVendor: 'Google Inc. (NVIDIA)',
    renderer: 'WebKit WebGL',
    vendor: 'WebKit',
  });
  assert.equal(named.masked, false);
  assert.match(named.renderer, /NVIDIA/);
});

test('settings name the tier that is actually rendering', () => {
  assert.equal(qualityStatusLabel('high', 'high'), 'High (active)');
  assert.equal(qualityStatusLabel('low', 'low'), 'Low (active)');
  assert.equal(qualityStatusLabel('auto', 'low'), 'Auto: Low');
  assert.equal(qualityStatusLabel('auto', 'high'), 'Auto: High');
  assert.equal(qualityStatusLabel('auto', 'auto'), 'Auto');
});

test('an empty probe is not a GPU reading', () => {
  assert.equal(gpuProbeReady(null), false);
  assert.equal(gpuProbeReady({}), false);
  assert.equal(gpuProbeReady({ renderer: '   ' }), false);
  assert.equal(gpuProbeReady({ renderer: 'NVIDIA GeForce RTX 4070' }), true);
});

test('auto resolves from the probe and an explicit choice stays put', () => {
  const auto = resolveGraphics('auto', { renderer: 'SwiftShader' });
  assert.equal(auto.choice, 'auto');
  assert.equal(auto.tier, 'low');
  assert.equal(auto.preset, GRAPHICS_PRESETS.low);
  const high = resolveGraphics('high', { renderer: 'SwiftShader' });
  assert.equal(high.tier, 'high');
  assert.equal(high.preset.shadowMapSize, 2048);
  assert.equal(high.preset.post, 'full');
  assert.equal(high.preset.impostorDistance, 0);
});

test('presets only reduce cost as the tier drops, and high keeps the full look', () => {
  assert.equal(GRAPHICS_PRESETS.low.shadows, false);
  assert.equal(GRAPHICS_PRESETS.low.antialias, false);
  assert.equal(GRAPHICS_PRESETS.low.post, 'off');
  assert.equal(GRAPHICS_PRESETS.low.materials, 'lambert');
  assert.equal(GRAPHICS_PRESETS.low.ao, false);
  assert.equal(GRAPHICS_PRESETS.low.ibl, false);
  assert.equal(GRAPHICS_PRESETS.medium.materials, 'pbr');
  assert.equal(GRAPHICS_PRESETS.medium.post, 'off');
  assert.equal(GRAPHICS_PRESETS.medium.ao, false);
  assert.equal(GRAPHICS_PRESETS.high.materials, 'pbr');
  assert.equal(GRAPHICS_PRESETS.high.ao, true);
  assert.equal(GRAPHICS_PRESETS.high.ibl, true);
  assert.equal(GRAPHICS_PRESETS.high.toneMapping, 'agx');
  assert.equal(GRAPHICS_PRESETS.high.shadowType, 'pcfsoft');
  assert.ok(GRAPHICS_PRESETS.low.particles < GRAPHICS_PRESETS.medium.particles);
  assert.ok(GRAPHICS_PRESETS.medium.particles < GRAPHICS_PRESETS.high.particles);
  assert.ok(GRAPHICS_PRESETS.low.projectiles < GRAPHICS_PRESETS.high.projectiles);
  assert.equal(GRAPHICS_PRESETS.medium.shadowMapSize, 1024);
  assert.equal(GRAPHICS_PRESETS.high.hordeShadows, true);
  assert.equal(GRAPHICS_PRESETS.high.foliageDistance, 0);
  assert.ok(GRAPHICS_PRESETS.low.foliageDistance < GRAPHICS_PRESETS.medium.foliageDistance);
  assert.equal(GRAPHICS_PRESETS.medium.hordeShadows, false);
  assert.equal(GRAPHICS_PRESETS.high.dynamicResolution, false);
  assert.equal(stepDownTier('high'), 'medium');
  assert.equal(stepDownTier('medium'), 'low');
  assert.equal(stepDownTier('low'), 'low');
});

test('1% low FPS is the 99th-percentile frame time', () => {
  const frames = Array.from({ length: 100 }, (_, i) => (i >= 97 ? 50 : 16));
  const stats = frameStats(frames);
  assert.equal(stats.frames, 100);
  assert.ok(Math.abs(stats.low1Fps - 20) < 0.01);
  assert.ok(stats.avgFps > stats.low1Fps);
  assert.deepEqual(frameStats([]), { avgFps: 0, low1Fps: 0, frames: 0 });
});
