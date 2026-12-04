import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlantDialogue, plantOpenings, plantOutcomes} from '../src/pot-plant-dialogue.mjs';
import {HALL_PLANTS} from '../src/room.mjs';
import {createCoinBalance} from '../src/coins.mjs';
import {createHealth} from '../src/health.mjs';
import {dialoguePortraitInventory} from '../src/dialogue.mjs';

const target = plantId => ({id: 'pot-plant', plantId});
const midpoint = index => (plantOutcomes.slice(0, index).reduce((sum, row) => sum + row[0], 0) + plantOutcomes[index][0] / 2) / 100;
function harness() {
  let roll = 0, calls = 0, coins = 100;
  const open = createPlantDialogue({random: () => {calls++; return roll;}, balance: () => coins});
  return {open, get calls() {return calls;}, set roll(value) {roll = value;}, set coins(value) {coins = value;},
    search(id, index) {const t = target(id), opening = open(t); roll = midpoint(index); return {t, node: opening.replies[0].next()};}};
}

test('plant distribution covers all 100 percentile boundaries with 20 exact outcomes', () => {
  assert.equal(plantOutcomes.length, 20);
  assert.equal(plantOutcomes.reduce((sum, row) => sum + row[0], 0), 100);
  const counts = new Map();
  for (let percentile = 0; percentile < 100; percentile++) {
    const h = harness(), t = target('one'), opening = h.open(t);
    h.roll = (percentile + .5) / 100;
    const node = opening.replies[0].next();
    const index = plantOutcomes.findIndex(row => node.text.startsWith(row[1]));
    assert.notEqual(index, -1);
    counts.set(index, (counts.get(index) ?? 0) + 1);
    assert.equal(node.replies.length, 1);
    assert.equal(node.replies[0].label, plantOutcomes[index][2]);
    assert.equal(node.replies[0].playerMood, plantOutcomes[index][3]);
    assert.equal(node.replies[0].next, null);
    assert.equal(node.replies[0].conversationExit, true);
    assert.equal(node.enterAction, 'searchPotPlant');
    assert.deepEqual(t.plantResult, {coins: plantOutcomes[index][4] ?? 0, hearts: plantOutcomes[index][5] ?? 0});
  }
  assert.deepEqual([...counts.values()], plantOutcomes.map(row => row[0]));
  assert.equal(plantOutcomes.reduce((sum, row) => sum + row[0] * (row[4] ?? 0) / 100, 0).toFixed(2), '0.53');
  assert.equal(plantOutcomes.reduce((sum, row) => sum + row[0] * (row[5] ?? 0) / 100, 0), -.045);
});

test('opening is independent of search, leave does not consume, and each of nine plants searches once', () => {
  const h = harness();
  for (const plant of HALL_PLANTS) {
    const t = target(plant.id), first = h.open(t);
    assert.equal(h.calls, HALL_PLANTS.indexOf(plant) * 3 + 1);
    assert.equal(first.replies[1].label, 'Leave it alone.');
    assert.equal(first.replies[1].next, null);
    const second = h.open(t);
    assert.equal(second.replies[0].label, 'Try to pull it out.');
    const result = second.replies[0].next();
    assert.match(result.text, /nothing of interest/);
    delete t.plantResult;
    assert.equal(second.replies[0].next().text, "You've already searched this pot plant.");
    assert.equal(t.plantResult, undefined, 'stale search cannot create another payment');
    const again = h.open(target(plant.id));
    assert.equal(again.replies[0].label, 'Moving on.');
    assert.equal(again.replies[0].playerMood, 'attentive');
  }
});

test('Brian occurs once globally and his full 3 percent transfers to nothing', () => {
  const h = harness();
  assert.match(h.search('one', 9).node.text, /Brian/);
  for (const roll of [.44001, .455, .46999]) {
    h.roll = 0;
    const opening = h.open(target(String(roll)));
    h.roll = roll;
    assert.match(opening.replies[0].next().text, /nothing of interest/);
  }
  assert.match(h.search('other-neutral', 1).node.text, /substantial weed/);
  assert.match(h.search('another-neutral', 1).node.text, /substantial weed/);
});

test('all fourteen openings unlock only after finding tokens', () => {
  assert.equal(plantOpenings.length, 14);
  const h = harness();
  for (let i = 0; i < 10; i++) {h.roll = (i + .5) / 10; assert.equal(h.open(target('unsearched')).text, plantOpenings[i]);}
  h.search('found', 11);
  for (let i = 0; i < 14; i++) {h.roll = (i + .5) / 14; assert.equal(h.open(target('unsearched')).text, plantOpenings[i]);}
});

test('loss callback waits for discovery and actual loss, happens once across plants, and caps text and payment', () => {
  const h = harness();
  assert.equal(h.search('loss-before-find', 17).node.replies[0].label, 'Even the plants are robbing me!');
  h.search('found', 11);
  h.coins = 0;
  const zero = h.search('zero', 17);
  assert.match(zero.node.text, /no tokens to drop.*Coins: ₥0/);
  assert.equal(zero.t.plantResult.coins, 0);
  assert.equal(zero.node.replies[0].label, 'Even the plants are robbing me!');
  h.coins = 1;
  const partial = h.search('partial', 17);
  assert.match(partial.node.text, /lose a token.*Coins: −₥1/);
  assert.equal(partial.t.plantResult.coins, -1);
  assert.equal(partial.node.replies[0].label, "So that's how money gets in there...");
  assert.equal(partial.node.replies[0].playerMood, 'thinking');
  h.coins = 2;
  const later = h.search('later', 17);
  assert.match(later.node.text, /lose 2 tokens.*Coins: −₥2/);
  assert.equal(later.node.replies[0].label, 'Even the plants are robbing me!');
});

test('plant rewards and injuries use native accounting caps and health, and a fresh playthrough resets all flags', () => {
  const coins = createCoinBalance(), health = createHealth();
  const open = createPlantDialogue({random: () => midpoint(14), balance: () => coins.count});
  coins.change(95);
  const t = target('one'), result = open(t).replies[0].next();
  assert.match(result.text, /Coins: \+₥5/);
  coins.change(t.plantResult.coins);
  assert.equal(coins.count, 200); assert.equal(coins.outcome, 'win');
  const h = harness();
  for (const index of [18, 19, 19, 18]) {
    const {t, node} = h.search(String(health.hearts), index);
    assert.match(node.text, /Health: −(0.5 hearts|1 heart)\./);
    health.change(t.plantResult.hearts);
  }
  assert.equal(health.hearts, 0);
  h.search('brian', 9); h.search('find', 11); h.search('callback', 15);
  const fresh = harness();
  assert.equal(fresh.open(target('find')).replies[0].label, 'Try to pull it out.');
  fresh.roll = .999; assert.equal(fresh.open(target('new')).text, plantOpenings[9]);
  assert.match(fresh.search('brian', 9).node.text, /Brian/);
  fresh.search('find', 11);
  assert.equal(fresh.search('callback', 15).node.replies[0].label, "So that's how money gets in there...");
});

test('all plants share exactly one registered static portrait', () => {
  const {catalogue} = dialoguePortraitInventory();
  const portraits = catalogue.filter(p => p.character === 'pot-plant');
  assert.equal(portraits.length, 1);
  assert.match(portraits[0].asset, /assets\/hall\/potted-plant.webp$/);
});
