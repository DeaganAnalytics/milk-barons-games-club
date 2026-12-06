import test from 'node:test';
import assert from 'node:assert/strict';
import {createCharacterKnowledge, recognitionMask} from '../src/character-knowledge.mjs';
import {createSkimConversation} from '../src/skim-dialogue.mjs';
import {miloIntroduction,miloMenu} from '../src/milo-dialogue.mjs';
import {createPoliticianConversation} from '../src/politician-dialogue.mjs';
import {createWaiterConversation} from '../src/waiter-dialogue.mjs';

const next=reply=>typeof reply.next==='function'?reply.next():reply.next;
function apply(node,k){for(const key of node.learns?[node.learns].flat():[])k[key]=true;if(node.learnsName)k.staffNames.add(node.learnsName);return node;}
function pick(node,label,k){const reply=node.replies.find(reply=>reply.label===label);assert.ok(reply,label);return apply(next(reply),k);}
function knowledge(mask){const attrs={intelligence:mask&2?'Low':'Avg',keenSenses:mask&1?'Low':'Avg',lactoseTolerance:'Avg'};const k=createCharacterKnowledge(()=>attrs);k.amnesiac=Boolean(mask&4);return k;}
function linear(node,k,stop){for(let i=0;i<70&&!stop(node);i++){assert.equal(node.action,undefined);assert.equal(node.enterAction,undefined);assert.equal(node.replies.length,1,node.text);node=apply(next(node.replies[0]),k);}assert.ok(stop(node));return node;}
const skimLabels={4:"Have we met before? I'm having trouble remembering people.",2:'Is that an important job?',1:'Excuse me, have you seen anyone famous around here?',6:"I've lost my memory. Do you know who I am?",5:"Excuse me, I'm trying to find someone who might recognise me. I've lost my memory.",3:'Do you work here?',7:"Excuse me. I've lost my memory. Am I a janitor too?"};

test('all eight recognition combinations select the exact Skim introduction and permanent menu restriction',()=>{
  for(let mask=0;mask<8;mask++){
    const k=knowledge(mask);assert.equal(k.recognitionMask(),mask);
    const open=createSkimConversation(()=>true,()=>({coins:150,karma:-1}),k);
    let node=open();assert.equal(k.title('edmund-vale'),'Janitor');
    if(mask){
      assert.equal(node.replies[0].label,skimLabels[mask]);
      node=linear(node,k,node=>node.linDepartureMenu);
      assert.equal(k.skimRecognised,false);
      for(let visit=0;visit<3;visit++){
        const menu=open();const labels=menu.replies.map(reply=>reply.label);
        for(const label of ['So your job is to clean up after the Baron?','Could you spare a few coins?','Are you any good at being a janitor?','Do you get paid much?',"Why do you keep calling me 'my lord'?",'Keep up the good work, janitor.'])assert.ok(labels.includes(label),label);
        for(const label of ["Do you think you'll ever return to politics?",'Do you still believe in democracy?','I met Milo.','What do you think of Elias?','How close were you to winning the election?','Do you regret opposing the Baron?'])assert.ok(!labels.includes(label),label);
        assert.equal(k.title('edmund-vale'),'Janitor');
      }
    }else{
      assert.equal(node.text,'Hey, I recognise you!');
      node=pick(node,'Continue',k);node=pick(node,'No, I definitely recognise you.',k);
      node=pick(node,'You used to be the opposition leader! My parents voted for you!',k);
      node=pick(node,"You're Edmund Skim!",k);
      node=linear(node,k,node=>node.linDepartureMenu);
      assert.equal(k.title('edmund-vale'),'Edmund Skim');
      assert.ok(open().replies.some(reply=>reply.label==="Do you think you'll ever return to politics?"));
    }
  }
});

test('all eight Milo introductions distinguish meeting, name, campaign and punishment knowledge',()=>{
  for(let mask=0;mask<8;mask++){
    const k=knowledge(mask);assert.equal(k.title('milo'),'Man in Rags');
    const menu={text:'menu',replies:[]};let node=miloIntroduction('greeting',k,menu);
    if(mask){
      node=linear(node,k,node=>node===menu);assert.equal(k.miloName,true);assert.equal(k.miloCampaign,false);assert.equal(k.miloMistreatment,false);
    }else{
      node=linear(node,k,node=>node.replies.length===2);
      assert.equal(node.text,'I apologise.');assert.equal(k.miloCampaign,true);assert.equal(k.miloName,true);
    }
    assert.equal(k.title('milo'),'Milo');
  }
});

