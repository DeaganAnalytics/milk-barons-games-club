import {ATTRIBUTE_DEFINITIONS, ATTRIBUTE_LEVELS, characterAttributes, createAttributeAllocation} from './attributes.mjs';
import {audio,sharedAudio} from './audio/game-audio.mjs';
import './audio/settings.mjs';
const menu = document.getElementById('title-menu');
const game = document.querySelector('main.shell');
const start = document.getElementById('new-game');
const status = document.getElementById('title-status');
const restartParameter = 'club-restart';
const creation = document.getElementById('character-creation');
const confirm = document.getElementById('confirm-attributes');
const creationStatus = document.getElementById('attribute-status');
let initialAttributes;
try { initialAttributes = JSON.parse(new URL(location.href).searchParams.get('club-attributes')); } catch {}
const allocation = createAttributeAllocation(initialAttributes ?? characterAttributes);
const rows = ATTRIBUTE_DEFINITIONS.map(([id, name, description]) => {
  const row = document.createElement('div'); row.className = 'attribute-row';
  const details = document.createElement('div'); details.className = 'attribute-details';
  const heading = document.createElement('h3'); heading.textContent = name;
  const text = document.createElement('p'); text.textContent = description;
  details.append(heading, text);
  const controls = document.createElement('div'); controls.className = 'attribute-controls';
  const minus = document.createElement('button'); minus.type = 'button'; minus.textContent = '−'; minus.setAttribute('aria-label', 'Lower ' + name);
  const value = document.createElement('output'); value.setAttribute('aria-label', name); value.id = 'attribute-' + id;
  const plus = document.createElement('button'); plus.type = 'button'; plus.textContent = '+'; plus.setAttribute('aria-label', 'Raise ' + name);
  for (const [button, delta] of [[minus, -1], [plus, 1]]) button.addEventListener('click', () => { allocation.adjust(id, delta); renderAttributes(); });
  controls.append(minus, value, plus); row.append(details, controls);
  document.getElementById('attribute-list').append(row);
  return {id, minus, value, plus};
});
function renderAttributes() {
  const values = allocation.values;
  document.getElementById('attribute-points').textContent = allocation.remaining;
  for (const {id, minus, value, plus} of rows) {
    value.textContent = values[id];
    value.dataset.level = values[id].toLowerCase();
    minus.disabled = values[id] === ATTRIBUTE_LEVELS[0];
    plus.disabled = values[id] === ATTRIBUTE_LEVELS[2] || allocation.remaining === 0;
  }
}
function showAttributes() {
  audio.unlock();
  menu.hidden = true; creation.hidden = false; game.hidden = true;
  renderAttributes();
  if (sharedAudio) parent.postMessage({type:'milk-barons-ready'}, location.origin);
}
document.getElementById('randomize-attributes').addEventListener('click', () => { allocation.randomize(); renderAttributes(); });
document.getElementById('reset-attributes').addEventListener('click', () => { allocation.reset(); renderAttributes(); });
confirm.addEventListener('click', () => { allocation.confirm(); newGame(); });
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
  confirm.disabled = true;
  creation.querySelectorAll('button').forEach(button => { button.disabled = true; });
  creationStatus.textContent = 'Loading, please wait…';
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
    creation.hidden = true;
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
    confirm.disabled = false;
    document.getElementById('reset-attributes').disabled = false;
    document.getElementById('randomize-attributes').disabled = false;
    renderAttributes();
    creationStatus.textContent = 'The club could not load. Please try again.';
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
start.addEventListener('click',showAttributes);
function restartGame(respec = false) {
  const restartUrl = new URL(location.href);
  restartUrl.searchParams.set(restartParameter,'1');
  restartUrl.searchParams.set('club-attributes', JSON.stringify(characterAttributes));
  if (respec) restartUrl.searchParams.set('club-respec','1');
  else restartUrl.searchParams.delete('club-respec');
  document.getElementById('restart-game').disabled = true;
  document.getElementById('respec-character').disabled = true;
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
}
document.getElementById('restart-game').addEventListener('click', () => restartGame());
document.getElementById('respec-character').addEventListener('click', () => restartGame(true));
document.getElementById('return-to-menu').addEventListener('click',()=>{
  const owner = sharedAudio ? window.__milkBaronsAudio.owner : window;
  const url = new URL(owner.location.href); url.searchParams.delete(restartParameter);
  url.searchParams.delete('club-attributes'); url.searchParams.delete('club-respec');
  owner.location.replace(url.href);
});
if (new URL(location.href).searchParams.get(restartParameter)==='1') {
  allocation.confirm();
  if (new URL(location.href).searchParams.get('club-respec') === '1') showAttributes();
  else newGame({restart:true});
} else audio.unlock();
