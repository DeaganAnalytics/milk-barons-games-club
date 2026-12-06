import {characterAttributes} from './attributes.mjs';

export function recognitionMask(amnesiac = false, attributes = characterAttributes) {
  return Number(amnesiac) * 4 + Number(attributes.intelligence === 'Low') * 2 + Number(attributes.keenSenses === 'Low');
}

export function createCharacterKnowledge(attributes = () => characterAttributes) {
  const state = {
    amnesiac: false, skimRecognised: false, miloName: false, miloCampaign: false,
    miloMistreatment: false, politicianProfession: false, staffNames: new Set(),
    recognitionMask: () => recognitionMask(state.amnesiac, attributes()),
    title(id, fallback) {
      const staff = {
        'male-waiter': ['Waiter','Feta'], 'handlebar-waiter': ['Waiter','Bull'],
        'martini-waiter': ['Waiter','Sterling'], 'blonde-waitress': ['Waitress','Brie'],
        'female-waiter': ['Waitress','Genevieve'], 'lin-waitress': ['Waitress','Lin']
      };
      if (staff[id]) return staff[id][Number(state.staffNames.has(id))];
      if (id === 'edmund-vale') return state.skimRecognised ? 'Edmund Skim' : 'Janitor';
      if (id === 'milo') return state.miloName ? 'Milo' : 'Man in Rags';
      if (id === 'slot-politician') return state.politicianProfession ? 'Weary Politician' : 'Weary Gambler';
      const lowSenses = attributes().keenSenses === 'Low';
      if (id === 'guard') return lowSenses ? 'Guard' : 'Bull Guard';
      if (id === 'lifeguard') return lowSenses ? 'Lifeguard' : 'Bull Lifeguard';
      if (id === 'dancer-guard') return lowSenses ? 'Off-Duty Guard' : 'Off-Duty Bull Guard';
      return fallback;
    }
  };
  return state;
}

// Each row is Pip's selectable words, his portrait, the response and its portrait.
// Continue rows preserve consecutive NPC screens without inventing Pip dialogue.
export function recognitionExchange(rows, end) {
  let replies = end?.responseChoices ?? [{label:'Continue', next:end, playerMood:'attentive'}];
  for (const [label, playerMood, text, mood, details = {}] of [...rows].reverse()) {
    const node = {text, mood, replies, ...details};
    replies = [{label, playerMood, next:node}];
  }
  return {text:'', replies};
}
