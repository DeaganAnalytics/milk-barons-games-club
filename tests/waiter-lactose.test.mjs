import assert from 'node:assert/strict';
import test from 'node:test';
import {createWaiterConversation} from '../src/waiter-dialogue.mjs';
import {createBartenderConversation} from '../src/bartender-dialogue.mjs';
const ids=['male-waiter','handlebar-waiter','martini-waiter','blonde-waitress','female-waiter','lin-waitress'];
const label="I'm lactose intolerant. Do you have any alternatives to ordinary milk?";
const find=menu=>menu.replies.find(reply=>reply.label===label);
const make=level=>createWaiterConversation(()=>100,()=>false,()=>false,()=>({}),()=>({lactoseTolerance:level}));
const expected={
  'male-waiter':[["I'm afraid not, sir. The bartender has a rather more extensive selection than my tray.",'apologetic']],
  'handlebar-waiter':[['Lactose intolerant?! In the Milk Kingdom?!','attentive'],['I admire your perseverance, sir. I suggest you visit the Creamery.','apologetic']],
  'martini-waiter':[['The Creamery caters to such dietary requirements, sir. At a considerable premium, naturally.','attentive']],
  'blonde-waitress':[["Aww! Does that mean you can't eat cheese either?",'apologetic'],["Oh, you poor thing! Try asking the bartender. I'm sure he'll have something for you!",'apologetic']],
  'female-waiter':[["Oh, I'm sorry, sir. We only carry ordinary milk, but the Creamery should have something suitable.",'apologetic']],
  'lin-waitress':[["Oh, I'm sorry! I wouldn't want you drinking something that makes you ill.",'apologetic'],['Have you tried asking the bartender?','attentive']]
};
test('waiter lactose topic is Low-only and asking any server immediately consumes it across all six',()=>{
  for(const level of ['Avg','High'])for(const id of ids)assert.equal(find(make(level)(false,id)),undefined);
  for(const selected of ids) {
    const open=make('Low');
    for(const id of ids)assert.ok(find(open(false,id)));
    const topic=find(open(false,selected));assert.equal(topic.playerMood,'thinking');
    let node=topic.next();assert.equal(topic.next(),null,'stale reply does not repeat');
    for(const id of ids)assert.equal(find(open(false,id)),undefined);
    const lines=[];
    for(let i=0;i<8&&!node.replies.some(reply=>reply.conversationExit);i++) {
      assert.equal(node.action,undefined);assert.equal(node.enterAction,undefined);
      lines.push([node.text,node.mood]);
      const next=node.replies[0].next;node=typeof next==='function'?next():next;
    }
    assert.deepEqual(lines,expected[selected]);
    assert.ok(node.replies.some(reply=>reply.label==='Could I have a glass of milk, please?'));
    assert.equal(find(node),undefined);
    assert.ok(find(make('Low')(false,selected)),'new playthrough restores the shared opportunity');
  }
});

test('Lin alienation shortens the reply without changing relationship or unlocking bartender drinks',()=>{
  const open=make('Low');open.endRelationship('alienated');
  const response=find(open(false,'lin-waitress')).next();
  assert.equal(response.text,'Try the Creamery, sir.');assert.equal(response.mood,'attentive');
  assert.equal(open.relationship(),'alienated');
  const bartender=createBartenderConversation({lactoseTolerance:()=> 'Low'}).opening(0);
  assert.ok(bartender.replies.some(reply=>reply.label==="I'm lactose intolerant. What would you recommend?"));
  const order=bartender.replies.find(reply=>reply.label==="I'll have a milk, please.").next;
  assert.equal(order.replies.length,3);
});

test('all added Pip follow-ups are selectable with their supplied moods',()=>{
  for(const [id,text,mood] of [['handlebar-waiter','Unfortunately.','worried'],['martini-waiter','Naturally.','exasperated'],['blonde-waitress','Generally, no.','worried']]) {
    const node=find(make('Low')(false,id)).next();
    assert.equal(node.replies[0].label,text);assert.equal(node.replies[0].playerMood,mood);
  }
});
