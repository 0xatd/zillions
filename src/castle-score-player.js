import { CASTLE_CUES } from './castle-score.js';

const FADE_SECONDS = 2.5;
const STREAM_GAIN = 0.5;
const MAX_DECKS = 3;
const RETRY_SECONDS = 20;
const GRACE_MS = 12000;

function hold(param, now) {
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now);
  else {
    const level = param.value;
    param.cancelScheduledValues(now);
    param.setValueAtTime(level, now);
  }
}

// Long stereo cues stream through the existing Web Audio mix. Keep only the
// active, fading, and waiting media elements. The browser caches the Ogg bytes.
export class CastleScorePlayer {
  constructor(ctx, destination, onActive, createMedia = () => new Audio()) {
    this.ctx = ctx;
    this.createMedia = createMedia;
    this.onActive = onActive;
    this.output = ctx.createGain();
    this.output.connect(destination);
    this.decks = new Map();
    this.positions = new Map();
    this.retryAt = new Map();
    this.active = null;
    this.request = null;
    this.wanted = null;
  }

  setCue(id) {
    this.wanted = Object.hasOwn(CASTLE_CUES, id) ? id : null;
    if (this.request && this.request.id !== this.wanted) this.cancelRequest();
    if (!this.wanted) {
      this.retireActive();
      return;
    }
    if (this.active?.id === this.wanted || this.request || this.ctx.state !== 'running') return;
    if (this.ctx.currentTime < (this.retryAt.get(id) ?? -Infinity)) return;
    const deck = this.getDeck(id);
    if (!deck) return;

    const request = { id, deck, timeout: null };
    this.request = request;
    request.timeout = setTimeout(() => this.fail(request), GRACE_MS);
    Promise.resolve().then(() => {
      if (this.request === request) return deck.media.play();
    }).then(() => this.finish(request), () => this.fail(request));
  }

  getDeck(id) {
    if (this.decks.has(id)) {
      const deck = this.decks.get(id);
      this.decks.delete(id);
      this.decks.set(id, deck);
      return deck;
    }
    if (this.decks.size === MAX_DECKS) {
      const candidates = [...this.decks.values()].filter(deck => deck !== this.active && deck !== this.request?.deck);
      const evict = candidates.find(deck => !deck.timer) ?? candidates[0];
      if (evict) this.removeDeck(evict);
      else return null;
    }

    let media;
    try {
      media = this.createMedia();
      media.preload = 'none';
      media.loop = true;
      media.src = new URL(`../assets/audio/castle-score/${id}.ogg`, import.meta.url).href;
      const source = this.ctx.createMediaElementSource(media);
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      source.connect(gain).connect(this.output);
      const deck = { id, media, source, gain, timer: null };
      media.addEventListener('loadedmetadata', () => {
        const position = this.positions.get(id) ?? 0;
        if (media.duration > 0 && position > 0) media.currentTime = position % media.duration;
      }, { once: true });
      media.addEventListener('error', () => {
        if (this.request?.deck === deck) this.fail(this.request);
        else if (this.active === deck) {
          this.retryAt.set(id, this.ctx.currentTime + RETRY_SECONDS);
          this.active = null;
          this.removeDeck(deck);
          this.onActive(false);
        }
      });
      this.decks.set(id, deck);
      return deck;
    } catch {
      media?.removeAttribute('src');
      this.retryAt.set(id, this.ctx.currentTime + RETRY_SECONDS);
      return null;
    }
  }

  finish(request) {
    if (this.request !== request) return;
    clearTimeout(request.timeout);
    this.request = null;
    const deck = request.deck;
    if (this.active) this.fadeOut(this.active);
    clearTimeout(deck.timer);
    deck.timer = null;
    this.active = deck;
    const now = this.ctx.currentTime;
    hold(deck.gain.gain, now);
    deck.gain.gain.linearRampToValueAtTime(STREAM_GAIN, now + FADE_SECONDS);
    this.retryAt.delete(request.id);
    this.onActive(true);
  }

  cancelRequest() {
    // Keep a fading-out deck untouched so a canceled reversal cannot cut it off.
    const { deck, timeout } = this.request;
    clearTimeout(timeout);
    this.request = null;
    if (!deck.timer) deck.media.pause();
  }

  fail(request) {
    if (this.request !== request) return;
    this.cancelRequest();
    this.retryAt.set(request.id, this.ctx.currentTime + RETRY_SECONDS);
    this.removeDeck(request.deck);
    this.retireActive();
  }

  fadeOut(deck) {
    clearTimeout(deck.timer);
    const now = this.ctx.currentTime;
    hold(deck.gain.gain, now);
    deck.gain.gain.linearRampToValueAtTime(0, now + FADE_SECONDS);
    deck.timer = setTimeout(() => {
      deck.timer = null;
      if (this.active !== deck && this.request?.deck !== deck) deck.media.pause();
    }, (FADE_SECONDS + 0.1) * 1000);
  }

  retireActive() {
    if (!this.active) return;
    this.fadeOut(this.active);
    this.active = null;
    this.onActive(false);
  }

  removeDeck(deck) {
    clearTimeout(deck.timer);
    deck.timer = null;
    this.positions.set(deck.id, deck.media.currentTime);
    this.decks.delete(deck.id);
    deck.media.pause();
    deck.media.removeAttribute('src');
    deck.media.load();
    deck.source.disconnect();
    deck.gain.disconnect();
  }

  duck(now) {
    hold(this.output.gain, now);
    this.output.gain.linearRampToValueAtTime(0.34, now + 0.05);
    this.output.gain.setValueAtTime(0.34, now + 1.25);
    this.output.gain.linearRampToValueAtTime(1, now + 2);
  }

  dispose() {
    if (this.request) this.cancelRequest();
    const wasActive = !!this.active;
    this.active = null;
    this.wanted = null;
    for (const deck of this.decks.values()) this.removeDeck(deck);
    this.positions.clear();
    this.retryAt.clear();
    this.output.disconnect();
    if (wasActive) this.onActive(false);
  }
}
