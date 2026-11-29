import test from 'node:test';
import assert from 'node:assert/strict';
import {createDancerConversation, dancerMoods} from '../src/dancer-dialogue.mjs';

test('all four dancers offer DJ dialogue and return to their menu without rotating the greeting', () => {
  for (const id of ['mascot', 'guard', 'coral', 'jade']) {
    const menu = createDancerConversation()('dancer-' + id);
    const answer = menu.replies[0].next;
    assert.ok(dancerMoods.includes(answer.mood));
    const returned = answer.replies[0].next();
    assert.equal(returned.text, menu.text);
    assert.equal(returned.replies[0].label, 'What do you think of the DJ?');
  }
});

test('Jade cow topic requires the heard ambient line and every branch has its intended ending', () => {
  let heard = false;
  let asked = false;
  const open = createDancerConversation(() => heard, () => asked);
  assert.equal(open('dancer-jade').replies.length, 2);
  heard = true;
  assert.equal(open('dancer-jade').replies.length, 2, 'hearing alone is insufficient');
  heard = false;
  asked = true;
  assert.equal(open('dancer-jade').replies.length, 2, 'asking alone is insufficient');
  heard = true;
  const menu = open('dancer-jade');
  const topic = menu.replies[1];
  assert.equal(topic.label, 'By the Great Cow! You said cow guard!');
  const branches = topic.next.replies;
  assert.equal(branches.length, 3);
  assert.equal(branches[0].next.replies[0].next().text, menu.text);
  const endingB = branches[1].next.replies[0].next.replies[0].next.replies[0].next;
  assert.equal(endingB.text, "I'm going to dance with Coral now.");
  assert.deepEqual(endingB.replies, []);
  assert.deepEqual(branches[2].next.replies, []);
  assert.equal(createDancerConversation()('dancer-jade').replies.length, 2);
});
