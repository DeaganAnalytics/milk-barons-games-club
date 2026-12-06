import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {connectChrome} from '../scripts/chrome-session.mjs';
const browser=await connectChrome(process.env.CHROME_DEBUG_URL);
try {
  await browser.send('Page.enable');await browser.send('Page.navigate',{url:process.env.GAME_URL});
  for(let i=0;i<100;i++){if(await browser.evaluate('Boolean(document.getElementById("conversation-replies"))'))break;await delay(50);}
  const results=await browser.evaluate(`(async()=>{
    const [{createDialogue},{characterAttributes},{createBaron}]=await Promise.all([import('./src/dialogue.mjs'),import('./src/attributes.mjs'),import('./src/baron.mjs')]);
    const before={...characterAttributes};const results=[];
    const buttons=()=>[...document.querySelectorAll('#conversation-replies button,#conversation-advance button')];
    const labels=()=>buttons().map(button=>button.textContent.replace(' →',''));
    const click=label=>{const button=buttons().find(button=>button.textContent.replace(' →','')===label);if(!button)throw Error('Missing '+label+' in '+labels());button.click();};
    const caption=()=>document.getElementById('conversation-speaker').textContent;
    const linear=stop=>{for(let i=0;i<50&&!stop();i++){if(labels().length!==1)throw Error('Not linear '+labels());click(labels()[0]);}if(!stop())throw Error('Failed to converge');};
    for(let mask=0;mask<8;mask++){
      Object.assign(characterAttributes,{intelligence:mask&2?'Low':'Avg',keenSenses:mask&1?'Low':'Avg'});
      const actions=[],baron=createBaron(),dialogue=createDialogue(baron,{baronStanding:()=>({coins:150,karma:0}),onAction:action=>actions.push(action)});
      if(mask&4){
        dialogue.open({id:'elias',title:'Elias',welcome:true});click("Who's Pip?");click('Oh. Am I?');click('Continue');
        if(labels().some(label=>label==='The means of milk production belong to the workers!'))throw Error('Amnesiac Curdist activation visible');
        dialogue.dismiss();
      }
      dialogue.open({id:'edmund-vale',title:'Edmund Skim'});const skimBefore=caption();
      if(mask){linear(()=>labels().includes('So your job is to clean up after the Baron?'));}
      else {
        click('Hey, I recognise you!');click('No, I definitely recognise you.');
        click('You used to be the opposition leader! My parents voted for you!');click("You're Edmund Skim!");
        linear(()=>labels().includes('So your job is to clean up after the Baron?'));
      }
      const skimAfter=caption(),skimMenu=labels();dialogue.dismiss();
      dialogue.open({id:'milo',title:'Milo'});const miloBefore=caption();
      if(mask)linear(()=>labels().includes('Why are you wrapped in rags?'));
      else {click("Hey, don't I know you?");click('Are you Milo, the milk activist?');click('You ARE Milo!');click('Continue');click("You're the reason I became an activist.");}
      const miloAfter=caption();dialogue.dismiss();
      dialogue.open({id:'slot-politician',title:'Weary Politician'});const politicianBefore=caption();
      click(labels()[0]);linear(()=>labels().includes("Is that your money you're gambling with?"));
      const politicianAfter=caption();click("Is that your money you're gambling with?");click('Huh? What do you mean?');click("You're gambling with taxpayer money?");click('Continue');
      const moneyUnlocked=labels().includes('Can I have some money?');dialogue.dismiss();
      dialogue.open({id:'male-waiter',title:'Feta',withoutMilk:false});const fetaBefore=caption();click("What's your name?");const fetaAfter=caption();dialogue.dismiss();
      dialogue.open({id:'guard',title:'Bull Guard',guard:{}});const guardTitle=caption();dialogue.dismiss();
      results.push({mask,skimBefore,skimAfter,skimMenu,miloBefore,miloAfter,politicianBefore,politicianAfter,moneyUnlocked,fetaBefore,fetaAfter,guardTitle,amnesiac:dialogue.knowledge.amnesiac,actions:actions.filter(Boolean)});
    }
    Object.assign(characterAttributes,before);return results;
  })()`);
  for(const r of results){
    assert.equal(r.skimBefore,'Janitor');assert.equal(r.skimAfter,r.mask?'Janitor':'Edmund Skim');
    assert.equal(r.skimMenu.includes("Do you think you'll ever return to politics?"),!r.mask);
    assert.equal(r.miloBefore,'Man in Rags');assert.equal(r.miloAfter,'Milo');
    assert.equal(r.politicianBefore,'Weary Gambler');assert.equal(r.politicianAfter,'Weary Politician');assert.equal(r.moneyUnlocked,true);
    assert.equal(r.fetaBefore,'Waiter');assert.equal(r.fetaAfter,'Feta');
    assert.equal(r.guardTitle,r.mask&1?'Guard':'Bull Guard');assert.equal(r.amnesiac,Boolean(r.mask&4));assert.deepEqual(r.actions,[]);
  }
  const downstream=await browser.evaluate(`(async()=>{
    const [{createDialogue},{characterAttributes},{createBaron}]=await Promise.all([import('./src/dialogue.mjs'),import('./src/attributes.mjs'),import('./src/baron.mjs')]);
    const before={...characterAttributes};Object.assign(characterAttributes,{intelligence:'Low',keenSenses:'Avg'});
    const baron=createBaron(),dialogue=createDialogue(baron,{baronStanding:()=>({coins:100,karma:0})});
    const buttons=()=>[...document.querySelectorAll('#conversation-replies button,#conversation-advance button')];
    const labels=()=>buttons().map(button=>button.textContent.replace(' →',''));
    const click=label=>{const b=buttons().find(b=>b.textContent.replace(' →','')===label);if(!b)throw Error('Missing '+label);b.click();};
    const advance=()=>{for(let i=0;i<12&&labels().length===1&&labels()[0]==='Continue';i++)click('Continue');};
    dialogue.open({...baron,id:'baron',baronKarma:'reward'});advance();click('A what?');click('So this is how corruption works.');document.getElementById('conversation-close').click();
    const results=[];
    for(const [campaign,punishment] of [[false,false],[true,false],[true,true],[false,true]]){
      dialogue.knowledge.miloCampaign=campaign;dialogue.knowledge.miloMistreatment=punishment;
      dialogue.open({...baron,id:'baron',baronKarma:'reward'});advance();click('A what?');const reward=labels().includes('I feel like Milo would be disappointed in me.');dialogue.dismiss();
      dialogue.open({...baron,id:'baron'});click('Why are you so interested in turning me into a capitalist?');advance();const conversion=labels().includes('Is this what you tried to do with Milo?');dialogue.dismiss();
      results.push({campaign,punishment,reward,conversion});
    }
    Object.assign(characterAttributes,before);return results;
  })()`);
  for(const r of downstream){assert.equal(r.reward,r.campaign);assert.equal(r.conversion,r.campaign&&r.punishment);}
  console.log('Recognition browser: all eight combinations for Skim, Milo and politician; amnesia activation, Curdist filtering, restricted menus, title revelations and unchanged introduction effects passed.');
}finally{browser.close();}
