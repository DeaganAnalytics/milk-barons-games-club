import assert from 'node:assert/strict';
import test from 'node:test';
import {baronMoneyReply} from '../src/baron-dialogue.mjs';

test('Baron money requests use exact Eloquence and existing Curdist wording with registered Pip moods', () => {
  for (const communist of [false,true]) {
    const low=baronMoneyReply({eloquence:'Low',communist});
    assert.equal(low.label,"Um... you're really rich, aren't you? Could I maybe have some of your money?");
    assert.equal(low.playerMood,'worried');
    const average=baronMoneyReply({eloquence:'Avg',communist});
    assert.equal(average.label,'Can I have some money?');
    assert.equal(average.playerMood,'attentive');
    const high=baronMoneyReply({eloquence:'High',communist});
    assert.equal(high.label,"I'd ask for a few tokens, but I fear such a trivial sum would be beneath your consideration.");
    assert.equal(high.playerMood,'happy');
    assert.equal(high.expressesDisposition,undefined);
  }
});

test('Baron gift and fine odds follow Eloquence with the existing actions and portraits', () => {
  for (const [eloquence, percent] of [['Low',25],['Avg',50],['High',75]]) for (const communist of [false,true]) {
    let gifts=0, selected=0;
    for(let slot=0;slot<100;slot++) {
      const choice=baronMoneyReply({eloquence,communist,onSelect:()=>selected++,random:()=>(slot+.5)/100});
      assert.equal(selected,slot,'opening the menu does not consume the request');
      const outcome=choice.next();
      if(outcome.action==='baronMoneyGift') {
        gifts++;
        assert.equal(outcome.mood,'laughing');
        assert.equal(outcome.text,'Of course, my boy! What is money to a man of my extraordinary wealth?!');
      } else {
        const fine = eloquence === 'High' ? outcome.replies[0].next : outcome;
        assert.equal(fine.action,'baronMoneyPenalty');
        if (eloquence === 'High') {
          assert.equal(outcome.text,'Quite right, my boy! Such trivial sums are beneath my consideration.');
          assert.equal(outcome.mood,'laughing');
          assert.equal(outcome.mustContinue,true);
          assert.equal(outcome.action,undefined);
          assert.equal(fine.text,'ELIAS! FINE HIM ₥25!');
          assert.equal(fine.mood,'displeased');
          continue;
        }
        assert.equal(outcome.mood,'displeased');
        assert.equal(outcome.text,`I SMELL A ${communist?'CURDIST':'COMMUNIST'}! Perhaps a small financial penalty will teach you the virtues of capitalism!`);
      }
    }
    assert.equal(gifts,percent);
    assert.equal(selected,100);
    const boundary=baronMoneyReply({eloquence,random:()=>percent/100}).next();
    assert.equal((eloquence==='High'?boundary.replies[0].next:boundary).action,'baronMoneyPenalty');
  }
});
