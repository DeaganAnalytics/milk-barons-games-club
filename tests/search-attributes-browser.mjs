import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {connectChrome} from '../scripts/chrome-session.mjs';
const browser = await connectChrome(process.env.CHROME_DEBUG_URL);
try {
  await browser.send('Page.enable');
  await browser.send('Page.navigate', {url: process.env.GAME_URL});
  for (let i = 0; i < 100; i++) {
    if (await browser.evaluate('Boolean(document.getElementById("conversation-replies"))')) break;
    await delay(50);
  }
  const results = await browser.evaluate(`(async () => {
    const [{createDialogue}, {characterAttributes}, {HALL_ARTWORKS}, {mainEntrance}] = await Promise.all([
      import('./src/dialogue.mjs'), import('./src/attributes.mjs'), import('./src/hall-artwork.mjs'), import('./src/main-entrance.mjs')
    ]);
    characterAttributes.might = 'High';
    const results = [];
    for (const target of [
      {id:'pot-plant', plantId:'test', title:'Pot Plant'},
      ...['banner','tapestry'].map(kind=>({...HALL_ARTWORKS.find(item=>item.kind===kind)})), {...mainEntrance}
    ]) {
      const actions = [];
      const oldRandom = Math.random;
      let dialogue;
      try {
        Math.random = () => .95;
        dialogue = createDialogue(undefined, {onAction:(action, actor)=>actions.push({action, result:actor.plantResult ?? actor.artworkResult ?? actor.entranceResult})});
      } finally { Math.random = oldRandom; }
      dialogue.open(target);
      document.querySelector('#conversation-replies button').click();
      results.push({text:document.getElementById('conversation-line').textContent,
        buttons:[...document.querySelectorAll('#conversation-replies button')].map(button=>button.textContent),
        mood:document.getElementById('conversation-player').dataset.expression, actions});
      dialogue.dismiss();
    }
    characterAttributes.might = 'Avg';
    return results;
  })()`);
  const expected = [
    ["A thorn presses against your finger but fails to break the skin.", "Is that the best you've got?", 'happy'],
    ['A golden mounting pin grazes your finger without injuring you.', 'Even the drawing pins are made of gold.', 'thinking'],
    ['Your hand brushes against a concealed mounting hook but remains unscathed.', "I hope I haven't damaged the hook.", 'thinking'],
    ['You catch your finger in the door handle but escape uninjured.', 'Stupid door.', 'exasperated']
  ];
  results.forEach((result,index) => {
    assert.equal(result.text, expected[index][0]);
    assert.deepEqual(result.buttons, [expected[index][1]]);
    assert.equal(result.mood.split(':')[0], expected[index][2]);
    assert.equal(result.actions.length, 1);
    assert.deepEqual(result.actions[0].result, {coins:0, hearts:0});
    assert.doesNotMatch(result.text, /Health:/);
  });
  console.log('All four High Might search outcomes render exact narration, Pip response and portrait with zero damage and no health notification.');
} finally { browser.close(); }
