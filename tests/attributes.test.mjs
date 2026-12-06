import assert from 'node:assert/strict';
import test from 'node:test';
import {ATTRIBUTE_DEFINITIONS, characterAttributes, createAttributeAllocation} from '../src/attributes.mjs';
import {createPlayer} from '../src/player.mjs';
const average = Object.fromEntries(ATTRIBUTE_DEFINITIONS.map(([id]) => [id, 'Avg']));

test('MILKED allocation starts at average with one point and obeys bounds and trades', () => {
  const allocation = createAttributeAllocation(average);
  assert.deepEqual(allocation.values, average);
  assert.equal(allocation.remaining, 1);
  assert.equal(allocation.adjust('might', 1), true);
  assert.equal(allocation.adjust('might', 1), false);
  assert.equal(allocation.adjust('intelligence', 1), false);
  assert.equal(allocation.adjust('dexterity', -1), true);
  assert.equal(allocation.remaining, 1);
  assert.equal(allocation.adjust('dexterity', -1), false);
  assert.equal(allocation.adjust('intelligence', 1), true);
  assert.equal(allocation.remaining, 0);
  assert.equal(allocation.adjust('unknown', 1), false);
  assert.equal(allocation.adjust('might', 2), false);
  allocation.reset();
  assert.deepEqual(allocation.values, average);
  assert.equal(allocation.remaining, 1);
});

test('confirmed attributes belong to the playthrough and new players receive a snapshot', () => {
  const allocation = createAttributeAllocation(average);
  allocation.adjust('eloquence', 1);
  assert.deepEqual(characterAttributes, average, 'draft allocation does not change game state');
  allocation.confirm();
  assert.equal(characterAttributes.eloquence, 'High');
  const player = createPlayer();
  assert.deepEqual(player.attributes, characterAttributes);
  allocation.reset(); allocation.confirm();
  assert.equal(player.attributes.eloquence, 'High');
  assert.deepEqual(characterAttributes, average);
});

test('respec can restore an allocation but invalid or overspent values use average defaults', () => {
  const selected = {...average, might: 'High', intelligence: 'High', dexterity: 'Low'};
  assert.deepEqual(createAttributeAllocation(selected).values, selected);
  assert.equal(createAttributeAllocation(selected).remaining, 0);
  assert.deepEqual(createAttributeAllocation({...average, might: 'High', intelligence: 'High'}).values, average);
  assert.deepEqual(createAttributeAllocation({...average, might: 'Extreme'}).values, average);
  assert.deepEqual(createAttributeAllocation(null).values, average);
  assert.deepEqual(createAttributeAllocation({...average, unknown: 'High'}).values, average);
});


test('random allocation covers all valid fully spent builds without changing confirmed attributes', () => {
  const allocation = createAttributeAllocation(average);
  const before = {...characterAttributes};
  const results = new Set();
  for (let i=0;i<126;i++) {
    allocation.randomize(() => (i+.5)/126);
    assert.equal(allocation.remaining,0);
    assert.equal(Object.keys(allocation.values).length,6);
    assert.ok(Object.values(allocation.values).every(value => ['Low','Avg','High'].includes(value)));
    results.add(JSON.stringify(allocation.values));
  }
  assert.equal(results.size,126);
  assert.deepEqual(characterAttributes,before);
  allocation.reset();assert.deepEqual(allocation.values,average);assert.equal(allocation.remaining,1);
});
