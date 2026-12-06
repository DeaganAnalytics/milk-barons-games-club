import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {connectChrome} from '../scripts/chrome-session.mjs';
const browser=await connectChrome(process.env.CHROME_DEBUG_URL);
try {
  await browser.send('Page.enable');await browser.send('Page.navigate',{url:process.env.GAME_URL});
  for(let i=0;i<100;i++){if(await browser.evaluate('Boolean(document.getElementById("conversation-replies"))'))break;await delay(50);}
  const result=await browser.evaluate(`(async()=>{
    const [{createDialogue},{createBaron},{characterAttributes}]=await Promise.all([import('./src/dialogue.mjs'),import('./src/baron.mjs'),import('./src/attributes.mjs')]);
    Object.assign(characterAttributes,{eloquence:'High',intelligence:'High',might:'High'});
    const results=[];
    for(const path of ['blackmail','intimidation','populist','curdist']) {
      const actions=[];let dialogue;const originalRandom=Math.random;
      try {Math.random=()=>.99;dialogue=createDialogue(createBaron(),{onAction:action=>actions.push(action)});}finally{Math.random=originalRandom;}
      const buttons=()=>[...document.querySelectorAll('#conversation-replies button,#conversation-advance button')];
      const click=label=>{const b=buttons().find(b=>b.textContent.replace(' →','')===label);if(!b)throw Error('Missing '+label);b.click();};
      if(path==='curdist') {
        dialogue.open({id:'elias',title:'Elias',welcome:true});
        click('I refuse to recognise the legitimacy of this bourgeois establishment!');dialogue.dismiss();
      }
      const target={id:'slot-politician',title:'Weary Politician'};
      dialogue.open(target);
      for(const label of ["Hey! I've seen you on TV!","Aren't you a senator or something?","Is that your money you're gambling with?",'Huh? What do you mean?',"You're gambling with taxpayer money?",'Continue','Can I have some money?'])click(label);
      const labels=buttons().map(b=>b.textContent);
      const choice=path==='blackmail'?'Surely you could justify a small payment to me as public consultation?'
        :path==='intimidation'?"As a taxpayer, I believe I'm entitled to a return on my investment."
        :path==='curdist'?'That money belongs to the workers! It should be redistributed amongst the peasants!'
        :'Hardworking stickmen can barely afford to put milk on the table, and here you are gambling away their taxes!';
      click(choice);
      const before=dialogue.populism();const lines=[];let strike=false;
      for(let i=0;i<10;i++) {
        lines.push(document.getElementById('conversation-line').textContent);
        strike ||= document.getElementById('conversation').classList.contains('baron-slap');
        if(!buttons().length||buttons().some(b=>b.textContent==="I'll leave you to it."))break;
        buttons()[0].click();
      }
      const nextPopulism=dialogue.populism();dialogue.dismiss();dialogue.open(target);
      results.push({path,labels,lines,strike,actions:[...actions],before,nextPopulism,requestReturns:buttons().some(b=>b.textContent==='Can I have some money?'),later:document.getElementById('conversation-line').textContent});
      dialogue.dismiss();
    }
    Object.assign(characterAttributes,{eloquence:'Avg',intelligence:'Avg',might:'Avg'});
    return results;
  })()`);
  for(const r of result) {
    assert.equal(r.requestReturns,false);
    assert.equal(r.before,r.path==='populist'?1:0);assert.equal(r.nextPopulism,r.before);
    if(['blackmail','intimidation'].includes(r.path)) {
      assert.equal(r.actions.filter(a=>a==='blackmailPolitician').length,1);
      assert.equal(r.actions.filter(a=>a==='politicianHit').length,1);
      assert.equal(r.strike,true);
      assert.ok(r.lines.includes('OW! MY HAND!'));
      assert.equal(r.lines.filter(text=>text.includes('Away from me, peasant!')).length,1);
      assert.equal(r.lines.at(-1),'GET AWAY FROM ME!');
      assert.equal(r.later,'Go away. We have nothing more to discuss.');
    } else {
      assert.equal(r.actions.filter(Boolean).length,0);assert.equal(r.strike,false);
      assert.notEqual(r.later,'Go away. We have nothing more to discuss.');
    }
  }
  console.log('Politician browser: combined failures, High Might strike animation, single action dispatch, ideological gates, persistent populism and shared money exhaustion passed.');
}finally{browser.close();}
