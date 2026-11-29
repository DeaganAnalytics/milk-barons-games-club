import test from 'node:test';
import assert from 'node:assert/strict';
import {additionalBaronReplies} from '../src/baron-dialogue.mjs';

test('each fountain answer consumes the whole topic and returns to the Baron menu', () => {
  for (let selected = 0; selected < 4; selected++) {
    const used = new Set();
    const returned = {text: 'Baron menu'};
    const options = {used, standing: () => ({coins: 100, karma: 0}), discoveries: {fountain: true}, returnToMenu: () => returned};
    const topic = () => additionalBaronReplies(options).find(reply => reply.label === 'You have a fountain of milk?');
    const menu = topic().next.replies[0].next;
    const response = menu.replies[selected].next();
    assert.equal(topic(), undefined);
    if (selected < 3) assert.equal(response.replies[0].next(), returned);
    else assert.equal(response, null);
  }
});
