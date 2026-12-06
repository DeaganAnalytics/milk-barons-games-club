import assert from 'node:assert/strict';
import test from 'node:test';
import {createBartenderConversation,purchaseBartenderDrink,bartenderOrders} from '../src/bartender-dialogue.mjs';
import {createCoinBalance} from '../src/coins.mjs';
import {createHealth} from '../src/health.mjs';
const topic="I'm lactose intolerant. What would you recommend?";
const order=menu=>menu.replies.find(reply=>reply.label==="I'll have a milk, please.").next;
function unlock(conversation) {
  let node=conversation.opening(0).replies.find(reply=>reply.label===topic).next;
  for(let i=0;i<2;i++)node=node.replies[0].next;
  const finish=node.replies[0].next;
  return {menu:finish(),finish};
}

test('Low Lactose Tolerance unlocks non-dairy ordering only after completing the one-time conversation',()=>{
  for(const level of ['Low','Avg','High']) {
    const c=createBartenderConversation({lactoseTolerance:()=>level});
    assert.equal(c.opening(0).replies.some(reply=>reply.label===topic),level==='Low');
    assert.equal(order(c.opening(0)).replies.length,3);
  }
  const c=createBartenderConversation({lactoseTolerance:()=> 'Low'});
  const reply=c.opening(0).replies.find(reply=>reply.label===topic);
  assert.equal(reply.playerMood,'worried');
  assert.equal(reply.next.text,'Emigration, sir.');assert.equal(reply.next.mood,'deadpan');
  const second=reply.next.replies[0];
  assert.equal(second.label,'I was hoping for something a little less drastic.');assert.equal(second.playerMood,'exasperated');
  assert.equal(second.next.text,'Soy or almond milk, perhaps?');assert.equal(second.next.mood,'thinking');
  const third=second.next.replies[0];
  assert.equal(third.label,'That sounds more promising.');assert.equal(third.playerMood,'happy');
  assert.equal(third.next.text,'Rather more expensive, naturally. We have considerably more cows than soybeans, sir.');assert.equal(third.next.mood,'amused');
  assert.ok(c.opening(2).replies.some(reply=>reply.label===topic));
  const {menu,finish}=unlock(c);
  assert.ok(!menu.replies.some(reply=>reply.label===topic));
  assert.deepEqual(order(menu).replies.slice(-2).map(reply=>reply.label),['A glass of soy milk, please.','A glass of almond milk, please.']);
  finish();finish();
  assert.equal(order(c.opening(9)).replies.length,5);
  assert.equal(order(createBartenderConversation({lactoseTolerance:()=> 'Low'}).opening(0)).replies.length,3,'fresh playthrough resets unlock');
});

test('new drinks use the shared order menu in the tipping confrontation and enforce affordability',()=>{
  let balance=5;
  const c=createBartenderConversation({lactoseTolerance:()=> 'Low',balance:()=>balance});
  const menu=unlock(c).menu;
  const alternatives=order(menu).replies.slice(-2);
  const tippingOptions=c.exit.replies[0].next.replies[0].next.replies[0].next.replies;
  assert.equal(tippingOptions[1].next.replies[0].next,order(menu));
  assert.equal(alternatives[0].next.text,'Certainly, sir. One of our less popular beverages.');
  assert.equal(alternatives[0].next.mood,'deadpan');
  assert.equal(alternatives[1].next.text,'An excellent choice, sir. Particularly popular amongst the lactose-intolerant aristocracy.');
  assert.equal(alternatives[1].next.mood,'polite');
  for(const [index,cost] of [6,12].entries()) {
    assert.equal(alternatives[index].playerMood,'attentive');
    assert.equal(alternatives[index].next.enterAction,'bartenderDrink');
    balance=cost-1;assert.equal(alternatives[index].canSelect(),false);
    balance=cost;assert.equal(alternatives[index].canSelect(),true);
    assert.equal(alternatives[index].next.replies[0].next,menu);
  }
  assert.ok(c.opening(0).replies.some(reply=>reply.label==='What kind of milk?'));
  assert.equal(c.opening(0,true).replies.find(reply=>reply.once==='bartenderMoneyRequest').next.text,'Absolutely not, sir. I am not a Curdist.');
});

test('non-dairy purchases deduct exact prices, heal with the existing cap, repeat and reject incomplete payment',()=>{
  for(const [kind,cost,recovery] of [['soy',6,.5],['almond',12,1]]) {
    const coins=createCoinBalance(),health=createHealth();health.change(-2);
    assert.equal(purchaseBartenderDrink(kind,coins,health),true);
    assert.equal(coins.count,100-cost);assert.equal(health.hearts,1+recovery);
    assert.equal(purchaseBartenderDrink(kind,coins,health),true);
    assert.equal(coins.count,100-cost*2);assert.equal(health.hearts,Math.min(3,1+recovery*2));
    health.set(2.5);purchaseBartenderDrink(kind,coins,health);assert.equal(health.hearts,3);
    const poor=createCoinBalance();poor.change(-(100-cost+1));const injured=createHealth();injured.change(-1);
    assert.equal(purchaseBartenderDrink(kind,poor,injured),false);
    assert.equal(poor.count,cost-1);assert.equal(injured.hearts,2);
  }
  assert.deepEqual(bartenderOrders.whole,['A glass of whole milk.',-3,.5]);
  assert.deepEqual(bartenderOrders.cocktail,['The Piña Cow-lada lives up to the warning.',-5,-.5]);
  assert.deepEqual(bartenderOrders.ocean,['That ocean milk goes down like low tide.',-1,-1]);
});
