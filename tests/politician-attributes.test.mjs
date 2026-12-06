import assert from 'node:assert/strict';
import test from 'node:test';
import {createPoliticianConversation,politicianAssaultDamage,politicianMoods} from '../src/politician-dialogue.mjs';
const step=(node,index=0)=>typeof node.replies[index].next==='function'?node.replies[index].next():node.replies[index].next;
function setup(attributes,roll=.99,curdist=false) {
  let threats=0,populism=0,randomCalls=0;
  const open=createPoliticianConversation(()=>0,()=>{randomCalls++;return roll;},{attributes:()=>attributes,communist:()=>curdist,onThreat:()=>threats++,onPopulistChoice:()=>populism++});
  let menu=open();for(let i=0;i<6;i++)menu=step(menu);
  const request=menu.replies.find(reply=>reply.label==='Can I have some money?');
  assert.ok(request);
  assert.equal(request.next.text,'What? No!');assert.equal(request.next.mood,'irritated');
  return {open,request,get threats(){return threats;},get populism(){return populism;},get randomCalls(){return randomCalls;}};
}
function trace(node) {
  const nodes=[];
  for(let i=0;node&&i<30;i++) {
    nodes.push(node);
    if(!node.replies?.length||node.replies.some(reply=>reply.label==="I'll leave you to it."))return nodes;
    node=step(node);
  }
  assert.fail('Dialogue did not finish');
}
const action=nodes=>nodes.some(node=>node.action==='politicianBribe');
const hostile=h=>assert.equal(h.open().text,'Go away. We have nothing more to discuss.');

test('politician blackmail uses every Eloquence/Intelligence success rate independently of Might',()=>{
  for(const eloquence of ['Low','Avg','High'])for(const intelligence of ['Low','Avg','High'])for(const might of ['Low','Avg','High']) {
    const expected=eloquence==='Low'?25:eloquence==='Avg'?50:intelligence==='High'?90:75;
    let successes=0;
    for(let slot=0;slot<100;slot++) {
      const h=setup({eloquence,intelligence,might},(slot+.5)/100);
      const option=h.request.next.replies[1];
      const nodes=trace(option.next());
      successes+=Number(action(nodes));
      assert.equal(h.threats,1);assert.equal(h.populism,0);assert.equal(h.randomCalls,1);
      assert.equal(option.next(),null,'stale path cannot charge or reroll');
      assert.equal(h.threats,1);assert.equal(h.randomCalls,1);
      hostile(h);
      if(!action(nodes)) {
        assert.equal(nodes.filter(node=>node.enterAction==='politicianHit').length,1);
        assert.equal(nodes.filter(node=>node.text==='Away from me, peasant!').length,1);
        assert.equal(nodes.some(node=>node.text==='OW! MY HAND!'),might==='High');
      }
      nodes.filter(node=>node.mood).forEach(node=>assert.ok(politicianMoods.includes(node.mood)));
    }
    assert.equal(successes,expected,`${eloquence}/${intelligence}/${might}`);
  }
});

test('intimidation is absent at Avg Might and uses Intelligence odds only at High Might',()=>{
  for(const eloquence of ['Low','Avg','High'])for(const intelligence of ['Low','Avg','High']) {
    const normal=setup({eloquence,intelligence,might:'Avg'});
    assert.equal(normal.request.next.replies.length,3);
    const low=setup({eloquence,intelligence,might:'Low'},0);
    const failure=trace(step(low.request.next,2));
    assert.equal(action(failure),false);assert.equal(low.randomCalls,0);assert.equal(low.threats,1);
    assert.equal(failure.at(-1).direction,'The politician hits Pip.');assert.equal(failure.at(-1).enterAction,'politicianHit');
    hostile(low);
    let successes=0;
    for(let i=0;i<100;i++) {
      const h=setup({eloquence,intelligence,might:'High'},(i+.5)/100);
      const nodes=trace(step(h.request.next,2));
      successes+=Number(action(nodes));
      assert.equal(h.threats,1);assert.equal(h.randomCalls,1);hostile(h);
      if(!action(nodes)) {
        assert.deepEqual(nodes.map(node=>node.text),intelligence==='High'
          ? ["That's not how taxation works!",'Away from me, peasant!','OW! MY HAND!','GET AWAY FROM ME!']
          : ['Away from me, peasant!','OW! MY HAND!','GET AWAY FROM ME!']);
        assert.equal(nodes.filter(node=>node.enterAction==='politicianHit').length,1);
      }
    }
    assert.equal(successes,{Low:60,Avg:75,High:90}[intelligence]);
  }
  assert.equal(politicianAssaultDamage('Low'),1);assert.equal(politicianAssaultDamage('Avg'),.5);assert.equal(politicianAssaultDamage('High'),0);
});

test('ideological paths are exclusive, count populism once, leave unrelated topics and exhaust all alternatives immediately',()=>{
  for(const curdist of [false,true]) {
    const h=setup({might:'High',eloquence:'High',intelligence:'High'},0,curdist);
    const alternatives=h.request.next.replies;
    const ideological=alternatives.at(-1);
    assert.equal(ideological.label,curdist
      ? 'That money belongs to the workers! It should be redistributed amongst the peasants!'
      : 'Hardworking stickmen can barely afford to put milk on the table, and here you are gambling away their taxes!');
    const response=ideological.next();
    assert.equal(h.populism,curdist?0:1);assert.equal(h.threats,0);assert.equal(h.randomCalls,0);
    assert.ok(!h.open().replies.some(reply=>reply.label==='Can I have some money?'));
    for(const option of alternatives)assert.equal(option.next(),null);
    const nodes=trace(response);
    assert.ok(nodes.every(node=>!node.action&&!node.enterAction));
    assert.equal(h.populism,curdist?0:1);
    assert.ok(h.open().replies.some(reply=>reply.label==='How long have you been here?'));
    assert.notEqual(h.open().text,'Go away. We have nothing more to discuss.');
  }
});

test('backing down consumes the same money opportunity without costs or hostility',()=>{
  const h=setup({might:'High'});
  const choices=h.request.next.replies;
  assert.equal(choices[0].label,'Oh, okay.');assert.equal(choices[0].playerMood,'sorry');
  step(h.request.next);
  assert.equal(h.threats,0);assert.equal(h.populism,0);assert.equal(h.randomCalls,0);
  for(const choice of choices)assert.equal(choice.next(),null);
  assert.ok(!h.open().replies.some(reply=>reply.label==='Can I have some money?'));
});
