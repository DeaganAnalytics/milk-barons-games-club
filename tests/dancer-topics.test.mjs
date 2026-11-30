import test from 'node:test';
import assert from 'node:assert/strict';
import {createDancerConversation, dancerMoods} from '../src/dancer-dialogue.mjs';

test('all four dancers offer DJ dialogue and return to their menu without rotating the greeting', () => {
  const open = createDancerConversation();
  for (const id of ['mascot', 'guard', 'coral', 'jade']) {
    const menu = open('dancer-' + id);
    const answer = menu.replies[0].next();
    assert.ok(dancerMoods.includes(answer.mood));
    const returned = answer.replies[0].next();
    assert.equal(returned.text, menu.text);
    assert.equal(menu.mustContinue, true);
    const farewell = menu.replies.find(reply => reply.label === "I'll leave you to it.");
    assert.equal(farewell.conversationExit, true);
    assert.equal(farewell.next, null);
    assert.ok(!returned.replies.some(reply => reply.label === 'What do you think of the DJ?'));
    assert.ok(!open('dancer-' + id).replies.some(reply => reply.label === 'What do you think of the DJ?'));
  }
});

test('Jade cow topic requires the heard ambient line and every branch has its intended ending', () => {
  let heard = false;
  let asked = false;
  const open = createDancerConversation(() => heard, () => asked);
  assert.equal(open('dancer-jade').replies.length, 3);
  heard = true;
  assert.equal(open('dancer-jade').replies.length, 3, 'hearing alone is insufficient');
  heard = false;
  asked = true;
  assert.equal(open('dancer-jade').replies.length, 3, 'asking alone is insufficient');
  heard = true;
  const menu = open('dancer-jade');
  const topic = menu.replies[1];
  assert.equal(topic.label, 'By the Great Cow! You said cow guard!');
  const branches = topic.next().replies;
  assert.equal(branches.length, 3);
  assert.equal(branches[0].next.replies[0].next().text, menu.text);
  const endingB = branches[1].next.replies[0].next.replies[0].next.replies[0].next;
  assert.equal(endingB.text, "I'm going to dance with Coral now.");
  assert.deepEqual(endingB.replies, []);
  assert.deepEqual(branches[2].next.replies, []);
  assert.equal(createDancerConversation()('dancer-jade').replies.length, 3);
});

test('drunken guard splits cow and ard across player choices and returns without effects', () => {
  const menu = createDancerConversation()('dancer-guard');
  const drinks = menu.replies.find(reply => reply.label === 'Had much to drink?').next();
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


test('drunken guard, Jade cow topic and outfit are consumed on selection', () => {
  let heard = true;
  const open = createDancerConversation(() => heard, () => true);
  heard = false;
  assert.ok(!open('dancer-jade').replies.some(reply => reply.label.includes('You said cow guard')));
  heard = true;
  for (const [id, label] of [['guard', 'Had much to drink?'], ['jade', 'By the Great Cow! You said cow guard!'], ['mascot', "What's with the outfit?"]]) {
    const selected = open('dancer-' + id).replies.find(reply => reply.label === label).next();
    assert.ok(selected);
    assert.ok(!open('dancer-' + id).replies.some(reply => reply.label === label));
  }
  heard = false;
  heard = true;
  assert.ok(!open('dancer-jade').replies.some(reply => reply.label.includes('You said cow guard')));
});

test('both outfit choices converge and Good chat closes the conversation', () => {
  for (const label of ['Really?', 'You have a girlfriend?']) {
    const open = createDancerConversation();
    const first = open('dancer-mascot').replies.find(reply => reply.label === "What's with the outfit?").next();
    const friend = first.replies.find(reply => reply.label === label).next;
    assert.equal(friend.text, 'Well, my friend. Who is a girl.');
    assert.equal(friend.replies[0].label, '...');
    const mum = friend.replies[0].next;
    assert.equal(mum.text, 'My mum, actually.');
    assert.equal(mum.replies[0].label, 'Good chat.');
    assert.equal(mum.replies[0].next, null);
  }
});


test('dance invitations are independent and both interaction orders work', () => {
  for (const order of [['coral', 'jade'], ['jade', 'coral']]) {
    const open = createDancerConversation();
    for (const id of order) {
      const invite = open('dancer-' + id).replies.find(reply => reply.label === 'Can we dance?');
      const answer = invite.next();
      assert.ok(!open('dancer-' + id).replies.some(reply => reply.label === 'Can we dance?'));
      if (id === 'coral' && order[0] === 'jade') {
        assert.equal(answer.text, 'We just did!'); assert.equal(answer.action, undefined);
      } else assert.equal(answer.action, id === 'jade' ? 'danceWithJade' : 'danceWithCoral');
    }
  }
});
