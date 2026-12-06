import {selectSearchOutcome, applySearchMight} from './search-attributes.mjs';
import {characterAttributes} from './attributes.mjs';
import {WINNING_COINS} from './coins.mjs';
import {hallArtworkById} from './hall-artwork.mjs';

export const artworkOpenings = {
  banner: [
    "A crimson banner proudly displays a bottle of milk. You wonder what's behind it.",
    "You admire the club's rather unusual choice of heraldry.",
    "Something appears to be caught behind the banner.",
    "You wonder whether there's anything concealed behind the fabric."
  ],
  tapestry: [
    "An elaborate tapestry depicts what appears to be the Baron's coat of arms.",
    "You admire the ornate golden embroidery surrounding a bottle of milk.",
    "The tapestry looks disproportionately expensive for what it depicts.",
    "You notice something tucked amongst the decorative tassels."
  ]
};

// Weight, exact narration, selectable Pip response, portrait, coins, hearts, unique key.
export const artworkOutcomes = {
  banner: [
    [10, "You find nothing behind the banner.", "A very distinguished bottle of milk.", 'attentive'],
    [10, 'You discover something scratched into the wall behind the banner: "Rarat was here."', "What the milk is a Rarat?!", 'thinking', 0, 0, 'rarat'],
    [10, 'You discover an instruction stitched into the reverse: "In the event of a fire, save the banner before evacuating."', "What about the people?", 'worried'],
    [10, 'You discover a handwritten note reading: "The Baron is an idio-" ... The note has red stains.', "I think I'll put that back.", 'worried', 0, 0, 'red-note'],
    [10, "You discover a list of names. All but one have been crossed out. The remaining name is Brian.", "Good luck, Brian.", 'worried', 0, 0, 'brian-list'],
    [10, "You discover a token wedged behind the banner.", "Every little bit counts!", 'happy', 1],
    [8, "You discover a small pouch containing five tokens.", "Probably someone's loose change.", 'happy', 5],
    [5, "You discover 10 tokens concealed behind the banner.", "Why would someone leave these here?", 'happy', 10],
    [2, 'You discover a pouch containing 25 tokens. Attached is a note reading: "For emergencies."', "Well, I am in considerable debt.", 'happy', 25],
    [10, "You accidentally drop two tokens behind the banner. You cannot retrieve them.", "Oh, for MILK'S sake!", 'exasperated', -2],
    [5, "Whilst reaching behind the banner, you accidentally drop five tokens into a crevice in the wall.", "I didn't even place a bet!", 'exasperated', -5],
    [3, "You accidentally spill 10 tokens behind the banner. They fall somewhere beyond your reach.", "At least at the roulette table I have a chance of getting it back!", 'exasperated', -10],
    [5, "You prick your finger on a golden mounting pin.", "Even the decorations are dangerous!", 'exasperated', 0, -.5],
    [2, "A heavy golden mounting bracket comes loose and strikes you on the head.", "Why does everything have to be made of gold?!", 'exasperated', 0, -1]
  ],
  tapestry: [
    [5, "You find nothing behind the tapestry. You briefly consider how much it might be worth.", "I don't think it'll fit through the door.", 'thinking'],
    [10, 'You discover an embroidered dedication: "In loving memory of the Baron\'s first cow, Bella." Beneath it is a list of her titles and honours.', "She had titles?", 'thinking'],
    [10, "You discover a certificate exempting the tapestry from taxation on account of its cultural significance.", "Perhaps I should become a tapestry.", 'exasperated'],
    [10, "You discover that the tapestry is insured for ₥250,000. The policy specifically excludes damage caused by peasants.", "I think I've damaged enough of the Baron's property.", 'worried', 0, 0, 'insurance'],
    [7, "You discover a small plaque commemorating the craftsmen who gave their lives to complete this tapestry.", "Figuratively, I hope.", 'worried'],
    [3, "A golden tassel comes loose in your hand. You hastily tuck it back in.", "Please don't tell Elias.", 'alarmed'],
    [5, 'You discover a small empty pouch behind the tapestry. Attached is a note reading: "Emergency garlic. For use in the event of a vampire-related incident."', "Surely someone should have restocked this?", 'worried', 0, 0, 'emergency-garlic'],
    [10, "You discover two tokens tucked amongst the tassels.", "Art appreciation pays off!", 'happy', 2],
    [8, "You find a concealed pocket containing 10 tokens.", "I've always been passionate about the arts.", 'happy', 10],
    [5, "You discover a small velvet pouch containing 25 tokens.", "I wonder if there are any more tapestries.", 'happy', 25],
    [2, 'You discover an envelope containing 50 tokens. It reads: "Gratuity for the cleaners."', "Perhaps I should have become a janitor.", 'happy', 50],
    [10, "Whilst examining the tapestry, you accidentally drop five tokens into a fold in the fabric. You cannot retrieve them.", "Can't I just pull this thing off the wall?", 'exasperated', -5],
    [5, "You accidentally spill 10 tokens behind the tapestry. Retrieving them would require removing it from the wall.", "I'm not risking it.", 'worried', -10],
    [3, "A golden tassel catches on your coin pouch, spilling 25 tokens into an inaccessible gap behind the tapestry.", "TWENTY-FIVE TOKENS?! IT'S A PIECE OF FABRIC!", 'alarmed', -25],
    [5, "A concealed mounting hook scratches your hand.", "Does nobody inspect these things?!", 'exasperated', 0, -.5],
    [2, "Whilst attempting to lift the exceptionally heavy tapestry, you strain your back.", "How much gold is in this thing?!", 'exasperated', 0, -1]
  ]
};

