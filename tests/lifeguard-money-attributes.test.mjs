import assert from 'node:assert/strict';
import test from 'node:test';
import {lifeguardMoneyReply,lifeguardReplies,lifeguardDialogue} from '../src/lifeguard-dialogue.mjs';

function getOutcome(attributes) {
  const reply=lifeguardMoneyReply(attributes);
  let next=reply.next;
  while(typeof next!=='function') next=next.replies[0].next;
  return next;
}
test('lifeguard money odds cover all Eloquence tiers and combined check supersedes high Eloquence',()=>{
  for(const [eloquence,intelligence,expected] of [
    ['Low','Low',[25,25,50]],['Low','High',[25,25,50]],['Avg','Avg',[50,25,25]],
    ['Avg','High',[50,25,25]],['High','Avg',[75,20,5]],['High','High',[90,10,0]]
  ]) {
    const outcome=getOutcome({eloquence,intelligence}),counts=[0,0,0];
    for(let i=0;i<100;i++) {
      const node=outcome((i+.5)/100);
      const fine=node.replies?.[0]?.next.action==='lifeguardMoneyPenalty';
      counts[node.action==='lifeguardMoneyGift'?0:fine?2:1]++;
      if(eloquence==='High'&&intelligence==='High') {
        assert.equal(node.mood,node.action==='lifeguardMoneyGift'?'sheepish':'deadpan');
        assert.equal(fine,false);
      }
    }
    assert.deepEqual(counts,expected);
    assert.equal(outcome(expected[0]/100).action,undefined,'gift upper bound is exclusive');
  }
});

test('lifeguard money wording and portrait progression preserve Avg and keep one shared consumption key',()=>{
  const low=lifeguardMoneyReply({eloquence:'Low',intelligence:'High'});
  assert.equal(low.label,'Um... have you got any spare tokens?');
  assert.equal(low.playerMood,'worried');
  assert.equal(low.next.text,'What? Why?'); assert.equal(low.next.mood,'thinking');
  assert.equal(low.next.replies[0].label,"Well... I owe the Baron money, and I really don't want to work at the dairy, and... please?");
  assert.equal(low.next.replies[0].playerMood,'worried');
  const average=lifeguardMoneyReply({eloquence:'Avg'});
  assert.equal(average.label,'Can I have some money?'); assert.equal(average.playerMood,'worried');
  assert.equal(average.next.replies[0].label,"If I don't get ₥200, the Baron will send me to the dairy.");
  const high=lifeguardMoneyReply({eloquence:'High'});
  assert.equal(high.label,'Could I trouble you for a few tokens?'); assert.equal(high.playerMood,'happy');
  assert.equal(high.next.replies[0].label,"A few tokens could save me a lifetime of milking cows. A small price to pay for a good deed, wouldn't you agree?");
  assert.equal(high.next.replies[0].playerMood,'attentive');
  const combined=lifeguardMoneyReply({eloquence:'High',intelligence:'High'});
  const first=combined.next.replies[0];
  assert.equal(first.label,"I'm a little short of the ₥200 I need. Do you suppose that wealthy gentleman in the pool might be feeling generous?");
  assert.equal(first.playerMood,'thinking');
  assert.equal(first.next.text,'How would I know? Why are you asking me?');assert.equal(first.next.mood,'frown');
  const second=first.next.replies[0];
  assert.equal(second.label,"Good point. I'll ask him to get out and fetch his wallet.");assert.equal(second.playerMood,'happy');
  assert.equal(second.next.text,"DON'T YOU MILKIN DARE!");assert.equal(second.next.mood,'frown');
  assert.equal(second.next.replies[0].label,'So... a few tokens?');assert.equal(second.next.replies[0].playerMood,'attentive');
  assert.equal(getOutcome({eloquence:'High',intelligence:'High'})(0).text,"Here! ₥3. A small price to pay to keep that man's rump submerged!");
  assert.equal(getOutcome({eloquence:'High',intelligence:'High'})(.9).text,"On second thoughts, you wouldn't want to see his rump any more than I would. MOOOVE IT!");
  for(const choice of [low,average,high,combined]) {
    assert.equal(choice.once,'lifeguardMoneyRequest');assert.equal(choice.consumeOnSelect,true);
  }
  assert.ok(!lifeguardReplies(lifeguardDialogue,{usedReplies:new Set(['lifeguardMoneyRequest'])}).some(reply=>reply.once==='lifeguardMoneyRequest'));
});
