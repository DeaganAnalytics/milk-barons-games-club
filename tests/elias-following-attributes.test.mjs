import assert from 'node:assert/strict';
import test from 'node:test';
import {characterAttributes} from '../src/attributes.mjs';
import {eliasFollowingConversation,eliasConversation} from '../src/elias.mjs';
const expected = {
  Low:[1500,1500,1500,1500,50,150,500,2750,550],
  Avg:[2075,2075,2075,2075,100,500,500,500,100],
  High:[1500,1500,1500,1500,550,2750,500,150,50]
};
const texts=['Da.','Da!','Yes!','Of course, Master Pip!','Very astute. Have ten coins.','Very astute. Have a coin.','No.','No silly questions! A one-coin fine!','Silly question tax. Ten coins!'];
const request=()=>eliasFollowingConversation.replies.find(reply=>reply.label==='Are you following me?');

test('Elias following outcomes match all exact Keen Senses probabilities at basis-point resolution',()=>{
  const saved={...characterAttributes};
  try {
    for(const keenSenses of ['Low','Avg','High']) {
      characterAttributes.keenSenses=keenSenses;
      const counts=texts.map(()=>0);
      for(let i=0;i<10000;i++)counts[texts.indexOf(request().next((i+.5)/10000).text)]++;
      assert.deepEqual(counts,expected[keenSenses]);
    }
  }finally{Object.assign(characterAttributes,saved);}
});

test('following variants preserve outcome dialogue, portraits, actions, hypnosis and shared restrictions',()=>{
  const saved={...characterAttributes};
  try {
    const baseline=[];
    characterAttributes.keenSenses='Avg';
    let weight=0;
    for(const probability of expected.Avg) {
      baseline.push(request().next((weight+probability/2)/10000));weight+=probability;
    }
    for(const keenSenses of ['Low','Avg','High'])for(const intelligence of ['Low','High'])for(const eloquence of ['Low','High']) {
      Object.assign(characterAttributes,{keenSenses,intelligence,eloquence});
      let cumulative=0;
      expected[keenSenses].forEach((probability,index)=>{
        const node=request().next((cumulative+probability/2)/10000);
        assert.equal(node.text,baseline[index].text);assert.equal(node.mood,baseline[index].mood);assert.equal(node.action,baseline[index].action);
        if(index===4||index===5)assert.equal(node.replies[0].next.action,index===4?'eliasFollowingTenReward':'eliasFollowingOneReward');
        if(index===6) {
          assert.equal(node.replies[0].next.text,'No!');
          const hypnosis=node.replies[1].next;
          assert.equal(hypnosis.text,"No. I'm not.");assert.equal(hypnosis.enterAction,'eliasFollowingHypnosis');
          assert.equal(hypnosis.replies[0].next.action,'eliasFollowingGarlic');
        }
        cumulative+=probability;
      });
    }
    assert.equal(eliasConversation.replies.some(reply=>reply.label==='Are you following me?'),false);
    assert.equal(request().once,'Elias: Are you following me?');assert.equal(request().consumeOnSelect,true);
  }finally{Object.assign(characterAttributes,saved);}
});
