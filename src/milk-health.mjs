import {characterAttributes} from './attributes.mjs';

export function milkHealthChange(drink, attributes = characterAttributes) {
  const tolerance = attributes.lactoseTolerance;
  if (drink === 'complimentary') return {Low: -1, Avg: 1, High: 2}[tolerance];
  if (drink === 'whole') return {Low: -0.5, Avg: 0.5, High: 1}[tolerance];
  if (drink === 'cocktail') return {Low: -1, Avg: -0.5, High: 0}[tolerance];
  return {ocean: -1, soy: 0.5, almond: 1}[drink];
}

export function consumptionHealthNotice(change) {
  if (!change) return 'Health: unchanged.';
  return `Health: ${change > 0 ? '+' : '−'}${Math.abs(change)} ${Math.abs(change) === 1 ? 'heart' : 'hearts'}.`;
}
