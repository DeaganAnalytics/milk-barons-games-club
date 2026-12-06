import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {connectChrome} from '../scripts/chrome-session.mjs';
const browser = await connectChrome(process.env.CHROME_DEBUG_URL);
try {
  await browser.send('Page.enable');
  await browser.send('Page.navigate',{url:process.env.GAME_URL});
  for(let i=0;i<100;i++) {
    if(await browser.evaluate('Boolean(document.getElementById("conversation-replies"))')) break;
    await delay(50);
  }
  const result=await browser.evaluate(`(async()=>{
    const [{createDialogue},{createSleepingGambler}]=await Promise.all([import('./src/dialogue.mjs'),import('./src/sleeping-gambler.mjs')]);
    const gambler=createSleepingGambler({attributes:()=>({keenSenses:'High',dexterity:'Low'}),random:()=>.99});
    const actions=[];
    const dialogue=createDialogue(undefined,{sleepingGambler:gambler,onAction:action=>{actions.push(action);if(action==='failSleepingGamblerTheft')gambler.takeTokens(true,0);}});
    const target={id:'sleeping-gambler',title:'Sleeping Gambler'};
    dialogue.open(target);
    const click=label=>{
      const button=[...document.querySelectorAll('#conversation-replies button,#conversation-advance button')].find(button=>button.textContent.replace(' →','')===label);
      if(!button)throw Error('Missing '+label);
      button.click();
    };
    const snapshot=()=>({text:document.getElementById('conversation-line').textContent,
      speaker:document.getElementById('conversation-speaker').textContent,
      npcMood:document.getElementById('conversation-npc').dataset.expression,
      pipMood:document.getElementById('conversation-player').dataset.expression});
    click('Steal the tokens');const narration=snapshot();
    click('Continue');const awake=snapshot();
    click('Good morning!');const protective=snapshot();
    click('Congratulations, by the way.');const closed=!dialogue.isOpen();
    dialogue.open(target);const later=snapshot();dialogue.dismiss();
    return{narration,awake,protective,closed,later,actions,hasTokens:gambler.hasTokens,reward:gambler.tokenReward};
  })()`);
  assert.equal(result.narration.text,'You clumsily knock several tokens against the payout tray.');
  assert.equal(result.awake.text,'WHAT?!');
  assert.equal(result.awake.npcMood,'awake');
  assert.equal(result.protective.text,'GET YOUR HANDS OFF MY WINNINGS!');
  assert.equal(result.protective.npcMood,'protective');
  assert.equal(result.protective.pipMood.split(':')[0],'alarmed');
  assert.equal(result.closed,true);
  assert.equal(result.later.text,'The man is fast asleep.');
  assert.equal(result.hasTokens,false);
  assert.equal(result.reward,0);
  assert.equal(result.actions.filter(action=>action==='failSleepingGamblerTheft').length,1);
  console.log('Sleeping Gambler browser: failed-theft narration, portraits, Pip buttons and permanent exhaustion passed.');
} finally {browser.close();}
