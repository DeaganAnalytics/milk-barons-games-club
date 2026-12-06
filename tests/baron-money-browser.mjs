import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {connectChrome} from '../scripts/chrome-session.mjs';
const browser=await connectChrome(process.env.CHROME_DEBUG_URL);
try {
  await browser.send('Page.enable');
  await browser.send('Page.navigate',{url:process.env.GAME_URL});
  for(let i=0;i<100;i++) {if(await browser.evaluate('Boolean(document.getElementById("conversation-replies"))'))break;await delay(50);}
  const results=await browser.evaluate(`(async()=>{
    const [{createDialogue},{createBaron},{characterAttributes}]=await Promise.all([import('./src/dialogue.mjs'),import('./src/baron.mjs'),import('./src/attributes.mjs')]);
    const results=[];
    const labels=()=>[...document.querySelectorAll('#conversation-replies button')].map(button=>button.textContent);
    for(const eloquence of ['Low','Avg','High'])for(const communist of [false,true])for(const gift of [true,false]) {
      characterAttributes.eloquence=eloquence;
      const baron=createBaron(),actions=[];
      const dialogue=createDialogue(baron,{onAction:action=>actions.push(action)});
      if(communist) {
        dialogue.open({id:'elias',title:'Elias',welcome:true});
        [...document.querySelectorAll('#conversation-replies button')].find(button=>button.textContent==='I refuse to recognise the legitimacy of this bourgeois establishment!').click();
        dialogue.dismiss();
      }
      dialogue.open({id:'baron',title:'Milk Baron'});
      const request=eloquence==='Low'?"Um... you're really rich, aren't you? Could I maybe have some of your money?":eloquence==='Avg'?'Can I have some money?':
        "I'd ask for a few tokens, but I fear such a trivial sum would be beneath your consideration.";
      const oldRandom=Math.random;
      try {
        Math.random=()=>gift?0:.99;
        const button=[...document.querySelectorAll('#conversation-replies button')].find(button=>button.textContent===request);
        if(!button)throw Error('Missing '+request);
        button.click();
      }finally {Math.random=oldRandom;}
      const text=document.getElementById('conversation-line').textContent;
      const pipMood=document.getElementById('conversation-player').dataset.expression;
      let secondText, firstMood;
      if (eloquence==='High'&&!gift) {
        firstMood=document.getElementById('conversation-npc').dataset.expression;
        if (!document.getElementById('conversation-close').hidden) throw Error('High failure must show both lines');
        document.querySelector('#conversation-advance button').click();
        secondText=document.getElementById('conversation-line').textContent;
      }
      document.getElementById('conversation-close').click();
      dialogue.open({id:'baron',title:'Milk Baron'});
      results.push({eloquence,communist,gift,text,pipMood,secondText,firstMood,actions:[...actions],requestReturns:labels().includes(request)});
      dialogue.dismiss();
    }
    characterAttributes.eloquence='Avg';
    return results;
  })()`);
  for(const r of results) {
    assert.equal(r.requestReturns,false);
    assert.equal(r.actions.filter(action=>action=== (r.gift?'baronMoneyGift':'baronMoneyPenalty')).length,1);
    assert.equal(r.pipMood.split(':')[0],r.eloquence==='Low'?'worried':r.eloquence==='High'?'happy':'attentive');
    if (r.eloquence==='High'&&!r.gift) {
      assert.equal(r.text,'Quite right, my boy! Such trivial sums are beneath my consideration.');
      assert.equal(r.firstMood,'laughing');
      assert.equal(r.secondText,'ELIAS! FINE HIM ₥25!');
      continue;
    }
    assert.equal(r.text,r.gift?'Of course, my boy! What is money to a man of my extraordinary wealth?!':`I SMELL A ${r.communist?'CURDIST':'COMMUNIST'}! Perhaps a small financial penalty will teach you the virtues of capitalism!`);
  }
  console.log('Baron money browser: all Eloquence/Curdist wording variants, gift/fine actions, Pip portraits and one-time request passed.');
}finally{browser.close();}
