import test from 'node:test';
import assert from 'node:assert/strict';
import {milkHealthChange, consumptionHealthNotice} from '../src/milk-health.mjs';
import {purchaseBartenderDrink} from '../src/bartender-dialogue.mjs';
import {createHealth} from '../src/health.mjs';
import {createCoinBalance} from '../src/coins.mjs';

test('bartender drinks apply tolerance, including caps and lethal consumption', () => {
  for (const [level, expected] of Object.entries({Low: [-.5,-1,-1], Avg: [.5,-.5,-1], High: [1,0,-1]})) {
    for (const [i, drink] of ['whole','cocktail','ocean'].entries()) {
      const health = createHealth(); health.set(1.5);
      const coins = createCoinBalance();
      purchaseBartenderDrink(drink, coins, health, {lactoseTolerance: level});
      assert.equal(health.hearts, 1.5 + expected[i]);
    }
  }
  const health = createHealth();
  purchaseBartenderDrink('whole', createCoinBalance(), health, {lactoseTolerance:'High'});
  assert.equal(health.hearts, 3);
  health.set(.5);
  purchaseBartenderDrink('cocktail', createCoinBalance(), health, {lactoseTolerance:'Low'});
  assert.equal(health.hearts, 0);
  assert.equal(consumptionHealthNotice(0), 'Health: unchanged.');
  assert.equal(consumptionHealthNotice(-.5), 'Health: −0.5 hearts.');
  assert.equal(consumptionHealthNotice(1), 'Health: +1 heart.');
});

test('ordinary and tipped staff milk share the tolerance effect', () => {
  for (const [lactoseTolerance, delta] of Object.entries({Low:-.5, Avg:.5, High:1})) {
    const health = createHealth(); health.set(1.5);
    health.change(milkHealthChange('whole', {lactoseTolerance}));
    assert.equal(health.hearts, 1.5 + delta);
  }
});

test('complimentary milk uses its larger tolerance effects and existing health cap', () => {
  for (const [lactoseTolerance, delta] of Object.entries({Low:-1, Avg:1, High:2})) {
    const health = createHealth(); health.set(1.5);
    health.change(milkHealthChange('complimentary', {lactoseTolerance}));
    assert.equal(health.hearts, Math.min(3, 1.5 + delta));
  }
});
