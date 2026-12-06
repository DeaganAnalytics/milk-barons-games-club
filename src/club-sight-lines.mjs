import {characterAttributes} from './attributes.mjs';

export const clubSightLines = [
  ['baronDance', 'Is the Baron... dancing? Good meadows. So much jiggling.'],
  ['milo', "A man dressed in rags scurries along the wall. Doesn't he look familiar?"],
  ['ladies', "Two wealthy, beautiful and sophisticated ladies gossip in the corner. Well out of your league. Perhaps say hello?"],
  ['pool', "An entire swimming pool filled with pure milk. Such extravagance! Wait... where are those young ladies' clothes?!"],
  ['pillory', 'A plainly dressed woman is trapped in a pillory. A ridiculous man in a top hat waves at you. Perhaps investigate?'],
  ['danceFloor', 'Two young women, a drunken guard and a man dressed as a giant milk bottle are dancing away. Perhaps you should join in?']
];

export function poolFirstSightNarration(attributes = characterAttributes) {
  return attributes.keenSenses === 'Low'
    ? 'An entire swimming pool filled with pure milk. Such extravagance!'
    : clubSightLines.find(([key]) => key === 'pool')[1];
}
