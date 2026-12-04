import {audio,sharedAudio} from './audio/game-audio.mjs';
import './audio/settings.mjs';
const menu = document.getElementById('title-menu');
const game = document.querySelector('main.shell');
const start = document.getElementById('new-game');
const status = document.getElementById('title-status');
const restartParameter = 'club-restart';
// Keep the HUD image decoded while the title is visible, before hidden CSS needs it.
const tokenArtwork = new Image();
tokenArtwork.src = new URL('../assets/hall/coin-counter.webp', import.meta.url);
tokenArtwork.decode().catch(() => {});
let starting = false;
let runningGame;
async function newGame({restart = false} = {}) {
  if (starting) return;
  starting = true;
  if (restart) audio.beginNewGame();
  audio.unlock();
  start.disabled = true;
  status.textContent = 'Loading, please wait…';
  menu.setAttribute('aria-busy', 'true');
  try {
    // Paint the loading message before preparing the opening scene.
    await new Promise(resolve => requestAnimationFrame(resolve));
    const openingPortraits = ['current-smile', 'current-smile-alt', 'self-assured-smirk', 'self-assured-smirk-facial', 'devious', 'devious-facial', 'insulted', 'insulted-facial'].map(mood => {
      const image = new Image();
      image.src = new URL('../assets/dialogue/elias/' + mood + '.webp', import.meta.url);
      return image.decode().catch(() => {});
    });
    await Promise.all([tokenArtwork.decode().catch(() => {}), ...openingPortraits, audio.prepareOpening()]);
    audio.update({mode: 'gameplay', intervention: 'elias'});
    // Import only after selection: no gameplay or timers run behind the title menu.
    runningGame = await import('./main.mjs');
    // This small compressed file is the immediate successor to the welcome.
    if (!audio.preferences.muted) audio.prepare('dairy_aristocracy').catch(() => {});
    menu.removeAttribute('aria-busy');
    menu.hidden = true;
    game.hidden = false;
    const opening = document.getElementById('conversation');
    if (!opening.hidden) opening.focus({preventScroll:true});
    document.body.classList.remove('at-title');
    if (sharedAudio) parent.postMessage({type:'milk-barons-ready'},location.origin);
  } catch (error) {
    audio.update({mode: 'title', intervention: null});
    menu.removeAttribute('aria-busy');
    starting = false;
    start.disabled = false;
    status.textContent = 'The club could not load. Please try again.';
    console.error(error);
  }
}
// Restart reloads a fresh game document while its same-origin audio owner stays
// alive. This preserves the Restart gesture's audio permission on mobile.
let restartFrame;
function showRestartLoading() {
  document.body.classList.add('restart-host');
  let loading = document.getElementById('restart-loading');
  if (!loading) {
    loading = document.createElement('div'); loading.id = 'restart-loading';
    loading.setAttribute('role','status'); loading.textContent = 'Loading, please wait…';
    document.body.append(loading);
  }
  loading.hidden = false;
  if (restartFrame) restartFrame.style.visibility = 'hidden';
}
window.addEventListener('message',event=>{
  if (event.origin!==location.origin || event.source!==restartFrame?.contentWindow) return;
  if (event.data?.type==='milk-barons-loading') showRestartLoading();
  if (event.data?.type==='milk-barons-ready') {
    document.getElementById('restart-loading').hidden = true;
    restartFrame.style.visibility = 'visible';
    restartFrame.focus();
    restartFrame.contentDocument.getElementById('conversation')?.focus({preventScroll:true});
  }
});
const restartUrl = new URL(location.href); restartUrl.searchParams.set(restartParameter,'1');
start.addEventListener('click',newGame);
document.getElementById('restart-game').addEventListener('click',()=>{
  document.getElementById('restart-game').disabled = true;
  runningGame?.disposeGame();
  audio.beginNewGame(); audio.unlock();
  if (sharedAudio) {
    parent.postMessage({type:'milk-barons-loading'},location.origin);
    location.replace(restartUrl.href);
    return;
  }
  showRestartLoading();
  restartFrame = document.createElement('iframe');
  restartFrame.id = 'restart-game-frame'; restartFrame.title = "Milk Baron's Games Club";
  restartFrame.allow = 'autoplay'; restartFrame.style.visibility = 'hidden';
  restartFrame.src = restartUrl.href; document.body.append(restartFrame);
});
document.getElementById('return-to-menu').addEventListener('click',()=>{
  const owner = sharedAudio ? window.__milkBaronsAudio.owner : window;
  const url = new URL(owner.location.href); url.searchParams.delete(restartParameter);
  owner.location.replace(url.href);
});
if (new URL(location.href).searchParams.get(restartParameter)==='1') {
  newGame({restart:true});
} else audio.unlock();
