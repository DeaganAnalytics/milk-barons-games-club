import test from 'node:test';
import assert from 'node:assert/strict';
import {takeDanceExit} from '../src/player.mjs';
import {DANCE_FLOOR} from '../src/room.mjs';
import {createInvitationDance, advanceInvitationDance} from '../src/dance-invitation.mjs';

test('invited dancers position, dance for five seconds and restore their original state', () => {
  for (const group of [false, true]) {
    const player = {x: 0, y: 90};
    const dancers = [{id: 'coral', x: 0, y: 0, tempo: 5.9, phase: 1}, {id: 'jade', x: 48, y: 0, tempo: 5.9, phase: 2}];
    const originals = dancers.map(d => ({...d}));
    const scene = createInvitationDance(player, dancers, group, () => false);
    assert.equal(scene.actors.length, group ? 3 : 2);
    for (let i = 0; scene.phase !== 'dance' && i < 1000; i++) advanceInvitationDance(scene, .05);
    assert.equal(scene.phase, 'dance');
    assert.equal(player.danceIdle, 4);
    advanceInvitationDance(scene, 4.9);
    assert.equal(scene.phase, 'dance');
    assert.equal(player.dancedThisVisit, undefined);
    let finished = advanceInvitationDance(scene, .1);
    for (let i = 0; !finished && i < 1000; i++) finished = advanceInvitationDance(scene, .05);
    assert.equal(finished, true);
    assert.equal(player.dancedThisVisit, true);
    Object.assign(player, {x: DANCE_FLOOR.x, y: DANCE_FLOOR.y});
    assert.equal(takeDanceExit(player), false);
    player.y += 500;
    assert.equal(takeDanceExit(player), true);
    assert.equal(takeDanceExit(player), false);
    dancers.forEach((d, i) => {
      for (const key of ['x', 'y', 'tempo', 'phase']) assert.equal(d[key], originals[i][key]);
    });
  }
});

test('post-dance girls option requires completed invited dancing and shares the existing fee node', async () => {
  const {eliasDanceConversation, eliasPostDanceConversation} = await import('../src/elias.mjs');
  assert.equal(eliasPostDanceConversation(false), eliasDanceConversation);
  const menu = eliasPostDanceConversation(true);
  assert.deepEqual(menu.replies.slice(0, 2), eliasDanceConversation.replies);
  const closing = menu.replies[2].next.replies[0].next;
  assert.equal(closing.replies[0], eliasDanceConversation.replies[0].next.replies[0]);
  assert.equal(closing.replies[0].next.action, 'chargeDanceFee');
});
