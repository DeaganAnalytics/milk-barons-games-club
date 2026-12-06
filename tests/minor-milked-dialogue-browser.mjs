import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {connectChrome} from '../scripts/chrome-session.mjs';
const browser=await connectChrome(process.env.CHROME_DEBUG_URL);
try {
  await browser.send('Page.enable');await browser.send('Page.navigate',{url:process.env.GAME_URL});
  for(let i=0;i<100;i++){if(await browser.evaluate('Boolean(document.getElementById("conversation-replies"))'))break;await delay(50);}
  const results=await browser.evaluate(`(async()=>{
    const [{createDialogue},{characterAttributes}]=await Promise.all([import('./src/dialogue.mjs'),import('./src/attributes.mjs')]);
    const before={...characterAttributes},results=[];
    const buttons=()=>[...document.querySelectorAll('#conversation-replies button,#conversation-advance button')];
    const labels=()=>buttons().map(button=>button.textContent.replace(' →',''));
    const click=label=>{const button=buttons().find(button=>button.textContent.replace(' →','')===label);if(!button)throw Error('Missing '+label+' in '+labels());button.click();};
    for(const level of ['Low','Avg','High']) {
      Object.assign(characterAttributes,{intelligence:level,keenSenses:level,lactoseTolerance:level,eloquence:level});
      const actions=[],dialogue=createDialogue(undefined,{onAction:action=>actions.push(action)});
      dialogue.open({id:'pipe',title:'Pipe'});const pipe=labels();dialogue.dismiss();
      dialogue.open({id:'dj',title:'DJ Dairy'});click('You must get lots of girls.');click('Continue');click('Any tips for me?');
      const djOption=labels().includes("I'm lactose intolerant.");let djMood;
      if(djOption){click("I'm lactose intolerant.");djMood=document.getElementById('conversation-npc').dataset.expression;click('Oh. Good point.');}
      dialogue.dismiss();
      const attendant={id:'pillory-attendant',title:'Attendant'};
      dialogue.open(attendant);dialogue.dismiss();dialogue.open(attendant);
      const label=level==='Low'?'I would like to throw... milk... at... um...':level==='High'?'Before I join your little show, how much milk must I forego?':'Can I play?';
      const retainsOriginal=labels().includes('Can I play?');click(label);
      const attendantMood=document.getElementById('conversation-npc').dataset.expression;
      click('Do I have to pay?');click('Are there any rules?');click("Alright, let's play.");
      document.getElementById('conversation-close').click();dialogue.dismiss();
      results.push({level,pipe,djOption,djMood,retainsOriginal,attendantMood,actions:actions.filter(Boolean)});
    }
    Object.assign(characterAttributes,before);return results;
  })()`);
  for(const r of results) {
    assert.equal(r.pipe.includes('Ohhh... I thought that was the name of the bar.'),r.level==='Low');
    assert.equal(r.pipe.includes("Sorry! I didn't notice the sign."),r.level!=='High');
    assert.equal(r.djOption,r.level==='Low');if(r.djOption)assert.equal(r.djMood,'smirk');
    assert.equal(r.retainsOriginal,true);assert.equal(r.attendantMood,r.level==='Low'?'self-assured':'exuberant');
    assert.deepEqual(r.actions,['startMilkBalloon']);
  }
  console.log('Minor MILKED browser: Pipe gating, DJ selectable follow-up and menu return, attendant portraits and unchanged single game-start action passed.');
} finally {browser.close();}
