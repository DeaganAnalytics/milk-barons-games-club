import test from 'node:test';
import assert from 'node:assert/strict';
import {createArtworkDialogue, artworkOpenings, artworkOutcomes} from '../src/artwork-dialogue.mjs';
import {HALL_ARTWORKS} from '../src/hall-artwork.mjs';
import {createCoinBalance} from '../src/coins.mjs';
import {createHealth} from '../src/health.mjs';

const targets = kind => HALL_ARTWORKS.filter(a => a.kind === kind).map(a => ({...a}));
const midpoint = (kind,index) => (artworkOutcomes[kind].slice(0,index).reduce((n,row) => n+row[0],0)+artworkOutcomes[kind][index][0]/2)/100;
function harness(balance=100) {
  let roll=0,calls=0;
  const opening=createArtworkDialogue({random:()=>{calls++;return roll;},balance:()=>balance});
  return {opening,get calls(){return calls;},set roll(value){roll=value;},search(target,index){const first=opening(target);roll=midpoint(target.kind,index);return first.replies[0].next();}};
}

for(const kind of ['banner','tapestry']) {
  test(`${kind}: all 100 probability slots preserve 50/25/18/7 categories and all exact response portraits`,()=>{
    const rows=artworkOutcomes[kind],counts=rows.map(()=>0),categories=[0,0,0,0];
    assert.equal(rows.length,kind==='banner'?14:16);
    assert.equal(rows.reduce((n,row)=>n+row[0],0),100);
    for(let slot=0;slot<100;slot++) {
      const h=harness(),target=targets(kind)[0],first=h.opening(target);
      h.roll=(slot+.5)/100;
      const node=first.replies[0].next(),index=rows.findIndex(row=>node.text.startsWith(row[1]));
      assert.notEqual(index,-1);
      counts[index]++;
      const row=rows[index],coins=row[4]??0,hearts=row[5]??0;
      categories[hearts?3:coins<0?2:coins>0?1:0]++;
      assert.equal(node.text,row[1]+(coins?` Coins: ${coins>0?'+':'−'}₥${Math.abs(coins)}.`:'')+(hearts?` Health: −${-hearts} ${hearts===-1?'heart':'hearts'}.`:''));
      assert.equal(node.playerMood,row[3]);
      assert.equal(node.exactPlayerPortrait,true);
      assert.deepEqual(node.replies,[{label:row[2],playerMood:row[3],conversationExit:true,next:null}]);
      assert.deepEqual(target.artworkResult,{coins,hearts});
      assert.equal(node.enterAction,'searchArtwork');
    }
    assert.deepEqual(counts,rows.map(row=>row[0]));
    assert.deepEqual(categories,[50,25,18,7]);
    assert.equal(rows.reduce((n,row)=>n+row[0]*(row[4]??0)/100,0).toFixed(2),kind==='banner'?'0.75':'1.50');
    assert.equal(rows.reduce((n,row)=>n+row[0]*(row[5]??0)/100,0),-.045);
  });

  test(`${kind}: each opening is equally weighted and consumes no search roll`,()=>{
    const h=harness(),target=targets(kind)[0];
    assert.equal(artworkOpenings[kind].length,4);
    for(let i=0;i<4;i++) {
      h.roll=(i+.5)/4;
      const node=h.opening(target);
      assert.equal(h.calls,i+1);
      assert.equal(node.text,artworkOpenings[kind][i]);
      assert.equal(node.playerMood,'thinking');
      assert.equal(node.replies[0].label,kind==='banner'?'Have a look behind it.':'Examine it more closely.');
      assert.equal(node.replies[1].label,'Leave it alone.');
      assert.equal(node.replies[1].next,null);
      assert.equal(node.replies[1].conversationExit,true);
      assert.equal(target.artworkResult,undefined);
    }
  });
}

