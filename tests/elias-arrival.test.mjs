import test from 'node:test';
import assert from 'node:assert/strict';
import {eliasWelcome, eliasPortraits} from '../src/elias.mjs';

test('arrival topic has one shared one-time key and three mutually exclusive responses', () => {
  const seen = new Set();
  let topic;
  function visit(node) {
    if (!node || typeof node !== 'object' || seen.has(node)) return;
    seen.add(node);
    for (const reply of node.replies ?? []) {
      if (reply.label === 'How did I get here?') topic = reply;
      visit(reply.next);
    }
  }
  visit(eliasWelcome);
  assert.ok(topic);
  assert.ok(topic.once);
  assert.equal(topic.consumeOnSelect, true);
  assert.equal(topic.next.mood, 'self-assured-smirk');
  const options = topic.next.replies;
  assert.deepEqual(options.map(reply => reply.label), [
    'I distinctly recall seeing bats...',
    "I saw a strange woman... with a cow's skull upon her head.",
    "You just had someone pull a bag over my head, didn't you?"
  ]);
  assert.deepEqual(options.map(reply => reply.playerMood), ['thinking', 'worried', 'exasperated']);
  for (const option of options) {
    assert.ok(eliasPortraits.includes(option.next.mood));
    assert.equal(option.next.action, undefined);
    assert.equal(option.next.enterAction, undefined);
    assert.equal(option.next.replies[0].next.replies.find(reply => reply.label === 'How did I get here?'), topic);
  }
});
