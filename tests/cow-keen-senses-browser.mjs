import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {connectChrome} from '../scripts/chrome-session.mjs';
const browser=await connectChrome(process.env.CHROME_DEBUG_URL);
try {
  await browser.send('Page.enable');await browser.send('Page.navigate',{url:process.env.GAME_URL});
  for(let i=0;i<100;i++){if(await browser.evaluate('Boolean(document.getElementById("conversation-replies"))'))break;await delay(50);}
  const result=await browser.evaluate(`(async()=>{
    const [{createDialogue},{characterAttributes},{createBaron},{elias},{bartender},{professor},{pilloryAttendant}]=await Promise.all([
      import('./src/dialogue.mjs'),import('./src/attributes.mjs'),import('./src/baron.mjs'),import('./src/elias.mjs'),import('./src/creamery.mjs'),import('./src/professor.mjs'),import('./src/pillory.mjs')
    ]);
    const previous=characterAttributes.keenSenses,results=[];
    const buttons=()=>[...document.querySelectorAll('#conversation-replies button,#conversation-advance button')];
    const labels=()=>buttons().map(button=>button.textContent.replace(' →',''));
    const click=label=>{const button=buttons().find(button=>button.textContent.replace(' →','')===label);if(!button)throw Error('Missing '+label+' in '+labels());button.click();};
    for(const keenSenses of ['Low','Avg','High']){
      characterAttributes.keenSenses=keenSenses;
      const actions=[],baron=createBaron();
      const dialogue=createDialogue(baron,{hasSeenCowGuard:()=>true,hasHeardJadeCowGuard:()=>true,baronStanding:()=>({coins:100,karma:0}),onAction:action=>actions.push(action)});
      const guard={id:'guard',title:'Guard',guard:{x:1,y:2}};
      dialogue.open(guard);const guardLabels=labels();dialogue.dismiss();
      dialogue.open({...baron,id:'baron'});const baronLabels=labels();dialogue.dismiss();
      dialogue.open({...elias});const eliasLabels=labels();dialogue.dismiss();
      dialogue.open({...professor});dialogue.dismiss();dialogue.open({...professor});const professorLabels=labels();dialogue.dismiss();
      dialogue.open({...pilloryAttendant});dialogue.dismiss();dialogue.open({...pilloryAttendant});const attendantLabels=labels();dialogue.dismiss();
      dialogue.open({...bartender});click('Why is there an armed guard?');const bartenderLabels=labels();dialogue.dismiss();
      const lowTopics=[
        [{...elias},"There's something odd about the guards, but I can't quite put my finger on it.",["Perhaps it's the uniforms.",'Continue','Continue']],
        [{...baron,id:'baron'},'Your guards seem a little unusual.',["I don't know. I can't quite work it out.","What's excellent?",'Continue']],
        [guard,"Has anyone ever told you that there's something unusual about your appearance?",['Must just be me, then.','Continue']]
      ];
      let consumed=[],counterUnchanged,shared;
      if(keenSenses==='Low'){
        for(const [target,label,followups] of lowTopics){
          dialogue.open(target);click(label);for(const followup of followups)click(followup);
          consumed.push(!labels().includes(label));dialogue.dismiss();
        }
        dialogue.open({...guard,guard:{x:3,y:4}});shared=!labels().includes(lowTopics[2][1]);dialogue.dismiss();
        characterAttributes.keenSenses='Avg';dialogue.open({id:'dancer-jade',title:'Jade'});
        counterUnchanged=!labels().includes('By the Great Cow! You said cow guard!');dialogue.dismiss();
      }
      results.push({keenSenses,guardLabels,baronLabels,eliasLabels,professorLabels,attendantLabels,bartenderLabels,consumed,counterUnchanged,shared,actions:actions.filter(Boolean)});
    }
    characterAttributes.keenSenses=previous;return results;
  })()`);
  for(const r of result){
    const enabled=r.keenSenses!=='Low';
    for(const [list,label] of [[r.guardLabels,'Are you a cow?'],[r.baronLabels,'Why do you have cows for guards?'],[r.eliasLabels,'Why are the guards cows?'],[r.professorLabels,'You seem like a smart man. Why are the guards cows?'],[r.attendantLabels,'Why are the guards cows?'],[r.bartenderLabels,'Why is the guard a cow?']])assert.equal(list.includes(label),enabled,label+' '+r.keenSenses);
    if(!enabled){assert.deepEqual(r.consumed,[true,true,true]);assert.equal(r.shared,true);assert.equal(r.counterUnchanged,true);assert.deepEqual(r.actions,[]);}
  }
  console.log('Cow Keen Senses browser: central gating across six NPC types, all three Low observation branches, shared roving topic and unchanged cow-question counters passed.');
}finally{browser.close();}
