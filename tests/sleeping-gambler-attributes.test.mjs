import assert from 'node:assert/strict';
import test from 'node:test';
import {createSleepingGambler, sleepingGamblerDialogue} from '../src/sleeping-gambler.mjs';

test('Keen Senses sets consistent sleeping gambler narration and rewards independently of Dexterity', () => {
  for (const [keenSenses, amount, text] of [
    ['Low',5,"You notice a few milk tokens in the sleeping man's payout tray."],
    ['Avg',10,'You notice the sleeping man has milk tokens in the payout tray.'],
    ['High',20,'You notice milk tokens in the payout tray, including several partially concealed beneath its rim.']
  ]) {
    const gambler = createSleepingGambler({attributes:()=>({keenSenses,dexterity:'High'}),random:()=>.99999});
    const opening = sleepingGamblerDialogue(gambler);
    assert.equal(opening.text,text);
    assert.equal(opening.replies.at(-1).label,'Leave him alone');
    assert.equal(opening.replies.at(-1).conversationExit,true);
    assert.equal(opening.replies[0].next.text,'What?!');
    assert.equal(gambler.hasTokens,true);
    assert.equal(opening.replies[1].next().exitAction,'stealSleepingGamblerTokens');
    assert.equal(gambler.tokenReward,amount);
    assert.equal(gambler.takeTokens(false,0),true);
    assert.equal(gambler.takeTokens(false,1),false);
    assert.equal(opening.replies[1].next(),null);
    assert.equal(sleepingGamblerDialogue(gambler).text,'The man is fast asleep.');
  }
});

test('Dexterity success rates use exact strict probability boundaries and cannot reroll', () => {
  for (const [dexterity, expected] of [['Low',60],['Avg',90],['High',100]]) {
    let successes = 0;
    for (let slot=0;slot<100;slot++) {
      let calls=0;
      const gambler=createSleepingGambler({attributes:()=>({dexterity}),random:()=>{calls++;return(slot+.5)/100;}});
      successes += Number(gambler.attemptTheft());
      assert.equal(gambler.attemptTheft(),null);
      assert.equal(calls,1);
    }
    assert.equal(successes,expected);
    if(expected<100) {
      const gambler=createSleepingGambler({attributes:()=>({dexterity}),random:()=>expected/100});
      assert.equal(gambler.attemptTheft(),false);
    }
  }
});

test('failure presents the exact NPC sequence and selectable Pip responses without a reward', () => {
  const gambler=createSleepingGambler({attributes:()=>({dexterity:'Low',keenSenses:'High'}),random:()=>.99});
  const opening=sleepingGamblerDialogue(gambler);
  const failure=opening.replies[1].next();
  assert.equal(failure.speaker,'Narrator');
  assert.equal(failure.text,'You clumsily knock several tokens against the payout tray.');
  assert.equal(failure.enterAction,'failSleepingGamblerTheft');
  assert.equal(gambler.tokenReward,0);
  const awake=failure.replies[0].next;
  assert.equal(awake.text,'WHAT?!'); assert.equal(awake.mood,'awake');
  const morning=awake.replies[0];
  assert.equal(morning.label,'Good morning!'); assert.equal(morning.playerMood,'alarmed');
  assert.equal(morning.next.text,'GET YOUR HANDS OFF MY WINNINGS!'); assert.equal(morning.next.mood,'protective');
  const farewell=morning.next.replies[0];
  assert.equal(farewell.label,'Congratulations, by the way.'); assert.equal(farewell.playerMood,'worried'); assert.equal(farewell.next,null);
  assert.equal(gambler.takeTokens(true,0),true);
  assert.equal(gambler.takeTokens(true,1),false);
  assert.equal(opening.replies[1].next(),null);
  assert.equal(sleepingGamblerDialogue(gambler).replies.length,1);
});
