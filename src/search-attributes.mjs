import {characterAttributes} from './attributes.mjs';

// Classify from authored effects, before Might, capped balances or unique rerolls.
export function searchCategory(outcome) {
  const coins = outcome[4] ?? 0, hearts = outcome[5] ?? 0;
  return coins < 0 || hearts < 0 ? 'negative' : coins > 0 ? 'positive' : 'neutral';
}

export function searchWeights(outcomes, kind, attributes = characterAttributes) {
  const neutral = {Low: 65, Avg: 50, High: 35}[attributes.keenSenses ?? 'Avg'];
  const positiveShare = (kind === 'plant'
    ? {Low: .40, Avg: .54, High: .68}
    : {Low: .36, Avg: .50, High: .64})[attributes.dexterity ?? 'Avg'];
  // Exact original weights keep all-Avg seeded outcomes and boundaries unchanged.
  if (neutral === 50 && (attributes.dexterity ?? 'Avg') === 'Avg') return outcomes.map(row => row[0]);
  const totals = {neutral: 0, positive: 0, negative: 0};
  for (const row of outcomes) totals[searchCategory(row)] += row[0];
  const target = {neutral, positive: (100 - neutral) * positiveShare, negative: (100 - neutral) * (1 - positiveShare)};
  return outcomes.map(row => row[0] * target[searchCategory(row)] / totals[searchCategory(row)]);
}

export function selectSearchOutcome(outcomes, kind, roll, attributes = characterAttributes) {
  const weights = searchWeights(outcomes, kind, attributes);
  let remaining = roll * 100;
  const index = weights.findIndex(weight => (remaining -= weight) < 0);
  return outcomes[index < 0 ? outcomes.length - 1 : index];
}

const uninjured = {
  plant: ['A thorn presses against your finger but fails to break the skin.', "Is that the best you've got?", 'happy'],
  banner: ['A golden mounting pin grazes your finger without injuring you.', 'Even the drawing pins are made of gold.', 'thinking'],
  tapestry: ['Your hand brushes against a concealed mounting hook but remains unscathed.', "I hope I haven't damaged the hook.", 'thinking'],
  entrance: ['You catch your finger in the door handle but escape uninjured.', 'Stupid door.', 'exasperated']
};

export function applySearchMight(outcome, kind, attributes = characterAttributes) {
  const hearts = outcome[5] ?? 0;
  if (hearts >= 0 || !attributes.might || attributes.might === 'Avg') return outcome;
  const modified = [...outcome];
  modified[5] = attributes.might === 'Low' ? hearts - .5 : Math.min(0, hearts + .5);
  if (attributes.might === 'High' && hearts === -.5) {
    [modified[1], modified[2], modified[3]] = uninjured[kind];
  }
  return modified;
}
