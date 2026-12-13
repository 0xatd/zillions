// Short in-engine demonstrations. Keep the player dormant until a
// deliberate click so browsing the roster never downloads a movie.
import { films } from './hero-films.js';

export function bindBattleFilm(hall, suspend) {
  const watch = hall.querySelector('#hall-watch');
  const dialog = document.createElement('dialog');
  dialog.id = 'hall-film';
  dialog.setAttribute('aria-labelledby','film-heading');
  dialog.innerHTML = `<header>
      <h3 id="film-heading"></h3>
      <button id="film-close" type="button" autofocus aria-label="Back to hero">×</button>
    </header>
    <video controls playsinline preload="none" aria-describedby="film-action"></video>
    <p id="film-error" role="status" hidden>This clip couldn’t load. Check your connection and open it again.</p>
    <footer>
      <p id="film-action"></p>
      <button id="film-slow" type="button" aria-pressed="false">Half speed</button>
    </footer>`;
  hall.append(dialog);
  const video = dialog.querySelector('video'), slow = dialog.querySelector('#film-slow');
  const error = dialog.querySelector('#film-error');
  const caption = dialog.querySelector('#film-action');
  let attached = false;
  function reset() {
    if (!attached || dialog.open) return;
    attached = false;
    video.pause();
    video.removeAttribute('src');
    video.load();
    suspend(false);
  }
  function close() {
    if (dialog.open) dialog.close();
    reset();
  }
  function half(enabled) {
    video.playbackRate = enabled ? .5 : 1;
    slow.setAttribute('aria-pressed', String(enabled));
  }
  slow.onclick = () => {
    half(video.playbackRate === 1);
    if (video.ended) video.play().catch(() => {});
  };
  video.onerror = () => {
    if (!attached || !video.error) return;
    video.hidden = slow.hidden = true;
    error.hidden = false;
  };
  dialog.querySelector('#film-close').onclick = close;
  dialog.onclose = reset;
  return {
    select(hero, audible, volume) {
      close();
      const text = films[hero.key];
      watch.hidden = !text || !video.canPlayType('video/mp4');
      watch.onclick = () => {
        if (!text || dialog.open || !hall.open) return;
        suspend(true);
        attached = true;
        const title = hero.name + ' in battle';
        dialog.querySelector('h3').textContent = title;
        video.setAttribute('aria-label', title);
        caption.textContent = text;
        error.hidden = true;
        video.hidden = slow.hidden = false;
        const level = volume();
        video.muted = !audible() || !level;
        try { video.volume = level; } catch { /* Some phones use hardware volume only. */ }
        video.src = 'assets/heroes/field/' + hero.key + '.mp4';
        half(false);
        dialog.showModal();
        // Native controls still work if a browser defers media playback.
        video.play().catch(() => {});
      };
    },
    close,
  };
}
