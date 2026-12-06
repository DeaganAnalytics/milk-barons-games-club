import assert from 'node:assert/strict';
import test from 'node:test';
import {searchWeights, searchCategory, selectSearchOutcome} from '../src/search-attributes.mjs';
import {plantOutcomes, createPlantDialogue} from '../src/pot-plant-dialogue.mjs';
import {artworkOutcomes, createArtworkDialogue} from '../src/artwork-dialogue.mjs';
import {entranceOutcomes, mainEntrance, createEntranceDialogue} from '../src/main-entrance.mjs';
import {HALL_ARTWORKS} from '../src/hall-artwork.mjs';

const kinds = ['plant', 'banner', 'tapestry', 'entrance'];
const outcomes = kind => kind === 'plant' ? plantOutcomes : kind === 'entrance' ? entranceOutcomes : artworkOutcomes[kind];
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
const table = [
  ['Low', 'Low', [65,14,21], [65,12.6,22.4]],
  ['Low', 'Avg', [65,18.9,16.1], [65,17.5,17.5]],
  ['Low', 'High', [65,23.8,11.2], [65,22.4,12.6]],
  ['Avg', 'Low', [50,20,30], [50,18,32]],
  ['Avg', 'Avg', [50,27,23], [50,25,25]],
  ['Avg', 'High', [50,34,16], [50,32,18]],
  ['High', 'Low', [35,26,39], [35,23.4,41.6]],
  ['High', 'Avg', [35,35.1,29.9], [35,32.5,32.5]],
  ['High', 'High', [35,44.2,20.8], [35,41.6,23.4]]
];
function harness(kind, attributes, coins = 100) {
  let roll = 0;
  const create = kind === 'plant' ? createPlantDialogue : kind === 'entrance' ? createEntranceDialogue : createArtworkDialogue;
  const open = create({random: () => roll, balance: () => coins, attributes: () => attributes});
  const target = kind === 'plant' ? {id: 'pot-plant', plantId: 'one'} : kind === 'entrance' ? {...mainEntrance} : {...HALL_ARTWORKS.find(item => item.kind === kind)};
  const key = kind === 'plant' ? 'plantResult' : kind === 'entrance' ? 'entranceResult' : 'artworkResult';
  return {open, target, key, search(index, customTarget = target) {
    const opening = open(customTarget);
    const weights = searchWeights(outcomes(kind), kind, attributes);
    roll = (weights.slice(0,index).reduce((sum, n) => sum + n, 0) + weights[index]/2) / 100;
    return opening.replies[0].next();
  }};
}

test('all nine Keen Senses / Dexterity combinations match approved totals and preserve relative outcome weights', () => {
  for (const kind of kinds) for (const [keenSenses, dexterity, plant, other] of table) {
    const rows = outcomes(kind), stats = {keenSenses, dexterity, might: 'Avg'};
    const weights = searchWeights(rows, kind, stats);
    const sums = {neutral: 0, positive: 0, negative: 0};
    const ratios = {};
    for (const [index, row] of rows.entries()) {
      const category = searchCategory(row);
      sums[category] += weights[index];
      if (ratios[category]) close(weights[index] / row[0], ratios[category]);
      ratios[category] = weights[index] / row[0];
      const h = harness(kind, stats), node = h.search(index);
      assert.ok(node.text.startsWith(row[1]), `${kind} ${keenSenses}/${dexterity} ${index}`);
      assert.deepEqual(h.target[h.key], {coins: row[4] ?? 0, hearts: row[5] ?? 0});
      assert.equal(node.replies[0].label, row[2]);
      assert.equal(node.replies[0].playerMood, row[3]);
    }
    const expected = kind === 'plant' ? plant : other;
    Object.values(sums).forEach((sum, index) => close(sum, expected[index]));
    close(weights.reduce((sum, weight) => sum + weight, 0), 100);
  }
});

