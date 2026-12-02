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

export function constructionTimeLeft(work, rate = 1) {
  const seconds = work.left / rate;
  return seconds < 1 ? '<1s' : `${Math.ceil(seconds)}s`;
}

export function constructionPercent(work) {
  return Math.max(0, Math.min(99, Math.round((1 - work.left / Math.max(0.001, work.time)) * 100)));
}
