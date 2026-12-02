import test from 'node:test';
import assert from 'node:assert/strict';
import { hasAuthoredApproachArt } from '../src/castle-approach-art.js';

test('only the active site variant replaces inherited plaza paving', () => {
  const sites = [
    ['played-SW', 'pearlBell'],
    ['P07', 'emberVault'],
    ['P14', 'siphonCrown'],
    ['P17', 'mourningLoom'],
    ['P19', 'lanternWhale'],
    ['P25', 'blueLung'],
    ['played-south-central', 'wickOak'],
    ['defended-river-fortress', 'heronFerry'],
    ['defended-east-shelf', 'prismShelf'],
  ];
  for (const [site, variant] of sites) {
    assert.equal(hasAuthoredApproachArt({ [variant]: true }, site), true, site);
    assert.equal(hasAuthoredApproachArt({ [variant]: false }, site), false, site);
    assert.equal(hasAuthoredApproachArt({}, site), false, site);
    assert.equal(hasAuthoredApproachArt({ [variant]: true }, 'P01'), false, site);
  }
});
