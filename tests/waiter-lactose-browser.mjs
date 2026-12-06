import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {connectChrome} from '../scripts/chrome-session.mjs';
const browser=await connectChrome(process.env.CHROME_DEBUG_URL);
try{
  await browser.send('Page.enable');await browser.send('Page.navigate',{url:process.env.GAME_URL});
  for(let i=0;i<100;i++){if(await browser.evaluate('Boolean(document.getElementById("conversation-replies"))'))break;await delay(50);}
  const results=await browser.evaluate(`(async()=>{
    const [{createDialogue},{characterAttributes},{bartender}]=await Promise.all([import('./src/dialogue.mjs'),import('./src/attributes.mjs'),import('./src/creamery.mjs')]);
    const ids=['male-waiter','handlebar-waiter','martini-waiter','blonde-waitress','female-waiter','lin-waitress'];
    const topic="I'm lactose intolerant. Do you have any alternatives to ordinary milk?";
    const buttons=()=>[...document.querySelectorAll('#conversation-replies button,#conversation-advance button')];
    const results=[];characterAttributes.lactoseTolerance='Low';
    for(const selected of ids){
      const actions=[],dialogue=createDialogue(undefined,{onAction:action=>actions.push(action)});
      dialogue.open({id:selected,title:selected,withoutMilk:false});
      const choice=buttons().find(button=>button.textContent===topic);if(!choice)throw Error('Missing lactose topic for '+selected);choice.click();
      const first={text:document.getElementById('conversation-line').textContent,mood:document.getElementById('conversation-npc').dataset.expression};
      const followups=[];
      for(let i=0;i<5&&!buttons().some(button=>button.textContent==="I'll leave you to it.");i++){
        followups.push(buttons()[0].textContent);buttons()[0].click();
      }
      const returned=buttons().some(button=>button.textContent==="I'll leave you to it.");dialogue.dismiss();
      const removed=ids.every(id=>{dialogue.open({id,title:id,withoutMilk:false});const absent=!buttons().some(button=>button.textContent===topic);dialogue.dismiss();return absent;});
      dialogue.open({...bartender});
      const bartenderTopic=buttons().some(button=>button.textContent==="I'm lactose intolerant. What would you recommend?");
      buttons().find(button=>button.textContent==="I'll have a milk, please.").click();
      const noUnlock=!buttons().some(button=>button.textContent.includes('soy milk')||button.textContent.includes('almond milk'));dialogue.dismiss();
      results.push({selected,first,followups,returned,removed,bartenderTopic,noUnlock,actions});
    }
    characterAttributes.lactoseTolerance='Avg';return results;
  })()`);
  const pip={"handlebar-waiter":'Unfortunately.',"martini-waiter":'Naturally.',"blonde-waitress":'Generally, no.'};
  for(const r of results){
    assert.equal(r.returned,true);assert.equal(r.removed,true);assert.equal(r.bartenderTopic,true);assert.equal(r.noUnlock,true);
    assert.equal(r.actions.filter(Boolean).length,0);
    assert.equal(r.first.mood,['handlebar-waiter','martini-waiter'].includes(r.selected)?'attentive':'apologetic');
    if(pip[r.selected])assert.ok(r.followups.includes(pip[r.selected]));
  }
  console.log('Waiter lactose browser: all six responses, selectable Pip follow-ups, shared consumption, menu returns and no bartender unlock passed.');
}finally{browser.close();}