export function createArtworkDialogue({random = Math.random, balance = () => 100, attributes = () => characterAttributes} = {}) {
  const searched = new Set(), discovered = new Set();
  const exit = (label, playerMood) => ({label, playerMood, conversationExit: true, next: null});
  const node = (text, replies) => ({text, mood: 'attentive', playerMood: replies[0].playerMood,
    exactPlayerPortrait: true, mustContinue: true, replies});
  return function opening(target) {
    const {kind} = hallArtworkById.get(target.id);
    if (searched.has(target.id)) return node(kind === 'banner'
      ? "You've already looked behind this banner." : "You've already examined this tapestry.", [exit('Moving on.', 'attentive')]);
    return node(artworkOpenings[kind][Math.floor(random() * 4)], [
      {label: kind === 'banner' ? 'Have a look behind it.' : 'Examine it more closely.', playerMood: 'thinking', next: () => {
        if (searched.has(target.id)) return opening(target);
        searched.add(target.id);
        const stats = attributes();
        const outcomes = artworkOutcomes[kind];
        let outcome = selectSearchOutcome(outcomes, kind, random(), stats);
        if (outcome[6] && discovered.has(outcome[6])) outcome = outcomes[0];
        if (outcome[6]) discovered.add(outcome[6]);
        let [, text, response, mood, coins = 0, hearts = 0] = applySearchMight(outcome, kind, stats);
        const requested = coins;
        coins = (coins < 0 ? -Math.min(-coins, balance()) : Math.min(coins, WINNING_COINS - balance())) || 0;
        if (requested < 0 && coins !== requested) {
          text = coins === 0 ? `You examine the ${kind}, but have no tokens to drop.`
            : text.replace(/(?:two|five|10|25) tokens/, `${-coins} ${coins === -1 ? 'token' : 'tokens'}`);
          if (coins === -1) text = text.replace(/\bthem\b/g, 'it').replace(/\bThey fall\b/, 'It falls');
        }
        if (requested) text += ` Coins: ${coins > 0 ? '+' : coins < 0 ? '−' : ''}₥${Math.abs(coins)}.`;
        if (hearts) text += ` Health: −${-hearts} ${hearts === -1 ? 'heart' : 'hearts'}.`;
        target.artworkResult = {coins, hearts};
        return {...node(text, [exit(response, mood)]), enterAction: 'searchArtwork'};
      }},
      exit('Leave it alone.', 'thinking')
    ]);
  };
}
