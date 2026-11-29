import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceDive, createDive, divingBoardDialogue, divingBoardDeath} from '../src/diving-board.mjs';
import {MILK_POOL} from '../src/room.mjs';

test('diving board offers refusal or a dive with the specified death message', () => {
  assert.equal(divingBoardDialogue.text, 'Would you like to go in?');
  assert.deepEqual(divingBoardDialogue.replies.map(reply => reply.label),
    ['No, the lifeguard told me not to.', "You only live once, let's go!"]);
  assert.equal(divingBoardDialogue.replies[0].next, null);
  const warning = divingBoardDialogue.replies[1].next;
  assert.equal(warning.text, "Don't you ploughing dare!");
  assert.equal(warning.character, 'lifeguard');
  assert.equal(warning.replies[0].label, 'Too late!');
  assert.equal(warning.replies[0].next.exitAction, 'diveIntoMilk');
  assert.equal(warning.replies[1].next.replies[0].next.replies[0].next.exitAction, 'divingBoardFine');
  assert.equal(divingBoardDeath, "Pip learned an important lesson today. That he doesn't know how to swim.");
});

test('Pip climbs, crosses the board, dives and stays submerged before game over', () => {
  const player = {x: MILK_POOL.x - 310, y: MILK_POOL.y + 35, stride: 0};
  const scene = createDive(player);
  assert.equal(advanceDive(scene, player, 1), false);
  const ladderY = player.y;
  advanceDive(scene, player, .8);
  assert.ok(player.y < ladderY);
  advanceDive(scene, player, .6);
  assert.equal(player.x, MILK_POOL.x - 213);
  advanceDive(scene, player, .9);
  assert.equal(player.diveOpacity, 0);
  assert.ok(player.y <= MILK_POOL.y + 12);
  const submerged = {x: player.x, y: player.y};
  assert.equal(advanceDive(scene, player, 1.3), true);
  assert.equal(player.diveOpacity, 0);
  assert.ok(player.y <= MILK_POOL.y + 12);
  assert.deepEqual({x: player.x, y: player.y}, submerged);
});

test('the board is selectable from walkable ground beside its ladder, before or after asking permission', async () => {
  const {divingBoard} = await import('../src/diving-board.mjs');
  const {isBlocked, nearestInteraction} = await import('../src/room.mjs');
  const baron = {x: -500, y: 500};
  for (const [dx, dy] of [[-325, 0], [-263, 45], [-263, -62]]) {
    const player = {x: MILK_POOL.x + dx, y: MILK_POOL.y + dy, radius: 13};
    assert.equal(isBlocked(player.x, player.y, player.radius, baron), false);
    assert.equal(nearestInteraction(player, baron, null, [], [divingBoard])?.id, 'diving-board');
  }
});
