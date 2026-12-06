import {waiterTipLines} from '../src/waiter-tipping-dialogue.mjs';
import {additionalBaronReplies} from '../src/baron-dialogue.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {characterAttributes} from '../src/attributes.mjs';
import {createProfessorConversation} from '../src/professor-dialogue.mjs';

test('professor fountain exchange changes only at Low tolerance and preserves follow-ups and once key', () => {
  const before = characterAttributes.lactoseTolerance;
  try {
    for (const level of ['Low','Avg','High']) {
      characterAttributes.lactoseTolerance = level;
      const opening = createProfessorConversation(); opening();
      const topic = opening().replies.find(reply => reply.label === 'What are you doing here?');
      assert.equal(topic.once, 'professor: What are you doing here?');
      assert.equal(topic.consumeOnSelect, true);
      const first = topic.next();
      assert.ok(first.text.startsWith('Drinking milk'));
      const fountain = first.replies[0].next;
      assert.equal(fountain.text, 'Naturally. Where do you drink your milk from?');
      const reply = fountain.replies[0];
      assert.equal(reply.label, level === 'Low' ? "I don't. I'm lactose intolerant." : "My family can't afford milk.");
      const end = level === 'Low' ? reply.next.replies[0].next : reply.next;
      assert.deepEqual(end.replies.map(reply => reply.label), ['Is the fountain hygienic?', 'Can I have some milk?']);
    }
  } finally {characterAttributes.lactoseTolerance = before;}
});

test('Baron intolerance topic is Low-only, consumed once and independent of complimentary milk', () => {
  const before = characterAttributes.lactoseTolerance;
  try {
    for (const level of ['Low','Avg','High']) {
      characterAttributes.lactoseTolerance = level;
      const used = new Set(); const menu = () => ({text:'menu'});
      const options = () => additionalBaronReplies({used, discoveries:{canAskForFreeMilk:true}, returnToMenu:menu});
      const topic = options().find(reply => reply.once === 'baronLactoseIntolerance');
      assert.equal(Boolean(topic), level === 'Low');
      if (topic) {
        assert.equal(topic.consumeOnSelect, true);
        const elias = topic.next.replies[0].next;
        assert.equal(elias.character, 'elias'); assert.equal(elias.mood, 'thinking');
        const baron = elias.replies[0].next;
        assert.equal(baron.character, 'baron'); assert.equal(baron.action, undefined);
        assert.equal(baron.replies[0].next, menu);
        used.add(topic.once);
        assert.ok(!options().some(reply => reply.once === topic.once));
      }
      assert.ok(options().some(reply => reply.once === 'baronFreeMilk'));
    }
  } finally {characterAttributes.lactoseTolerance = before;}
});

test('romantic Lin tip replaces only the Low-tolerance ending without a second purchase action', () => {
  const before = characterAttributes.lactoseTolerance;
  try {
    characterAttributes.lactoseTolerance = 'Avg';
    const original = waiterTipLines('lin-waitress', 'normal', 8);
    characterAttributes.lactoseTolerance = 'High';
    assert.deepEqual(waiterTipLines('lin-waitress', 'normal', 8), original);
    characterAttributes.lactoseTolerance = 'Low';
    const low = waiterTipLines('lin-waitress', 'normal', 8);
    const index = original.indexOf('Oh my milk.');
    assert.deepEqual(low.slice(0,index+1), original.slice(0,index+1));
    assert.deepEqual(low.slice(index+1,-1).map(line => line.text ?? line.label), [
      "Now, don't go fainting on me.", 'I think the milk might have something to do with that.',
      'What?!', "I'm lactose intolerant.", "You bought milk you can't drink just to talk to me?", 'Well... yes.'
    ]);
    assert.equal(low.at(-1).direction, 'Lin laughs and smiles affectionately.');
    assert.ok(low.every(line => !line.enterAction && !line.action));
  } finally {characterAttributes.lactoseTolerance = before;}
});
