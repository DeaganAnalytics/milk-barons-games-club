import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {connectChrome} from '../scripts/chrome-session.mjs';
const browser=await connectChrome(process.env.CHROME_DEBUG_URL);
try {
  await browser.send('Page.enable');await browser.send('Page.navigate',{url:process.env.GAME_URL});
  for(let i=0;i<100;i++){if(await browser.evaluate('Boolean(document.getElementById("conversation-replies"))'))break;await delay(50);}
  const results=await browser.evaluate(`(async()=>{
    const [{createDialogue},{characterAttributes},{poolClothing}]=await Promise.all([import('./src/dialogue.mjs'),import('./src/attributes.mjs'),import('./src/milk-pool.mjs')]);
    const results=[];
    for(const keenSenses of ['Low','Avg','High'])for(const intelligence of ['Low','Avg','High']) {
      Object.assign(characterAttributes,{keenSenses,intelligence});const actions=[];
      const dialogue=createDialogue(undefined,{onAction:action=>actions.push(action)});dialogue.open(poolClothing);
      const buttons=[...document.querySelectorAll('#conversation-replies button')];
      const result={keenSenses,intelligence,buttons:buttons.map(b=>b.textContent),text:document.getElementById('conversation-line').textContent,thought:document.querySelector('#conversation-line em')?.textContent,mood:document.getElementById('conversation-player').dataset.expression,closeHidden:document.getElementById('conversation-close').hidden};
      buttons.at(-1).click();
      if(keenSenses==='Low'&&intelligence==='Low') {
        result.after=[...document.querySelectorAll('#conversation-replies button')].map(b=>b.textContent);
        document.querySelector('#conversation-replies button').click();
      }
      result.closed=!dialogue.isOpen();result.actions=actions;results.push(result);
    }
    Object.assign(characterAttributes,{keenSenses:'Avg',intelligence:'Avg'});return results;
  })()`);
  for(const r of results) {
    assert.equal((r.after??r.buttons).at(-1),'Leave the clothing alone.');
    assert.equal(r.closed,true);assert.equal(r.actions.filter(Boolean).length,0);
    if(r.keenSenses==='Low'&&r.intelligence==='Low') {
      assert.deepEqual(r.buttons,['I wonder how they got there.']);
      assert.deepEqual(r.after,['Leave the clothing alone.']);
      assert.equal(r.thought,undefined);
      assert.ok(r.text.startsWith('There is a pile of clothes by the pool.'));
      assert.equal(r.mood.split(':')[0],'thinking');assert.equal(r.closeHidden,true);
    }else {
      assert.equal(r.text,'The swimmers left their clothes by the pool.');
      assert.deepEqual(r.buttons,["Steal women's clothing.","Steal man's clothing.",'Steal all clothing.','Leave the clothing alone.']);
    }
  }
  console.log('Pool clothing browser: all nine attribute combinations, Low/Low selectable line before exit, thinking portrait and no action on leaving passed.');
}finally{browser.close();}
