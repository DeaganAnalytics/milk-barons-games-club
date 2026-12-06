import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {connectChrome} from '../scripts/chrome-session.mjs';
const browser = await connectChrome(process.env.CHROME_DEBUG_URL);
try {
  await browser.send('Page.enable');
  await browser.send('Page.navigate', {url: process.env.GAME_URL});
  for (let i=0;i<100;i++) {
    if (await browser.evaluate('Boolean(document.getElementById("conversation-replies"))')) break;
    await delay(50);
  }
  const result = await browser.evaluate(`(async () => {
    const [{createDialogue},{characterAttributes},{professor},{createBaron}] = await Promise.all([
      import('./src/dialogue.mjs'),import('./src/attributes.mjs'),import('./src/professor.mjs'),import('./src/baron.mjs')
    ]);
    characterAttributes.lactoseTolerance='Low';
    const actions=[];
    const dialogue=createDialogue(createBaron(), {onAction:action=>actions.push(action)});
    const buttons=()=>[...document.querySelectorAll('#conversation-replies button,#conversation-advance button')];
    const click=label=>{
      const button=buttons().find(button=>button.textContent.replace(' →','')===label);
      if (!button) throw Error('Missing '+label+' in '+buttons().map(button=>button.textContent));
      button.click();
    };
    dialogue.open({...professor}); dialogue.dismiss(); dialogue.open({...professor});
    click('What are you doing here?'); click('From a fountain?');
    click("I don't. I'm lactose intolerant.");
    const response={text:document.getElementById('conversation-line').textContent,mood:document.getElementById('conversation-npc').dataset.expression};
    click("I wasn't aware poverty was a symptom.");
    const followups=buttons().map(button=>button.textContent);
    dialogue.dismiss(); dialogue.open({...professor});
    const consumed=!buttons().some(button=>button.textContent==='What are you doing here?');
    dialogue.dismiss(); dialogue.open({...createBaron(),id:'baron'});
    click('Do you have any milk suitable for the lactose intolerant?'); click('Continue');
    const elias={name:document.getElementById('conversation-speaker').textContent,mood:document.getElementById('conversation-npc').dataset.expression};
    click('Continue');
    const baronMood=document.getElementById('conversation-npc').dataset.expression;
    click('Continue');
    const baronConsumed=!buttons().some(button=>button.textContent==='Do you have any milk suitable for the lactose intolerant?');
    dialogue.dismiss();characterAttributes.lactoseTolerance='Avg';
    return {response,followups,consumed,elias,baronMood,baronConsumed,actions};
  })()`);
  assert.equal(result.response.mood,'condescending');
  assert.ok(result.response.text.includes('nutritional disadvantage'));
  assert.ok(result.followups.includes('Is the fountain hygienic?'));
  assert.equal(result.consumed,true);
  assert.equal(result.elias.mood,'thinking');
  assert.equal(result.baronMood,'pleased');
  assert.equal(result.baronConsumed,true);
  assert.deepEqual(result.actions.filter(Boolean),[]);
  console.log('Lactose dialogue browser: selectable Professor replies, preserved follow-ups, visiting Elias portraits and one-time Baron menu return passed.');
} finally {browser.close();}
