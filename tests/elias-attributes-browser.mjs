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
  for (const width of [390,1280]) {
    await browser.send('Emulation.setDeviceMetricsOverride', {width,height:844,deviceScaleFactor:1,mobile:width===390});
    const results = await browser.evaluate(`(async () => {
      const [{createDialogue},{characterAttributes}] = await Promise.all([import('./src/dialogue.mjs'),import('./src/attributes.mjs')]);
      const previous={...characterAttributes},results=[];
      const buttons=()=>[...document.querySelectorAll('#conversation-replies button,#conversation-advance button')];
      const labels=()=>buttons().map(button=>button.textContent.replace(' →',''));
      const click=label=>{
        const button=buttons().find(button=>button.textContent.replace(' →','')===label);
        if(!button)throw Error('Missing '+label+' in '+labels());
        button.click();
      };
      const advance=()=>{for(let i=0;i<5&&labels().length===1&&labels()[0]==='Continue';i++)click('Continue');};
      for(const profile of [
        {eloquence:'High',intelligence:'High',keenSenses:'High',might:'High',lactoseTolerance:'Avg'},
        {eloquence:'Avg',intelligence:'Low',keenSenses:'Low',might:'Low',lactoseTolerance:'Low'},
        {eloquence:'Avg',intelligence:'Avg',keenSenses:'Avg',might:'Avg',lactoseTolerance:'Avg'}
      ]) {
        Object.assign(characterAttributes,profile);
        const actions=[],dialogue=createDialogue(undefined,{onAction:action=>actions.push(action)});
        dialogue.open({id:'elias',title:'Elias',welcome:true});
        const high=profile.intelligence==='High',low=profile.intelligence==='Low';
        const greeting=profile.eloquence==='High'?"I've heard much about this establishment, but the descriptions hardly do it justice.":'Lovely establishment.';
        click(greeting);const greetingMood=document.getElementById('conversation-player').dataset.expression;
        advance();
        click(high?"I take it the Baron isn't particularly interested in my academic achievements?":'Someone has to stand up for the working class!');advance();
        click(high?'May I see an itemised account of the damages?':'A HUNDRED MILK TOKENS?!');
        if(high)click('Never mind.');advance();
        click('What sort of game?');advance();
        click("Wait. You're giving me money because I owe you money?");advance();
        const servitude=labels();
        if(profile.lactoseTolerance==='Low') {
          click("But I'm lactose intolerant!");click('Oh, phew!');
        } else if(high) {click("What makes you think I'd go willingly?");click('Continue');}
        else click("THAT'S SLAVERY!");
        advance();click('How did I get here?');const arrival=labels();
        click(low?'Did someone hit me over the head?':'I distinctly recall seeing bats...');advance();
        const consumed=!labels().includes('How did I get here?');
        dialogue.dismiss();results.push({profile,greetingMood,servitude,arrival,consumed,actions:actions.filter(Boolean)});
      }
      Object.assign(characterAttributes,previous);return results;
    })()`);
    for (const result of results) {
      assert.equal(result.consumed,true);assert.deepEqual(result.actions,[]);
      if(result.profile.intelligence==='Low') {
        assert.ok(result.arrival.includes("It's all a bit of a blur."));
        assert.ok(!result.arrival.includes('I distinctly recall seeing bats...'));
        assert.ok(result.servitude.includes("I'm not particularly suited to manual labour."));
      }
      if(result.profile.eloquence==='High') assert.equal(result.greetingMood.split(':')[0],'happy');
    }
  }
  console.log('Elias attributes browser: desktop/mobile opening progression, dynamic choices, portraits, debt follow-up, lactose relief and mutually exclusive arrival consumption passed.');
} finally {browser.close();}
