import {audio} from './audio/game-audio.mjs';
import './audio/settings.mjs';
const menu = document.getElementById('title-menu');
const game = document.querySelector('main.shell');
const start = document.getElementById('new-game');
const status = document.getElementById('title-status');
const restartKey = 'milk-barons-restart:' + location.pathname;
// Keep the HUD image decoded while the title is visible, before hidden CSS needs it.
const tokenArtwork = new Image();
tokenArtwork.src = new URL('../assets/hall/coin-counter.webp', import.meta.url);
tokenArtwork.decode().catch(() => {});
let starting = false;
async function newGame() {
  if (starting) return;
  starting = true;
  audio.update({mode: 'gameplay', intervention: 'elias'});
  audio.unlock();
  start.disabled = true;
  status.textContent = 'Opening the club…';
  try {
    // Import only after selection: no gameplay or timers run behind the title menu.
    await import('./main.mjs');
    audio.preload('dairy_aristocracy');
    menu.hidden = true;
    game.hidden = false;
    document.body.classList.remove('at-title');
  } catch (error) {
    audio.update({mode: 'title', intervention: null});
    starting = false;
    start.disabled = false;
    status.textContent = 'The club could not load. Please try again.';
    console.error(error);
  }
}
// Try immediately where autoplay is allowed; the shared gesture listeners retry
// on any tap/key elsewhere on the title, without requiring Music Settings.
audio.unlock();
start.addEventListener('click', newGame);
document.getElementById('restart-game').addEventListener('click', () => {
  sessionStorage.setItem(restartKey, 'true');
  location.reload();
});
document.getElementById('return-to-menu').addEventListener('click', () => {
  sessionStorage.removeItem(restartKey);
  location.reload();
});
if (sessionStorage.getItem(restartKey) === 'true') {
  sessionStorage.removeItem(restartKey);
  newGame();
}
