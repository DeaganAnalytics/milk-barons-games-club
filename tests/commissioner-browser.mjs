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
  const result = await browser.evaluate(`(async () => {
    const [{createDialogue}, {createBaron}, {pilloryCommissioner}] = await Promise.all([
      import('./src/dialogue.mjs'), import('./src/baron.mjs'), import('./src/pillory.mjs')
    ]);
    let played = false;
    const actions = [];
    const dialogue = createDialogue(createBaron(), {
      baronStanding: () => ({karma: 6}), hasPlayedMilkBalloon: () => played,
      isCommissionerSplattered: () => true, onAction: action => actions.push(action)
    });
    const buttons = () => [...document.querySelectorAll('#conversation-replies button, #conversation-advance button')];
    const click = label => {
      const button = buttons().find(button => button.textContent.replace(' →', '') === label);
      if (!button) throw Error('Missing button: ' + label + '; got ' + buttons().map(b => b.textContent));
      button.click();
    };
    const line = () => document.getElementById('conversation-line').textContent;
    dialogue.open(pilloryCommissioner);
    for (const label of ['Who are you?', 'What happened?', 'And he put you here?',
      'Are they at least looking after you?', 'What the cow?! Has your family been to see you?',
      "Don't you know anyone who is?", 'How are you holding up?', 'I wish there was something I could do.', 'Continue']) click(label);
    const initialButtons = buttons().map(button => button.textContent);
    const completedActions = [...actions];
    click("I'm going to play the game.");
    const intentResponse = line();
    dialogue.dismiss();
    dialogue.open(pilloryCommissioner);
    const afterIntent = line();
    played = true;
    dialogue.dismiss(); dialogue.open(pilloryCommissioner);
    const betrayal = line();
    dialogue.dismiss(); dialogue.open(pilloryCommissioner);
    const later = line();
    dialogue.dismiss();
    return {initialButtons, completedActions, intentResponse, afterIntent, betrayal, later};
  })()`);
  assert.deepEqual(result.completedActions.filter(Boolean), ['commissionerOpeningKind']);
  assert.ok(!result.initialButtons.includes("What's that on your face?"));
  assert.equal(result.intentResponse, 'No! Please, not you as well!');
  assert.equal(result.afterIntent, "Oh! I'm glad you've come back.");
  assert.equal(result.betrayal, 'You were so kind to me... Why would you do that?');
  assert.equal(result.later, 'I really thought you were different.');
  console.log('Commissioner browser: Pip buttons, B completion, karma dispatch, intent versus play, and one-time betrayal passed.');
} finally { browser.close(); }
