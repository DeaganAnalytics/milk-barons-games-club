import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {mainEntrance, mainEntrancePortrait, entranceOpenings, entranceOutcomes, createEntranceDialogue} from '../src/main-entrance.mjs';
import {HALL_CENTER, NORTH_EDGE, isBlocked, nearestInteraction} from '../src/room.mjs';
import {HALL_ARTWORKS} from '../src/hall-artwork.mjs';
import {createCoinBalance} from '../src/coins.mjs';
import {createHealth} from '../src/health.mjs';
import {dialoguePortraitInventory} from '../src/dialogue.mjs';
const away={x:99999,y:99999};
const midpoint=index=>(entranceOutcomes.slice(0,index).reduce((n,row)=>n+row[0],0)+entranceOutcomes[index][0]/2)/100;
function harness(balance=100){
 let roll=0,calls=0;
 const opening=createEntranceDialogue({random:()=>{calls++;return roll;},balance:()=>balance});
 return {opening,get calls(){return calls;},set roll(value){roll=value;},search(index){const target={...mainEntrance},first=opening(target);roll=midpoint(index);return {target,node:first.replies[0].next()};}};
}

test('entrance search has fourteen outcomes covering all 100 probability slots and 50/25/18/7 categories',()=>{
 assert.equal(entranceOutcomes.length,14);
 assert.equal(entranceOutcomes.reduce((n,row)=>n+row[0],0),100);
 const counts=entranceOutcomes.map(()=>0),categories=[0,0,0,0];
 for(let slot=0;slot<100;slot++){
  const h=harness(),target={...mainEntrance},opening=h.opening(target);
  h.roll=(slot+.5)/100;
  const node=opening.replies[0].next(),index=entranceOutcomes.findIndex(row=>node.text.startsWith(row[1]));
  assert.notEqual(index,-1);counts[index]++;
  const row=entranceOutcomes[index],coins=row[4]??0,hearts=row[5]??0;
  categories[hearts?3:coins<0?2:coins>0?1:0]++;
  assert.equal(node.text,row[1]+(coins?` Coins: ${coins>0?'+':'−'}₥${Math.abs(coins)}.`:'')+(hearts?` Health: −${-hearts} ${hearts===-1?'heart':'hearts'}.`:''));
  assert.deepEqual(node.replies,[{label:row[2],playerMood:row[3],conversationExit:true,next:null}]);
  assert.equal(node.playerMood,row[3]);assert.equal(node.exactPlayerPortrait,true);
  assert.deepEqual(target.entranceResult,{coins,hearts});
  assert.equal(node.enterAction,'searchEntrance');
 }
 assert.deepEqual(counts,entranceOutcomes.map(row=>row[0]));
 assert.deepEqual(categories,[50,25,18,7]);
});

test('four equal-probability entrance openings are independent of the eventual search',()=>{
 const h=harness(),target={...mainEntrance};
 assert.equal(entranceOpenings.length,4);
 for(let i=0;i<4;i++){
  h.roll=(i+.5)/4;
  const opening=h.opening(target);
  assert.equal(h.calls,i+1);
  assert.equal(opening.text,entranceOpenings[i]);
  assert.equal(opening.playerMood,'thinking');
  assert.deepEqual(opening.replies.map(r=>[r.label,r.playerMood]),[['Try the door.','thinking'],['Keep gambling.','thinking']]);
  assert.equal(opening.replies[1].conversationExit,true);assert.equal(opening.replies[1].next,null);
  assert.equal(target.entranceResult,undefined);
 }
});

test('keeping gambling preserves the search and all later interactions use the locked-door reply without another payment',()=>{
 const h=harness(),target={...mainEntrance};
 assert.equal(h.opening(target).replies[1].next,null);
 const first=h.opening(target);h.roll=midpoint(6);
 assert.match(first.replies[0].next().text,/keyhole.*Coins: \+₥1/);
 delete target.entranceResult;
 for(const again of [first.replies[0].next(),h.opening({...mainEntrance})]){
  assert.equal(again.text,'The door remains locked.');
  assert.deepEqual(again.replies,[{label:'Back to gambling, then.',playerMood:'attentive',conversationExit:true,next:null}]);
  assert.equal(again.enterAction,undefined);
  assert.equal(target.entranceResult,undefined);
 }
});

test('the entrance remains physically locked after every outcome and its inspection point is reachable',()=>{
 assert.equal(isBlocked(mainEntrance.x,mainEntrance.y,13,away),false);
 assert.equal(nearestInteraction(mainEntrance,away,null,[],[...HALL_ARTWORKS,mainEntrance]).id,mainEntrance.id);
 for(let index=0;index<entranceOutcomes.length;index++){
  harness().search(index);
  for(const x of [HALL_CENTER.x-50,HALL_CENTER.x,HALL_CENTER.x+50])assert.equal(isBlocked(x,NORTH_EDGE+189,13,away),true);
 }
});

test('entrance losses cap to the available balance and retain the supplied response and portrait',()=>{
 for(const [index,row]of entranceOutcomes.entries()){
  if(!(row[4]<0))continue;
  for(const balance of [0,1,3,100]){
   const {target,node}=harness(balance).search(index),loss=Math.min(balance,-row[4]);
   assert.equal(target.entranceResult.coins,-loss||0);
   assert.ok(node.text.endsWith(`Coins: ${loss?'−':''}₥${loss}.`));
   assert.equal(node.replies[0].label,row[2]);assert.equal(node.playerMood,row[3]);
   if(!balance)assert.match(node.text,/have no tokens to lose/);
   else if(balance<-row[4])assert.ok(node.text.includes(`${loss} ${loss===1?'token':'tokens'}`));
  }
 }
});

test('native coin limits, injuries and a fresh playthrough retain existing behaviour',()=>{
 const coins=createCoinBalance();coins.change(98);
 const {target,node}=harness(coins.count).search(8);
 assert.match(node.text,/Coins: \+₥2\.$/);coins.change(target.entranceResult.coins);
 assert.equal(coins.count,200);assert.equal(coins.outcome,'win');
 const poor=createCoinBalance();poor.change(-99);
 poor.change(harness(poor.count).search(11).target.entranceResult.coins);
 assert.equal(poor.count,0);assert.equal(poor.outcome,'loss');
 const health=createHealth();
 health.change(harness().search(12).target.entranceResult.hearts);
 assert.equal(health.hearts,2.5);
 health.change(harness().search(13).target.entranceResult.hearts);
 assert.equal(health.hearts,1.5);
 const first=harness();first.search(0);
 assert.equal(first.opening({...mainEntrance}).text,'The door remains locked.');
 assert.equal(harness().opening({...mainEntrance}).replies[0].label,'Try the door.');
});

test('the entrance uses one static portrait, with a lightweight image asset',()=>{
 const {catalogue}=dialoguePortraitInventory(),portraits=catalogue.filter(p=>p.character===mainEntrance.id);
 assert.equal(portraits.length,1);assert.equal(portraits[0].asset,mainEntrancePortrait.href);
 assert.ok(statSync(mainEntrancePortrait).size<100000);
});
