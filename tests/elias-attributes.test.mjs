import test from 'node:test';
import assert from 'node:assert/strict';
import {characterAttributes} from '../src/attributes.mjs';
import {eliasWelcome, eliasPortraits} from '../src/elias.mjs';

function sections() {
  const sections = [];
  let node = eliasWelcome;
  for (let i=0;i<30;i++) {
    if (node.randomizeWelcomeChoices) sections.push(node);
    if (node.text === 'Now, Master Pip, do you have any questions?') return [...sections,node];
    node=node.replies[0].next;
  }
  throw Error('Opening did not reach question menu');
}
const find=(node,label)=>node.replies.find(reply=>reply.label===label);
function withAttributes(values, run) {
  const before={...characterAttributes};
  Object.assign(characterAttributes, values);
  try {run();} finally {Object.assign(characterAttributes,before);}
}

test('opening attributes resolve after module loading and preserve Avg choices', () => {
  for (const eloquence of ['Low','Avg','High']) withAttributes({eloquence},()=>{
    const label="I've heard much about this establishment, but the descriptions hardly do it justice.";
    assert.equal(Boolean(find(eliasWelcome,label)),eloquence==='High');
    assert.equal(Boolean(find(eliasWelcome,'Lovely establishment.')),eloquence!=='High');
    if (eloquence==='High') {
      const reply=find(eliasWelcome,label);
      assert.equal(reply.playerMood,'happy'); assert.equal(reply.next.mood,'laugh');
    }
  });
});

test('Intelligence opening branches converge without fees and preserve ideological gating',()=>{
  for(const intelligence of ['Low','Avg','High']) withAttributes({intelligence},()=>{
    const [greeting,activism,debt,game,investment,servitude]=sections();
    assert.equal(Boolean(find(activism,"I take it the Baron isn't particularly interested in my academic achievements?")),intelligence==='High');
    const itemised=find(debt,'May I see an itemised account of the damages?');
    assert.equal(Boolean(itemised),intelligence==='High');
    if(itemised) {
      assert.equal(itemised.next.mood,'reading-figures');
      assert.equal(itemised.next.replies[0].label,'Never mind.');
      assert.equal(itemised.next.replies[0].next.replies[0].next,game);
    }
    assert.equal(Boolean(find(servitude,'So the Baron either doubles his investment or acquires another worker?')),intelligence==='High');
    assert.equal(Boolean(find(servitude,'And if I lose half of it, I only have to work half as long at the dairy?')),intelligence==='Low');
    assert.equal(activism.replies.at(-1).expressesDisposition,'communist');
    assert.equal(debt.replies.at(-1).requiresDisposition,'communist');
    assert.equal(servitude.replies.at(-1).requiresDisposition,'communist');
  });
});

test('servitude lactose and Might options are independent and preserve separate NPC screens',()=>{
  for(const might of ['Low','Avg','High']) for(const lactoseTolerance of ['Low','Avg','High']) {
    withAttributes({might,lactoseTolerance},()=>{
      const servitude=sections()[5];
      const low=find(servitude,"I'm not particularly suited to manual labour.");
      const high=find(servitude,"What makes you think I'd go willingly?");
      assert.equal(Boolean(low),might==='Low');assert.equal(Boolean(high),might==='High');
      if(high) {
        assert.equal(high.playerMood,'attentive'); assert.equal(high.next.mood,'thinking');
        assert.equal(high.next.replies[0].label,'Continue');
        assert.equal(high.next.replies[0].next.text,'Zat is vhy our security personnel are armed.');
      }
      const lactose=find(servitude,"But I'm lactose intolerant!");
      assert.equal(Boolean(lactose),lactoseTolerance==='Low');
      if(lactose) {
        assert.equal(lactose.playerMood,'alarmed');
        assert.equal(lactose.next.replies[0].label,'Oh, phew!');
        assert.equal(lactose.next.replies[0].playerMood,'happy');
        assert.ok(lactose.next.replies[0].next.text.startsWith('Consider it'));
      }
    });
  }
});

test('arrival options follow all nine Intelligence/Keen Senses combinations and share one-time consumption',()=>{
  for(const intelligence of ['Low','Avg','High']) for(const keenSenses of ['Low','Avg','High']) {
    withAttributes({intelligence,keenSenses},()=>{
      const menu=sections().at(-1);
      const arrival=find(menu,'How did I get here?');
      assert.equal(arrival.consumeOnSelect,true);assert.ok(arrival.once);
      const options=arrival.next.replies;
      const has=label=>options.some(reply=>reply.label===label);
      assert.equal(has('I distinctly recall seeing bats...'),intelligence!=='Low'&&keenSenses!=='Low');
      assert.equal(has("I saw a strange woman... with a cow's skull upon her head."),intelligence!=='Low'&&keenSenses!=='Low');
      assert.equal(has('Did someone hit me over the head?'),intelligence==='Low');
      assert.equal(has("It's all a bit of a blur."),keenSenses==='Low');
      assert.ok(has("You just had someone pull a bag over my head, didn't you?"));
      for(const option of options) {
        assert.ok(eliasPortraits.includes(option.next.mood));
        assert.equal(option.next.action,undefined);assert.equal(option.next.enterAction,undefined);
        assert.equal(option.next.replies[0].next,menu);
      }
    });
  }
});