test('Avg attributes retain every original weight and deterministic roll boundary', () => {
  for (const kind of kinds) {
    const rows = outcomes(kind), stats = {keenSenses: 'Avg', dexterity: 'Avg', might: 'Avg'};
    assert.deepEqual(searchWeights(rows, kind, stats), rows.map(row => row[0]));
    let boundary = 0;
    for (let index = 0; index < rows.length; index++) {
      for (const offset of [0, .000001, rows[index][0] - .000001]) {
        const roll = (boundary + offset) / 100;
        let originalRoll = roll * 100;
        const original = rows.find(([weight]) => (originalRoll -= weight) < 0);
        assert.equal(selectSearchOutcome(rows, kind, roll, stats), original);
      }
      boundary += rows[index][0];
    }
  }
});

const protectedLines = {
  plant: ['A thorn presses against your finger but fails to break the skin.', "Is that the best you've got?", 'happy'],
  banner: ['A golden mounting pin grazes your finger without injuring you.', 'Even the drawing pins are made of gold.', 'thinking'],
  tapestry: ['Your hand brushes against a concealed mounting hook but remains unscathed.', "I hope I haven't damaged the hook.", 'thinking'],
  entrance: ['You catch your finger in the door handle but escape uninjured.', 'Stupid door.', 'exasperated']
};
test('Might changes injuries and notifications without reclassifying their probability or rewriting other dialogue', () => {
  for (const kind of kinds) for (const might of ['Low','Avg','High']) {
    const rows = outcomes(kind), stats = {keenSenses: 'High', dexterity: 'Low', might};
    assert.deepEqual(searchWeights(rows, kind, stats), searchWeights(rows, kind, {...stats, might:'Avg'}));
    for (let index = rows.length - 2; index < rows.length; index++) {
      const row = rows[index], h = harness(kind, stats), node = h.search(index);
      const damage = {Low: -row[5] + .5, Avg: -row[5], High: -row[5] - .5}[might];
      assert.equal(h.target[h.key].hearts, damage === 0 ? 0 : -damage);
      assert.equal(h.target[h.key].coins, 0);
      if (damage === 0) {
        const [text, label, mood] = protectedLines[kind];
        assert.equal(node.text, text);
        assert.equal(node.replies[0].label, label);
        assert.equal(node.replies[0].playerMood, mood);
        assert.doesNotMatch(node.text, /Health:/);
      } else {
        assert.ok(node.text.startsWith(row[1]));
        assert.ok(node.text.endsWith(`Health: −${damage} ${damage === 1 ? 'heart' : 'hearts'}.`));
        assert.equal(node.replies[0].label, row[2]);
        assert.equal(node.replies[0].playerMood, row[3]);
      }
      assert.equal(h.open(h.target).replies[0].next, null, 'a protected injury still consumes the search');
    }
  }
});

test('non-average attributes preserve capped coin effects, unique neutral discoveries and plant loss callbacks', () => {
  const stats = {keenSenses:'High', dexterity:'High', might:'High'};
  for (const kind of kinds) {
    const rows = outcomes(kind);
    for (const [balance, desired] of [[0,-1],[199,1]]) {
      const index = rows.findIndex(row => desired < 0 ? row[4] < 0 : row[4] > 1);
      const h = harness(kind,stats,balance), node = h.search(index);
      assert.equal(h.target[h.key].coins, desired < 0 ? 0 : 1);
      assert.ok(node.text.includes(`Coins: ${desired < 0 ? '' : '+'}₥${desired < 0 ? 0 : 1}.`));
    }
  }
  const plant = harness('plant',stats);
  assert.match(plant.search(9).text, /Brian/);
  assert.match(plant.search(9, {id:'pot-plant', plantId:'two'}).text, /nothing of interest/);
  const found = harness('plant',stats);
  found.search(11);
  const loss = found.search(15, {id:'pot-plant',plantId:'loss'});
  assert.equal(loss.replies[0].label, "So that's how money gets in there...");
  for (const kind of ['banner','tapestry']) for (const [index,row] of outcomes(kind).entries()) if (row[6]) {
    const h = harness(kind,stats);
    assert.ok(h.search(index).text.startsWith(row[1]));
    const other = {...HALL_ARTWORKS.filter(item=>item.kind===kind)[1]};
    assert.ok(h.search(index,other).text.startsWith(outcomes(kind)[0][1]));
  }
});