test('four decorations search independently once, and stale or repeat visits cannot pay again',()=>{
  const h=harness();
  for(const art of HALL_ARTWORKS) {
    const target={...art},opening=h.opening(target);
    h.roll=.001;
    const result=opening.replies[0].next();
    assert.ok(result.enterAction);
    delete target.artworkResult;
    for(const again of [opening.replies[0].next(),h.opening({...target})]) {
      assert.equal(again.text,art.kind==='banner'?"You've already looked behind this banner.":"You've already examined this tapestry.");
      assert.deepEqual(again.replies,[{label:'Moving on.',playerMood:'attentive',conversationExit:true,next:null}]);
      assert.equal(again.enterAction,undefined);
      assert.equal(target.artworkResult,undefined);
    }
  }
});

test('each explicit unique discovery transfers its whole probability to its own standard nothing outcome',()=>{
  for(const kind of ['banner','tapestry']) for(const [index,row] of artworkOutcomes[kind].entries()) {
    if(!row[6])continue;
    const h=harness(),[first,second]=targets(kind);
    assert.equal(h.search(first,index).text,row[1]);
    assert.equal(h.search(second,index).text,artworkOutcomes[kind][0][1]);
    assert.equal(harness().search(targets(kind)[0],index).text,row[1],'fresh playthrough resets this discovery');
  }
});

test('neutral outcomes without unique keys can repeat on both decorations',()=>{
  for(const kind of ['banner','tapestry'])for(const [index,row] of artworkOutcomes[kind].entries()) {
    if(row[6]||row[4]||row[5])continue;
    const h=harness();
    for(const target of targets(kind))assert.equal(h.search(target,index).text,row[1]);
  }
});

test('token losses and narration reflect the actual balance, including zero, without changing Pip responses',()=>{
  for(const kind of ['banner','tapestry'])for(const [index,row] of artworkOutcomes[kind].entries()) {
    if(!(row[4]<0))continue;
    for(const balance of [0,1,3,100]) {
      const h=harness(balance),target=targets(kind)[0],node=h.search(target,index),loss=Math.min(balance,-row[4]);
      assert.equal(target.artworkResult.coins,-loss||0);
      assert.ok(node.text.endsWith(`Coins: ${loss?'−':''}₥${loss}.`));
      assert.equal(node.replies[0].label,row[2]);
      if(balance===0)assert.match(node.text,/have no tokens to drop/);
      else if(balance< -row[4])assert.ok(node.text.includes(`${loss} ${loss===1?'token':'tokens'}`));
    }
  }
});

test('gains cap at the existing win threshold, injuries use native health, and fresh games reset all discoveries',()=>{
  const coins=createCoinBalance();coins.change(98);
  const h=harness(coins.count),target=targets('tapestry')[0],node=h.search(target,10);
  assert.match(node.text,/Coins: \+₥2\.$/);
  coins.change(target.artworkResult.coins);
  assert.equal(coins.count,200);assert.equal(coins.outcome,'win');
  const health=createHealth();
  for(const kind of ['banner','tapestry']) {
    const f=harness();
    for(const [index,t]of targets(kind).entries()){
      f.search(t,artworkOutcomes[kind].length-2+index);
      health.change(t.artworkResult.hearts);
    }
  }
  assert.equal(health.hearts,0);
  const first=harness(),fresh=harness();
  first.search(targets('banner')[0],1);
  assert.match(fresh.search(targets('banner')[0],1).text,/Rarat was here/);
  assert.match(fresh.opening(targets('banner')[1]).replies[0].label,/Have a look/);
});


test('Rarat, Brians list and emergency garlic are unique alongside the approved note and insurance',()=>{
  const keys=Object.values(artworkOutcomes).flat().map(row=>row[6]).filter(Boolean).sort();
  assert.deepEqual(keys,['brian-list','emergency-garlic','insurance','rarat','red-note']);
  for(const [kind,index] of [['banner',1],['banner',4],['tapestry',6]]) {
    const h=harness(),[first,second]=targets(kind);
    assert.equal(h.search(first,index).text,artworkOutcomes[kind][index][1]);
    assert.equal(h.search(second,index).text,artworkOutcomes[kind][0][1]);
  }
});