test('all eight politician introductions reveal profession before taxpayer completion and retain money unlocks',()=>{
  for(let mask=0;mask<8;mask++){
    const k=knowledge(mask);const open=createPoliticianConversation(()=>0,()=>.1,{knowledge:k});
    let menu=open();assert.equal(k.title('slot-politician'),'Weary Gambler');
    let node=apply(next(menu.replies[0]),k);
    node=linear(node,k,node=>node.replies.some(reply=>reply.label==="Is that your money you're gambling with?"));
    assert.equal(k.title('slot-politician'),'Weary Politician');
    assert.ok(!open().replies.some(reply=>reply.label==='Can I have some money?'));
    node=pick(node,"Is that your money you're gambling with?",k);node=pick(node,'Huh? What do you mean?',k);
    node=pick(node,"You're gambling with taxpayer money?",k);menu=pick(node,'Continue',k);
    assert.ok(menu.replies.some(reply=>reply.label==='Can I have some money?'));
    assert.ok(!open().replies.some(reply=>reply.label==="Hey! I've seen you on TV!"));
  }
});

test('unrecognising Milo campaign branches share one topic and learn campaign separately from punishment',()=>{
  for(const response of ['Did it work?',"So where's your milk?"]){
    const k=knowledge(2);const menu=miloMenu('hello',false,null,false,false,k);
    const root=menu.replies.find(reply=>reply.label==='Why are you wrapped in rags?');assert.equal(root.once,'miloCampaignBanner');
    let node=apply(next(root),k);node=pick(node,'Campaign banner?',k);node=pick(node,'No. What does it mean?',k);node=pick(node,'What were you campaigning for?',k);
    assert.equal(k.miloCampaign,true);assert.equal(k.miloMistreatment,false);
    node=pick(node,response,k);node=pick(node,'Continue',k);
    assert.equal(k.miloMistreatment,response==='Did it work?');
    assert.ok(node.replies.length>=2);
  }
});

test('waitstaff names change titles on revelation before topic completion and retain completion gates',()=>{
  const ids=['male-waiter','handlebar-waiter','martini-waiter','blonde-waitress','female-waiter','lin-waitress'];
  const k=knowledge(1);const open=createWaiterConversation(()=>100,()=>false,()=>false,()=>({}),()=>({keenSenses:'Low',lactoseTolerance:'Avg'}),k);
  for(const id of ['male-waiter','handlebar-waiter','blonde-waitress','lin-waitress']){
    const initial=open(false,id);const label="What's your name?";
    assert.match(k.title(id),/^Wait/);
    let node=pick(initial,label,k);assert.equal(k.staffNames.has(id),true);
    assert.ok(open(false,id).replies.some(reply=>reply.label===label),'revelation does not consume topic');
    node=linear(node,k,node=>node.replies.some(reply=>reply.label==='Could I have a glass of milk, please?'));
    assert.ok(!open(false,id).replies.some(reply=>reply.label===label));
  }
  assert.ok(open(false,'martini-waiter').replies.some(reply=>reply.label==="What's your name?"));
  assert.ok(open(false,'female-waiter').replies.some(reply=>reply.label==="What's your name?"));
  assert.equal(k.title('guard','Bull Guard'),'Guard');assert.equal(k.title('lifeguard','Bull Lifeguard'),'Lifeguard');assert.equal(k.title('dancer-guard','Off-Duty Bull Guard'),'Off-Duty Guard');
});

test('Professor explanation teaches campaign history without teaching punishment, and amnesia forbids the interview',async()=>{
  const {createProfessorInterview}=await import('../src/professor-interview.mjs');
  const search=(node,label,seen=new Set())=>{
    if(!node||seen.has(node))return;seen.add(node);
    for(const reply of node.replies??[]){if(reply.label===label)return reply;if(typeof reply.next!=='function'){const result=search(reply.next,label,seen);if(result)return result;}}
  };
  for(let mask=0;mask<8;mask++){
    const k=knowledge(mask);const interview=createProfessorInterview();const option=interview.option({curdist:true,knowledge:k});
    if(k.amnesiac){assert.equal(option,null);continue;}
    const start=option.next();const education=search(start,'When I started attending political rallies.');assert.ok(education);
    const who=search(education.next,"Who's Milo?");assert.equal(Boolean(who),mask!==0);
    if(who){assert.equal(who.playerMood,'thinking');apply(next(who),k);assert.equal(k.miloCampaign,true);assert.equal(k.miloMistreatment,false);}
    assert.equal(Boolean(search(education.next,'The Baron makes him wear his own campaign banner!')),false);
    k.miloMistreatment=true;
    const again=createProfessorInterview().option({curdist:true,knowledge:k,spokeToMilo:true}).next();
    assert.ok(search(again,'The Baron makes him wear his own campaign banner!'));
  }
});
