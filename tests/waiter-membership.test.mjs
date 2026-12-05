import assert from 'node:assert/strict';
import test from 'node:test';
import {createWaiterConversation} from '../src/waiter-dialogue.mjs';

const servers = ['lin-waitress', 'blonde-waitress', 'female-waiter', 'male-waiter',
  'handlebar-waiter', 'martini-waiter'];
const topic = menu => menu.replies.find(reply => reply.label === 'Do all guests pay for milk?');

test('each server can consume the shared membership topic for the entire playthrough', () => {
  for (const selected of servers) {
    const open = createWaiterConversation(() => 0);
    for (const id of servers) {
      assert.equal(topic(open(true, id)), undefined, `${id} is busy`);
      assert.ok(topic(open(false, id)), `${id} offers membership information without a purchase`);
    }
    const choice = topic(open(false, selected));
    assert.equal(choice.playerMood, 'thinking');
    let beat = choice.next();
    for (const id of servers) {
      assert.equal(topic(open(false, id)), undefined, `${selected} consumed the topic for ${id}`);
    }
    for (let index = 0; index < 7; index++) {
      assert.equal(beat.speaker, index % 2 ? 'Pip' : undefined);
      assert.equal(beat.enterAction, undefined);
      assert.equal(beat.action, undefined);
      if (index < 6) {
        assert.deepEqual(beat.replies.map(reply => reply.label), ['Continue']);
        beat = beat.replies[0].next;
      }
    }
    assert.equal(beat.replies.length, 2);
    for (const branch of beat.replies) {
      assert.ok(branch.label !== 'Continue');
      let next = branch.next;
      while (typeof next !== 'function') {
        assert.ok(next);
        assert.equal(next.action, undefined);
        assert.equal(next.enterAction, undefined);
        assert.equal(next.replies.length, 1);
        next = next.replies[0].next;
      }
      const returned = next();
      assert.ok(returned.replies.some(reply => reply.label === "I'll leave you to it."));
      assert.equal(topic(returned), undefined);
    }
  }
});

test('waiter farewell uses the standard conversation exit styling', () => {
  const open = createWaiterConversation(() => 0);
  const goodbye = open(false, 'lin-waitress').replies.find(reply => reply.label === "I'll leave you to it.");
  assert.equal(goodbye.conversationExit, true);
});

test('bartender retains Curdist wording after returning through a topic', async () => {
  const {bartenderOpening} = await import('../src/bartender-dialogue.mjs');
  const opening = bartenderOpening(0, true);
  const refusal = opening.replies.find(reply => reply.label === 'Do you have anything non-milk-related?').next;
  const returned = refusal.replies[0].next;
  assert.equal(returned.replies.find(reply => reply.label === 'Can I have some money?').next.text,
    'Absolutely not, sir. I am not a Curdist.');
});

test('Creamery guard rifle topic consumes its shared reply key on selection', async () => {
  const {creameryGuardDialogue} = await import('../src/creamery-guard-dialogue.mjs');
  const choice = creameryGuardDialogue({}).replies.find(reply => reply.label === 'Why do you have an assault rifle?');
  assert.equal(choice.consumeOnSelect, true);
  const used = new Set([choice.once]);
  assert.ok(!creameryGuardDialogue({}).replies.filter(reply => !used.has(reply.once)).includes(choice));
});
