import { PLOT_KINDS } from './config.js';

export function plotPresentationRole(kind) {
  if (kind === 'motor_pool') return 'armor';
  if (kind === 'airfield') return 'air';
  if (PLOT_KINDS[kind]?.unit) return 'army';
  if (['house', 'farm', 'mill', 'mine'].includes(kind)) return 'economy';
  if (['workshop', 'hero_forge'].includes(kind)) return 'support';
  return 'defense';
}

const ROLE_GLYPHS = {
  armor: 'armor',
  air: 'flight',
  army: 'weapon',
  economy: 'develop',
  support: 'bolt',
  defense: 'fortify',
};

export function plotGlyph(kind) {
  return ROLE_GLYPHS[plotPresentationRole(kind)];
}
