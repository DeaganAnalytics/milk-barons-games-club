import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {connectChrome} from '../scripts/chrome-session.mjs';
const browser = await connectChrome(process.env.CHROME_DEBUG_URL);
try {
  await browser.send('Page.enable');await browser.send('Page.navigate',{url:process.env.GAME_URL});
  for(let i=0;i<100;i++) {if(await browser.evaluate('Boolean(document.getElementById("conversation-replies"))'))break;await delay(50);}
  const result = await browser.evaluate(`(async()=>{
    const [{createDialogue},{characterAttributes}] = await Promise.all([import('./src/dialogue.mjs'),import('./src/attributes.mjs')]);
    const previous={...characterAttributes},results=[];
    const buttons=()=>[...document.querySelectorAll('#conversation-replies button,#conversation-advance button')];
    const labels=()=>buttons().map(button=>button.textContent.replace(' →',''));
    const click=label=>{
      const button=buttons().find(button=>button.textContent.replace(' →','')===label);
      if(!button)throw Error('Missing '+label+' in '+labels());button.click();
    };
    for(const [eloquence,intelligence] of [['Low','Low'],['Low','High'],['Avg','Avg'],['High','High']]) {
      Object.assign(characterAttributes,{eloquence,intelligence});
      const actions=[],dialogue=createDialogue(undefined,{onAction:action=>actions.push(action)});
      const open=who=>dialogue.open({id:'dancer-'+who,title:who});
      open('jade');
      const jade=eloquence==='Low'?'Wanna dance? Just you, though.':eloquence==='High'?'Fancy a dance? I promise not to steal you away from Coral.':'Can we dance?';
      click(jade);const jadeMood=document.getElementById('conversation-npc').dataset.expression;
      if(labels().length===1&&labels()[0]==='Continue')click('Continue');
      else if(labels().length===0)document.getElementById('conversation-close').click();
      dialogue.dismiss();open('coral');
      const coral=eloquence==='Low'?(intelligence==='Low'?"You look like you've had a lot of milk. I reckon you've got a pretty good chance of going home with me tonight.":"Do you come here often? Wait... that's a terrible line. Wanna dance?"):eloquence==='High'?'Hey, gorgeous. Think you can keep up with me?':'Can we dance?';
      click(coral);
      const coralText=document.getElementById('conversation-line').textContent;
      const coralMood=document.getElementById('conversation-npc').dataset.expression;
      if(eloquence==='Low'&&intelligence==='Low')click('Oh, sorry! Have you already promised someone else?');
      if(labels().length===1&&labels()[0]==='Continue')click('Continue');
      else if(labels().length===0)document.getElementById('conversation-close').click();
      dialogue.dismiss();open('jade');const jadeAfter=labels();dialogue.dismiss();open('coral');const coralAfter=labels();dialogue.dismiss();
      results.push({eloquence,intelligence,jadeMood,coralText,coralMood,jadeAfter,coralAfter,actions:actions.filter(Boolean)});
    }
    Object.assign(characterAttributes,previous);return results;
  })()`);
  for(const r of result) {
    if(r.eloquence==='Low'&&r.intelligence==='Low') {
      assert.equal(r.coralMood,'deadpan');assert.deepEqual(r.jadeAfter,["I'll leave you to it."]);assert.deepEqual(r.coralAfter,["I'll leave you to it."]);assert.deepEqual(r.actions,[]);
    } else if(r.eloquence==='Low') {
      assert.equal(r.jadeMood,'reserved');assert.equal(r.coralMood,'laughing');assert.deepEqual(r.actions,['danceWithCoral']);
    } else {assert.equal(r.coralText,'We just did!');assert.deepEqual(r.actions,['danceWithJade']);}
  }
  console.log('Dancer attributes browser: selectable rejection follow-up, persistent dual exclusion, Jade refusal, successful dance actions and group precedence passed.');
} finally {browser.close();}
