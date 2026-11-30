import test from 'node:test';
import assert from 'node:assert/strict';
import {createSkimConversation} from '../src/skim-dialogue.mjs';

test('Skim consumes each requested topic independently across menus and later visits', () => {
  const open = createSkimConversation();
  let node = open().replies[0].next.replies[1].next.replies[0].next.replies[0].next;
  // Follow the recognition conversation through its shared completion callback.
  while (typeof node.replies?.[0]?.next !== 'function') node = node.replies[0].next;
  node.replies[0].next();
  const labels = ['Why are all the guards cows?', 'So your job is to clean up after the Baron?',
    "Do you think you'll ever return to politics?", 'Do you still believe in democracy?', 'Could you spare a few coins?'];
  for (const label of labels) {
    const menu = open();
    assert.equal(menu.replies.find(option => option.label === "I'll leave you to it.").conversationExit, true);
    const choice = menu.replies.find(option => option.label === label);
    assert.ok(choice);
    let beat = choice.next();
    assert.ok(!open().replies.some(option => option.label === label), 'selection consumes the topic immediately');
    while (typeof beat.replies[0].next !== 'function') beat = beat.replies[0].next;
    const returned = beat.replies[0].next();
    assert.ok(!returned.replies.some(option => option.label === label));
    assert.ok(!open().replies.some(option => option.label === label));
  }
});
