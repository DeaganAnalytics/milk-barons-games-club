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

test('drunken guard splits cow and ard across player choices and returns without effects', () => {
  const menu = createDancerConversation()('dancer-guard');
  const drinks = menu.replies.find(reply => reply.label === 'Had much to drink?').next;
  assert.equal(drinks.text, 'Five piña-cowladas!');
  assert.equal(drinks.direction, 'Burps');
  const cow = drinks.replies[0].next;
  assert.equal(drinks.replies[0].label, "So you're a cow?");
  assert.equal(cow.text, 'A cow...');
  assert.equal(cow.direction, 'Hic');
  assert.equal(cow.replies[0].label, 'YES?!');
  const ard = cow.replies[0].next;
  assert.equal(ard.text, '...ard. Terrible coward around dogs. Scare the milk out of me.');
  assert.equal(ard.replies[0].label, 'DAMN IT!');
  assert.equal(ard.replies[0].next().text, menu.text);
  for (const node of [drinks, cow, ard]) {
    assert.equal(node.action, undefined);
    assert.equal(node.enterAction, undefined);
  }
});
