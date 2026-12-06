import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {connectChrome} from '../scripts/chrome-session.mjs';
const browser=await connectChrome(process.env.CHROME_DEBUG_URL);
try {
  await browser.send('Page.enable');await browser.send('Page.navigate',{url:process.env.GAME_URL});
  for(let i=0;i<100;i++){if(await browser.evaluate('Boolean(document.getElementById("conversation-replies"))'))break;await delay(50);}
  const result=await browser.evaluate(`(async()=>{
    const [{createDialogue},{characterAttributes},{createCoinBalance},{createHealth},{purchaseBartenderDrink},{bartender}]=await Promise.all([
      import('./src/dialogue.mjs'),import('./src/attributes.mjs'),import('./src/coins.mjs'),import('./src/health.mjs'),import('./src/bartender-dialogue.mjs'),import('./src/creamery.mjs')
    ]);
    characterAttributes.lactoseTolerance='Low';
    const coins=createCoinBalance(),health=createHealth();health.change(-2);const actions=[];
    const dialogue=createDialogue(undefined,{baronStanding:()=>({coins:coins.count}),onAction:(action,target)=>{
      if(action){actions.push(action);if(action==='bartenderDrink')purchaseBartenderDrink(target.order,coins,health);}
    }});
    const target={...bartender};
    const buttons=()=>[...document.querySelectorAll('#conversation-replies button,#conversation-advance button')];
    const click=label=>{const button=buttons().find(b=>b.textContent.replace(' →','')===label);if(!button)throw Error('Missing '+label);button.click();};
    const labels=()=>buttons().map(b=>b.textContent);
    const topic="I'm lactose intolerant. What would you recommend?";
    dialogue.open(target);click(topic);
    click('I was hoping for something a little less drastic.');click('That sounds more promising.');
    const lastMood=document.getElementById('conversation-npc').dataset.expression;
    click('Continue');const topicConsumed=!labels().includes(topic);
    // A conversation alone is not a purchase; the existing tipping confrontation still runs.
    document.getElementById('conversation-close').click();
    for(const label of ['What?','Continue',"A tip? He didn't do anything!",'Can I buy a drink instead?','Continue'])click(label);
    const confrontationOrders=labels();
    click('A glass of soy milk, please.');
    const soy={coins:coins.count,hearts:health.hearts,bought:target.boughtDrink,pending:target.bartenderExitPending};
    click('Continue');document.getElementById('conversation-close').click();
    const bypassedTip=!dialogue.isOpen();
    dialogue.open(target);const persistent=!labels().includes(topic);
    click("I'll have a milk, please.");click('A glass of almond milk, please.');
    const almond={coins:coins.count,hearts:health.hearts,bought:target.boughtDrink};
    click('Continue');click("I'll have a milk, please.");click('A glass of almond milk, please.');
    const repeat={coins:coins.count,hearts:health.hearts};
    click('Continue');coins.change(-(coins.count-5));click("I'll have a milk, please.");
    const unavailable=buttons().filter(b=>b.textContent.includes('soy milk')||b.textContent.includes('almond milk')).every(b=>b.disabled);
    const before=actions.length;buttons().find(b=>b.textContent==='A glass of soy milk, please.').click();
    const blocked={coins:coins.count,hearts:health.hearts,actions:actions.length-before};
    dialogue.dismiss();characterAttributes.lactoseTolerance='Avg';
    const fresh=createDialogue();fresh.open({...bartender});const freshTopics=labels();fresh.dismiss();
    return {lastMood,topicConsumed,confrontationOrders,soy,bypassedTip,persistent,almond,repeat,unavailable,blocked,freshTopics,actions};
  })()`);
  assert.equal(result.lastMood,'amused');assert.equal(result.topicConsumed,true);assert.equal(result.persistent,true);
  assert.ok(result.confrontationOrders.includes('A glass of soy milk, please.'));assert.ok(result.confrontationOrders.includes('A glass of almond milk, please.'));
  assert.deepEqual(result.soy,{coins:94,hearts:1.5,bought:true,pending:false});
  assert.deepEqual(result.almond,{coins:82,hearts:2.5,bought:true});
  assert.deepEqual(result.repeat,{coins:70,hearts:3});assert.equal(result.bypassedTip,true);
  assert.equal(result.unavailable,true);assert.deepEqual(result.blocked,{coins:5,hearts:3,actions:0});
  assert.ok(!result.freshTopics.includes("I'm lactose intolerant. What would you recommend?"));
  assert.equal(result.actions.filter(action=>action==='bartenderDrink').length,3);
  console.log('Bartender browser: persistent unlock, alternative tipping orders, repeat purchases, exact payment/healing, affordability and purchase exemption passed.');
}finally{browser.close();}
