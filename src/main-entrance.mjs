import {selectSearchOutcome, applySearchMight} from './search-attributes.mjs';
import {characterAttributes} from './attributes.mjs';
import {WINNING_COINS} from './coins.mjs';
import {HALL_CENTER, NORTH_EDGE} from './room.mjs';

export const mainEntrance = {id: 'main-entrance', title: 'Main Entrance',
  x: HALL_CENTER.x, y: NORTH_EDGE + 206, radius: 24, interactionHalfWidth: 55};
export const mainEntrancePortrait = new URL('../assets/dialogue/main-entrance.webp', import.meta.url);

export const entranceOpenings = [
  "You approach the main entrance. The doors appear to be locked.",
  "You wonder whether you're permitted to leave the club.",
  "The entrance doesn't appear to double as an exit.",
  "You briefly contemplate abandoning your gambling career."
];

// Weight, exact narration, selectable Pip response, portrait, coins, hearts.
export const entranceOutcomes = [
  [15, "You try the door handle. It's locked.", "Worth a try.", 'attentive'],
  [10, 'You discover a small notice reading: "Members may leave at their leisure. Debtors may not."', "That's a rather important distinction.", 'exasperated'],
  [10, 'You discover a sign reading: "Emergency exit. Financial emergencies excluded."', "That's the only emergency I'm having!", 'exasperated'],
  [5, "You knock on the door. A voice from outside tells you that the club is open.", "YES, I'M ALREADY INSIDE!", 'exasperated'],
  [5, "You discover several deep scratch marks on the inside of the door.", "I wonder how long they were here.", 'worried'],
  [5, 'You discover a notice reading: "Thank you for visiting. We look forward to your eventual departure."', "Eventual?!", 'worried'],
  [15, "You discover a token lodged in the keyhole and manage to pull it out.", "Still locked though.", 'thinking', 1],
  [8, "You discover five tokens wedged between the door and its frame.", "I'm marginally closer to leaving.", 'happy', 5],
  [2, 'You discover an envelope containing 25 tokens. Written on it are the words: "Escape fund."', "I hope they made it.", 'happy', 25],
  [10, "You attempt to manipulate the lock using a token. It becomes lodged inside.", "That worked better in my head.", 'thinking', -1],
  [5, "You accidentally drop five tokens. They roll beneath the door and outside the club.", "Even my money is allowed to leave!", 'exasperated', -5],
  [3, "You accidentally spill 10 tokens beneath the door. You hear someone outside picking them up.", "THOSE ARE MINE!", 'alarmed', -10],
  [5, "You catch your finger in the door handle.", "Stupid door.", 'exasperated', 0, -.5],
  [2, "You attempt to force the door open with your shoulder. The door remains remarkably intact.", "At least I didn't damage any more property.", 'exasperated', 0, -1]
];

export function createEntranceDialogue({random = Math.random, balance = () => 100, attributes = () => characterAttributes} = {}) {
  let searched = false;
  const exit = (label, playerMood) => ({label, playerMood, conversationExit: true, next: null});
  const node = (text, replies) => ({text, mood: 'attentive', playerMood: replies[0].playerMood,
    exactPlayerPortrait: true, mustContinue: true, replies});
  return function opening(target) {
    if (searched) return node('The door remains locked.', [exit('Back to gambling, then.', 'attentive')]);
    return node(entranceOpenings[Math.floor(random() * entranceOpenings.length)], [
      {label: 'Try the door.', playerMood: 'thinking', next: () => {
        if (searched) return opening(target);
        searched = true;
        const stats = attributes();
        const outcome = selectSearchOutcome(entranceOutcomes, 'entrance', random(), stats);
        let [, text, response, mood, coins = 0, hearts = 0] = applySearchMight(outcome, 'entrance', stats);
        const requested = coins;
        coins = (coins < 0 ? -Math.min(-coins, balance()) : Math.min(coins, WINNING_COINS - balance())) || 0;
        if (requested < 0 && coins !== requested) {
          text = coins === 0 ? "You try the locked door, but have no tokens to lose."
            : text.replace(/(?:five|10) tokens/, `${-coins} ${coins === -1 ? 'token' : 'tokens'}`);
          if (coins === -1) text = text.replace(/\bThey roll\b/, 'It rolls').replace(/\bthem\b/g, 'it');
        }
        if (requested) text += ` Coins: ${coins > 0 ? '+' : coins < 0 ? '−' : ''}₥${Math.abs(coins)}.`;
        if (hearts) text += ` Health: −${-hearts} ${hearts === -1 ? 'heart' : 'hearts'}.`;
        target.entranceResult = {coins, hearts};
        return {...node(text, [exit(response, mood)]), enterAction: 'searchEntrance'};
      }},
      exit('Keep gambling.', 'thinking')
    ]);
  };
}
