export const ATTRIBUTE_LEVELS = ['Low', 'Avg', 'High'];
export const ATTRIBUTE_DEFINITIONS = [
  ['might', 'Might', 'Physical strength and damage resistance.'],
  ['intelligence', 'Intelligence', 'Reasoning and intellectual ability.'],
  ['lactoseTolerance', 'Lactose Tolerance', 'Milk recovery and dairy resistance.'],
  ['keenSenses', 'Keen Senses', 'Finding valuables and hidden opportunities.'],
  ['eloquence', 'Eloquence', 'Persuasion, charm and negotiation.'],
  ['dexterity', 'Dexterity', 'Pickpocketing, stealing and stealth.']
];

// Playthrough state: existing interactions continue to use their current behaviour.
export const characterAttributes = Object.fromEntries(ATTRIBUTE_DEFINITIONS.map(([id]) => [id, 'Avg']));
export function createAttributeAllocation(initial = characterAttributes) {
  let values = Object.fromEntries(ATTRIBUTE_DEFINITIONS.map(([id]) => [id, 'Avg']));
  const remaining = () => 1 - Object.values(values).reduce((sum, level) => sum + ATTRIBUTE_LEVELS.indexOf(level) - 1, 0);
  if (ATTRIBUTE_DEFINITIONS.every(([id]) => ATTRIBUTE_LEVELS.includes(initial?.[id]))) {
    const defaults = values;
    values = Object.fromEntries(ATTRIBUTE_DEFINITIONS.map(([id]) => [id, initial[id]]));
    if (remaining() < 0) values = defaults;
    // Only the six registered attributes belong to the allocation.
    values = Object.fromEntries(ATTRIBUTE_DEFINITIONS.map(([id]) => [id, values[id]]));
  }
  return {
    get values() { return {...values}; },
    get remaining() { return remaining(); },
    adjust(id, delta) {
      if (!(id in values) || ![-1, 1].includes(delta)) return false;
      const level = ATTRIBUTE_LEVELS.indexOf(values[id]) + delta;
      if (level < 0 || level > 2 || (delta > 0 && remaining() === 0)) return false;
      values[id] = ATTRIBUTE_LEVELS[level];
      return true;
    },
    randomize(random = Math.random) {
      const allocations = [];
      for (let code = 0; code < 3 ** ATTRIBUTE_DEFINITIONS.length; code++) {
        let digits = code, total = 0;
        const candidate = {};
        for (const [id] of ATTRIBUTE_DEFINITIONS) {
          const level = digits % 3;
          digits = Math.floor(digits / 3);
          total += level - 1;
          candidate[id] = ATTRIBUTE_LEVELS[level];
        }
        if (total === 1) allocations.push(candidate);
      }
      values = allocations[Math.floor(random() * allocations.length)];
    },
    reset() { for (const [id] of ATTRIBUTE_DEFINITIONS) values[id] = 'Avg'; },
    confirm() { Object.assign(characterAttributes, values); return {...values}; }
  };
}
