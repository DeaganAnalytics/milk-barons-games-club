import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {connectChrome} from '../scripts/chrome-session.mjs';
const browser=await connectChrome(process.env.CHROME_DEBUG_URL);
try {
  await browser.send('Page.enable');await browser.send('Page.navigate',{url:process.env.GAME_URL});
  for(let i=0;i<100;i++){if(await browser.evaluate('Boolean(document.getElementById("conversation-replies"))'))break;await delay(50);}
  const results=await browser.evaluate(`(async()=>{
    const [{createDialogue},{createBaron},{characterAttributes},{lifeguard}]=await Promise.all([import('./src/dialogue.mjs'),import('./src/baron.mjs'),import('./src/attributes.mjs'),import('./src/milk-pool.mjs')]);
    const results=[];
    for(const [eloquence,intelligence] of [['Low','High'],['Avg','High'],['High','Avg'],['High','High']])for(const gift of [true,false]) {
      Object.assign(characterAttributes,{eloquence,intelligence});
      const actions=[],dialogue=createDialogue(createBaron(),{onAction:action=>actions.push(action)});
      const buttons=()=>[...document.querySelectorAll('#conversation-replies button')];
      dialogue.open(lifeguard);
      const request=eloquence==='Low'?'Um... have you got any spare tokens?':eloquence==='High'?'Could I trouble you for a few tokens?':'Can I have some money?';
      const button=buttons().find(button=>button.textContent===request);if(!button)throw Error('Missing '+request);button.click();
      const oldRandom=Math.random;const beats=[];
      try {
        Math.random=()=>gift?0:.99;
        for(let i=0;i<6;i++) {
          const text=document.getElementById('conversation-line').textContent;
          if(/^(Heh|Do I look|So you're desperate|Here!|On second thoughts)/.test(text)) break;
          beats.push(text);buttons()[0].click();
        }
      } finally {Math.random=oldRandom;}
      const outcome=document.getElementById('conversation-line').textContent;
      const mood=document.getElementById('conversation-npc').dataset.expression;
      if(outcome.startsWith("So you're desperate")) buttons()[0].click();
      document.getElementById('conversation-close').click();dialogue.open(lifeguard);
      results.push({eloquence,intelligence,gift,beats,outcome,mood,actions:[...actions],returns:buttons().some(button=>button.textContent===request)});
      dialogue.dismiss();
    }
    Object.assign(characterAttributes,{eloquence:'Avg',intelligence:'Avg'});
    return results;
  })()`);
  for(const r of results) {
    assert.equal(r.returns,false);
    const combined=r.eloquence==='High'&&r.intelligence==='High';
    if(combined) {
      assert.deepEqual(r.beats,['What? Why?','How would I know? Why are you asking me?',"DON'T YOU MILKIN DARE!"]);
      assert.equal(r.mood,r.gift?'sheepish':'deadpan');
      assert.ok(!r.actions.includes('lifeguardMoneyPenalty'));
    }
    const expected=r.gift?'lifeguardMoneyGift':combined?undefined:'lifeguardMoneyPenalty';
    assert.equal(r.actions.filter(action=>action===expected).length,expected?1:0);
  }
  console.log('Lifeguard money browser: all attribute variants, combined sequence and portraits, existing coin actions and shared one-time restriction passed.');
} finally {browser.close();}
