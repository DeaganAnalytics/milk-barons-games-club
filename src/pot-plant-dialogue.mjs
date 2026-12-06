import {selectSearchOutcome, applySearchMight} from './search-attributes.mjs';
import {characterAttributes} from './attributes.mjs';
import {WINNING_COINS} from './coins.mjs';

// One factory per playthrough; all plants share discoveries, not search state.
export const plantOpenings = [
  "You see a pot plant. Wait a minute... is there something in there?",
  "Something appears to be poking out of the soil.",
  "You notice something unusual amongst the roots.",
  "You could have sworn you saw something shiny in there.",
  "A rather ordinary pot plant. Or is it?",
  "Something beneath the foliage catches your eye.",
  "The soil looks as though it's been disturbed recently.",
  "You have a strange feeling about this pot plant.",
  "Is that something buried beneath the leaves?",
  "You find yourself inexplicably drawn to this pot plant.",
  "Another pot plant. Perhaps there's money in this one too.",
  "You wonder whether this pot plant is also hiding someone's fortune.",
  "You've developed a newfound interest in horticulture.",
  "You begin to understand the financial appeal of gardening."
];

// Weight, narration, selectable Pip response, portrait, coin delta, health delta.
export const plantOutcomes = [
  [10, "You rummage through the soil but find nothing of interest.", "Well, that was a waste of time.", 'exasperated'],
  [6, "You pull out a rather substantial weed.", "Perhaps they'll pay me for gardening.", 'thinking'],
  [6, "You pull out what appears to be a token. It's made of plastic and promptly snaps in half.", "I've been counterfeited!", 'exasperated'],
  [4, "You pull out a shiny milk bottle cap.", "Wrong currency.", 'attentive'],
  [4, "You uncover a rather impressive earthworm.", "Sorry to disturb you, sir.", 'sorry'],
  [4, 'You discover a folded piece of paper. It reads: "Better luck next time."', "Oh, very funny.", 'exasperated'],
  [4, "You pull out a small pebble that looked considerably more valuable when it was buried.", "My fortune awaits elsewhere.", 'attentive'],
  [3, "You discover a small plastic cow buried in the soil.", "A miniature dairy empire!", 'happy'],
  [3, 'You pull out a plant label. It reads: "Plant."', "Fascinating.", 'attentive'],
  [3, "You discover an IOU for 50 tokens, signed by someone named Brian.", "Who the hell is Brian?", 'thinking'],
  [3, "You pull on something buried in the soil. It turns out to be part of the plant.", "I should probably stop doing that.", 'sorry'],
  [15, "You uncover a token buried in the soil.", "Every little bit counts!", 'happy', 1],
  [8, "You find two tokens nestled among the roots.", "Double the excitement!", 'happy', 2],
  [3, "You discover 10 tokens buried beneath the plant.", "Who needs gambling?", 'happy', 10],
  [1, "You uncover a concealed stash of 25 tokens.", "I'm a professional gardener now.", 'happy', 25],
  [8, "You accidentally drop a token into the pot. Despite your best efforts, you cannot find it.", "How did I manage that?", 'thinking', -1],
  [5, "You accidentally drop two tokens into the soil. They are nowhere to be found.", "This is going poorly.", 'worried', -2],
  [3, "In your enthusiasm, you somehow manage to lose five tokens in the pot plant.", "Even the plants are robbing me!", 'exasperated', -5],
  [5, "You prick your finger on a thorn.", "Ouch! Stupid plant.", 'exasperated', 0, -.5],
  [2, "You cut your finger on a piece of broken glass buried in the soil.", "Who maintains these things?!", 'alarmed', 0, -1]
];

export function createPlantDialogue({random = Math.random, balance = () => 100, attributes = () => characterAttributes} = {}) {
  const searched = new Set();
  let foundTokens = false, foundBrian = false, usedLossCallback = false;
  const closeReply = (label, playerMood) => ({label, playerMood, conversationExit: true, next: null});
  const node = (text, replies) => ({text, mood: 'attentive', playerMood: replies[0].playerMood, exactPlayerPortrait: true, mustContinue: true, replies});
  return function opening(target) {
    if (searched.has(target.plantId)) return node("You've already searched this pot plant.", [closeReply('Moving on.', 'attentive')]);
    const text = plantOpenings[Math.floor(random() * (foundTokens ? 14 : 10))];
    return node(text, [
      {label: 'Try to pull it out.', playerMood: 'thinking', next: () => {
        // A stale button cannot roll or pay a second time.
        if (searched.has(target.plantId)) return opening(target);
        searched.add(target.plantId);
        const stats = attributes();
        let index = plantOutcomes.indexOf(selectSearchOutcome(plantOutcomes, 'plant', random(), stats));
        if (index === 9 && foundBrian) index = 0;
        if (index === 9) foundBrian = true;
        let [, narration, response, mood, coins = 0, hearts = 0] = applySearchMight(plantOutcomes[index], 'plant', stats);
        const requested = coins;
        coins = (coins < 0 ? -Math.min(-coins, balance()) : Math.min(coins, WINNING_COINS - balance())) || 0;
        if (requested < 0 && coins !== requested) {
          narration = coins === 0 ? "You search the soil but have no tokens to drop into the pot."
            : `You accidentally lose ${-coins === 1 ? 'a token' : `${-coins} tokens`} in the pot plant. Despite your best efforts, you cannot find ${-coins === 1 ? 'it' : 'them'}.`;
        }
        if (coins < 0 && foundTokens && !usedLossCallback) {
          response = "So that's how money gets in there...";
          mood = 'thinking'; usedLossCallback = true;
        }
        if (coins > 0) foundTokens = true;
        if (requested) narration += ` Coins: ${coins > 0 ? '+' : coins < 0 ? '−' : ''}₥${Math.abs(coins)}.`;
        if (hearts) narration += ` Health: −${-hearts} ${hearts === -1 ? 'heart' : 'hearts'}.`;
        target.plantResult = {coins, hearts};
        return {...node(narration, [closeReply(response, mood)]), enterAction: 'searchPotPlant'};
      }},
      closeReply('Leave it alone.', 'thinking')
    ]);
  };
}
