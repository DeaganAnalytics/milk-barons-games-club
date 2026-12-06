import test from 'node:test';
import assert from 'node:assert/strict';
import {characterAttributes} from '../src/attributes.mjs';
import {createPipeConversation} from '../src/pipe-dialogue.mjs';
import {createDjConversation, djMoods} from '../src/dj-dialogue.mjs';
import {createAttendantConversation, attendantMoods} from '../src/attendant-dialogue.mjs';
const next=reply=>typeof reply.next==='function'?reply.next():reply.next;
const choose=(node,label)=>next(node.replies.find(reply=>reply.label===label));
function attributes(values,run) {
  const before={...characterAttributes};Object.assign(characterAttributes,values);
  try {run();} finally {Object.assign(characterAttributes,before);}
}

test('Pipe STAFF ONLY options independently require Low Intelligence and Low/Avg Keen Senses',()=>{
  for(const intelligence of ['Low','Avg','High'])for(const keenSenses of ['Low','Avg','High']) {
    attributes({intelligence,keenSenses},()=>{
      const opening=createPipeConversation(()=>({communist:false}))();
      const labels=opening.replies.map(reply=>reply.label);
      assert.equal(labels.includes('Ohhh... I thought that was the name of the bar.'),intelligence==='Low');
      assert.equal(labels.includes("Sorry! I didn't notice the sign."),keenSenses!=='High');
      assert.ok(labels.includes('[Lie] No.'));assert.ok(labels.includes('What do you actually do here?'));
    });
  }
});

test('DJ perfume response is Low-only, uses registered portraits and selectable Pip lines, and returns to menu without effects',()=>{
  for(const lactoseTolerance of ['Low','Avg','High'])attributes({lactoseTolerance},()=>{
    const open=createDjConversation(()=>false);
    const girls=choose(open(),'You must get lots of girls.');
    const dairy=next(girls.replies[0]);
    const scent=choose(dairy,'Any tips for me?');
    assert.ok(scent.text.startsWith("It's all about the scent"));
    assert.ok(scent.replies.some(reply=>reply.label==='I can barely afford to buy milk for drinking.'));
    const option=scent.replies.find(reply=>reply.label==="I'm lactose intolerant.");
    assert.equal(Boolean(option),lactoseTolerance==='Low');
    if(option) {
      assert.equal(option.playerMood,'thinking');const answer=next(option);
      assert.equal(answer.text,"That's alright, man. You don't have to drink your perfume.");
      assert.equal(answer.mood,'smirk');assert.ok(djMoods.includes(answer.mood));
      assert.equal(answer.replies[0].label,'Oh. Good point.');assert.equal(answer.replies[0].playerMood,'happy');
      assert.equal(answer.action,undefined);assert.equal(answer.enterAction,undefined);
      assert.ok(next(answer.replies[0]).replies.some(reply=>reply.label==='Enjoy your music.'));
    }
  });
});

test('attendant Eloquence alternatives preserve Can I play and share the original explanation and single game action, including replay visits',()=>{
  for(const eloquence of ['Low','Avg','High'])attributes({eloquence},()=>{
    const open=createAttendantConversation();open();
    const menu=open();const original=menu.replies.find(reply=>reply.label==='Can I play?');
    for(const played of [false,true]) {
      const current=open(played);
      assert.ok(current.replies.some(reply=>reply.label==='Can I play?'));
      const label=eloquence==='Low'?'I would like to throw... milk... at... um...':'Before I join your little show, how much milk must I forego?';
      const option=current.replies.find(reply=>reply.label===label);
      assert.equal(Boolean(option),eloquence!=='Avg');
      if(!option)continue;
      assert.equal(option.playerMood,eloquence==='High'?'happy':'worried');
      const answer=next(option);assert.equal(answer.mood,eloquence==='High'?'exuberant':'self-assured');
      assert.ok(attendantMoods.includes(answer.mood));
      assert.equal(answer.replies,original.next.replies);
      assert.equal(answer.replies[0].label,'Do I have to pay?');
      const actions=[];let node=answer;
      while(node) {if(node.action)actions.push(node.action);assert.equal(node.enterAction,undefined);node=node.replies.length?next(node.replies[0]):null;}
      assert.deepEqual(actions,['startMilkBalloon']);
    }
  });
});
