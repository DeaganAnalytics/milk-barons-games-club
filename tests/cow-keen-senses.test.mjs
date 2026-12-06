import {createLinDepartureReactions} from '../src/lin-departure-dialogue.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {characterAttributes} from '../src/attributes.mjs';
import {baronCowGuardReply, baronKarmaDialogue} from '../src/baron-dialogue.mjs';
import {createDancerConversation} from '../src/dancer-dialogue.mjs';
import {divingBoardDialogue} from '../src/diving-board.mjs';
import {eliasConversation} from '../src/elias.mjs';
import {createWaiterConversation} from '../src/waiter-dialogue.mjs';
import {createMysticVisibilityDialogue} from '../src/mystic-visibility-dialogue.mjs';
import {createMilkMysticConversation} from '../src/milk-mystic.mjs';
const next=reply=>typeof reply.next==='function'?reply.next():reply.next;
const choose=(node,label)=>next(node.replies.find(reply=>reply.label===label));
function level(keenSenses,run){const before=characterAttributes.keenSenses;characterAttributes.keenSenses=keenSenses;try{run();}finally{characterAttributes.keenSenses=before;}}
function find(node,label,seen=new Set()){
  if(!node||seen.has(node))return;seen.add(node);
  for(const reply of node.replies??[]){if(reply.label===label)return reply; if(typeof reply.next!=='function'){const found=find(reply.next,label,seen);if(found)return found;}}
}

test('all six Baron cow encounters and the reward challenge require Avg/High senses',()=>{
  for(const value of ['Low','Avg','High'])level(value,()=>{
    for(let i=0;i<6;i++){assert.equal(Boolean(baronCowGuardReply(i,true)),value!=='Low');assert.equal(baronCowGuardReply(i,false),undefined);}
    const reward=baronKarmaDialogue.reward(true,true);
    assert.equal(Boolean(find(reward,"You've got to be kidding me. THAT IS A COW!")),value!=='Low');
  });
});

test('Low senses end drunken guard conversation after his drink count, preserving the one-time topic',()=>{
  for(const value of ['Low','Avg','High'])level(value,()=>{
    const open=createDancerConversation();const answer=choose(open('dancer-guard'),'Had much to drink?');
    assert.equal(answer.text,'Five piña-cowladas!');assert.equal(answer.direction,'Burps');
    assert.equal(answer.replies[0].label,value==='Low'?'Continue':"So you're a cow?");
    if(value==='Low')assert.ok(next(answer.replies[0]).replies.some(reply=>reply.label==='Can we dance?'));
    assert.ok(!open('dancer-guard').replies.some(reply=>reply.label==='Had much to drink?'));
  });
});

test('Low-senses diving reprimand retains both fines and the original single action',()=>{
  for(const value of ['Low','Avg','High'])level(value,()=>{
    const warning=choose(divingBoardDialogue,"You only live once, let's go!");
    const reply=warning.replies[1];assert.equal(reply.label,value==='Low'?'Fine, fine. No need to shout.':'Fine, fine. Keep your horns on.');
    assert.equal(reply.playerMood,'exasperated');assert.equal(reply.next.mood,'frown');
    assert.ok(reply.next.text.startsWith(value==='Low'?"DON'T YOU TELL ME HOW TO DO MY JOB!":"I DON'T HAVE HORNS!"));
    const second=next(reply.next.replies[0]);assert.ok(second.text.startsWith('And another ₥25'));
    assert.equal(next(second.replies[0]).exitAction,'divingBoardFine');
  });
});

test('Elias health tutorial omits the cow denial only at Low senses',()=>{
  const question=find(eliasConversation,'I mean, can I die in here?');assert.ok(question);
  for(const value of ['Low','Avg','High'])level(value,()=>{
    assert.equal(question.next.text,value==='Low'?'Da. Zere are many guards. Vith guns.':'Da. Zere are many guards. Stickman guards, not cows, zat is. Vith guns.');
  });
});

test('Bull name at Low senses bypasses prior cow questions and completes the usual shared name progress',()=>{
  level('Low',()=>{
    const open=createWaiterConversation(()=>100,()=>false);
    const initial=open(false,'handlebar-waiter');const bull=initial.replies.find(reply=>reply.label==="What's your name?");assert.ok(bull);
    const answer=next(bull);assert.equal(answer.text,'Bull, sir.');assert.equal(answer.mood,'attentive');
    assert.equal(answer.replies[0].label,'Nice to meet you, Bull.');assert.equal(answer.replies[0].playerMood,'happy');
    const last=next(answer.replies[0]);assert.equal(last.mood,'pleased');assert.equal(last.text,'Likewise, sir.');
    next(last.replies[0]);assert.equal(open(false,'handlebar-waiter').replies.some(reply=>reply.label==="What's your name?"),false);
    assert.ok(open(false,'female-waiter').replies.some(reply=>reply.label=== "What's your name?"));
  });
  for(const value of ['Avg','High'])level(value,()=>{
    assert.ok(!createWaiterConversation(()=>100,()=>false)(false,'handlebar-waiter').replies.some(reply=>reply.label==="What's your name?"));
  });
});

test('Mystic investigation retains cow concern and omits guard identification only at Low senses',()=>{
  for(const value of ['Low','Avg','High'])level(value,()=>{
    const visibility=createMysticVisibilityDialogue();visibility.meetMystic();
    const option=visibility.option('guard',{text:'menu'});
    let node=next(option);
    for(const label of ['I think so.','Is it?',"You're taking this rather personally."])node=choose(node,label);
    assert.equal(node.replies.some(reply=>reply.label==="Don't worry. I'm sure she won't take your head."),value!=='Low');
    node=choose(node,'Why are you so concerned about cows?');node=choose(node,'You sound rather proud of them.');
    assert.equal(node.text,'Naturally, sir.');assert.equal(node.replies[0].label,value==='Low'?'Continue':"Because you're a cow?");
  });
});

test('Milk Mystic cow discussion requires senses even if all four prior questioning conditions are supplied',()=>{
  for(const value of ['Low','Avg','High'])level(value,()=>{
    const open=createMilkMysticConversation(()=>({askedFourCharacters:true}));
    let menu=choose(open(),'The milk speaks to you?');menu=choose(menu,'What does it sound like?');
    assert.equal(menu.replies.some(reply=>reply.label==='Are the guards cows?'),value!=='Low');
  });
});

test('Lin departure guard reactions omit Pip recognising a cow at Low senses and preserve the rest',()=>{
  for(const value of ['Low','Avg','High'])level(value,()=>{
    const reaction=createLinDepartureReactions();
    // Different roving guards receive consecutive reaction variants.
    reaction({id:'guard',guard:{}},{text:'menu'}).next();
    const second=reaction({id:'guard',guard:{}},{text:'menu'}).next();
    assert.equal(Boolean(find(second,"You're definitely a cow.")),value!=='Low');
    assert.ok(find(second,'Is it?'));
  });
});
