import test from 'node:test';
import assert from 'node:assert/strict';
import {createDanceFeeFollowup, eliasPostDanceConversation} from '../src/elias.mjs';

test('fee follow-up exhausts substantive options in any order without extra charges', () => {
  for (const order of [[0,1,2], [0,2,1], [1,0,2], [1,2,0], [2,0,1], [2,1,0]]) {
    let menu = createDanceFeeFollowup();
    const labels = menu.replies.slice(0,3).map(reply => reply.label);
    assert.equal(menu.replies.length, 4);
    for (const [index, selected] of order.entries()) {
      const first = menu.replies.find(reply => reply.label === labels[selected]).next;
      const last = first.replies[0].next;
      assert.equal(first.enterAction, undefined);
      assert.equal(last.enterAction, undefined);
      menu = last.replies[0].next();
      if (index === 2) assert.equal(menu, null);
      else {
        assert.ok(!menu.replies.some(reply => reply.label === labels[selected]));
        assert.ok(menu.replies.some(reply => reply.label === 'Never mind.'));
      }
    }
  }
});

test('early exit ends with Elias and A, B, C share exactly one charge node', () => {
  const exit = createDanceFeeFollowup().replies.at(-1).next;
  assert.equal(exit.text, 'A pleasure discussing your financial inferiority, as always, Master Pip.');
  assert.equal(exit.replies, undefined);
  const nodes = eliasPostDanceConversation(true).replies.map((reply, i) =>
    (i === 2 ? reply.next.replies[0].next : reply.next).replies[0].next);
  assert.ok(nodes.every(node => node === nodes[0]));
  assert.equal(nodes[0].enterAction, 'chargeDanceFee');
  assert.equal(nodes[0].action, undefined);
  assert.equal(nodes[0].replies[0].label, 'Do you charge the other dancers?');
});
