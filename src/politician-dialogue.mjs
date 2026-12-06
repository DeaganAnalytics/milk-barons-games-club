import {createCharacterKnowledge} from './character-knowledge.mjs';
import {recognitionIntroduction} from './recognition-dialogue.mjs';
import {characterAttributes} from './attributes.mjs';

export const politicianId = 'slot-politician';
export const politicianMoods = ['weary', 'irritated', 'skeptical', 'smug', 'angry'];

const greetings = [
  ['Another day, another expenditure of public funds.', 'weary'],
  ["Go away! Can't you see I'm busy?", 'irritated'],
  ["Not now! I'm conducting important government business.", 'irritated'],
  ['Ah, a constituent. How unfortunate.', 'smug'],
  ['Please, no questions about the milk shortage.', 'skeptical']
];

const reply = (label, next, playerMood = 'attentive') => ({label, next, playerMood});
const say = (text, mood, replies, details) => ({text, mood, replies, mustContinue: Boolean(replies?.length), ...details});

export function politicianAssaultDamage(might = 'Avg') {
  return {Low: 1, Avg: .5, High: 0}[might];
}

export function createPoliticianConversation(getKarma, random = Math.random, {
  attributes = () => characterAttributes, communist = () => false,
  onPopulistChoice = () => {}, onThreat = () => {}, knowledge = createCharacterKnowledge()
} = {}) {
  let greetingIndex = 0;
  let blackmailed = false;
  const completed = new Set();

  return function open() {
    if (blackmailed) {
      return say('Go away. We have nothing more to discuss.', 'irritated', [], {
        autoCloseMs: 3200, mustContinue: true
      });
    }
    const [greeting, mood] = greetings[greetingIndex++ % greetings.length];

    const more = next => [reply('Continue', next)];
    function exchange(rows, end) {
      let next = end;
      for (const [label, playerMood, text, mood] of [...rows].reverse()) {
        next = reply(label, say(text, mood, next ? [next] : more(menu)), playerMood);
      }
      return next;
    }
    function consume(hostile = false, populist = false) {
      if (completed.has('money')) return false;
      completed.add('money');
      if (hostile) { blackmailed = true; onThreat(); }
      if (populist) onPopulistChoice();
      return true;
    }
    function assault(might, text = 'Away from me, peasant!', mood = 'angry') {
      const after = might === 'High' ? more(say('OW! MY HAND!', 'angry', [
        reply('Shall we reconsider my proposal?', say('GET AWAY FROM ME!', 'angry', []), 'happy')
      ])) : [];
      return say(text, mood, after, {
        direction: 'The politician hits Pip.', playerMood: 'alarmed', enterAction: 'politicianHit'
      });
    }
    function moneyOptions() {
      const {eloquence = 'Avg', intelligence = 'Avg', might = 'Avg'} = attributes();
      const combined = eloquence === 'High' && intelligence === 'High';
      let outcomeResolved = false;
      const blackmailOutcome = () => {
        if (outcomeResolved) return null;
        outcomeResolved = true;
        const success = random() < (combined ? .9 : {Low: .25, Avg: .5, High: .75}[eloquence]);
        if (success) return say(combined
          ? "Excellent. A satisfied constituent. I'll put that in my annual report."
          : "What's one more bribe? Here, take it and leave.", combined ? 'smug' : 'weary', [], {action: 'politicianBribe'});
        const hit = assault(might);
        return combined ? say('Public consultation does not oblige the government to listen to the public.', 'irritated', more(hit)) : hit;
      };
      const blackmailLabel = combined ? 'Surely you could justify a small payment to me as public consultation?'
        : eloquence === 'Low' ? "Give me some money or I'll tell everyone! I'm serious!"
          : eloquence === 'High' ? 'Surely ₥10 is a modest expense compared with the cost of a parliamentary inquiry into your gambling habits?'
            : "I'll tell people about what you're doing. Consider it buying my silence.";
      const choices = [reply('Oh, okay.', () => consume() ? menu() : null, 'sorry'),
        reply(blackmailLabel, () => {
          if (!consume(true)) return null;
          return combined ? say("But I haven't consulted you.", 'skeptical', [
            reply("I've expressed a concern and you're considering a response. All that remains is the government expenditure.", blackmailOutcome, 'happy')
          ]) : blackmailOutcome();
        }, combined ? 'thinking' : eloquence === 'Low' ? 'worried' : 'attentive')];
      if (might === 'Low') choices.push(reply("Give me some money or I'll make you regret it!", () => {
        if (!consume(true)) return null;
        return say('Physically or financially?', 'skeptical', [
          reply('Physically!', assault(might, 'Oh, thank the Cow.', 'smug'), 'attentive')
        ]);
      }));
      if (might === 'High') {
        const label = intelligence === 'Low' ? "Give me money or I'll hit you!"
          : intelligence === 'High' ? "As a taxpayer, I believe I'm entitled to a return on my investment."
            : 'You can either part with a few tokens or a few teeth. Your choice.';
        const intimidationOutcome = () => {
          if (outcomeResolved) return null;
          outcomeResolved = true;
          if (random() >= {Low: .6, Avg: .75, High: .9}[intelligence]) return assault(might);
          if (intelligence === 'High') return say('Very well! Consider it a tax rebate.', 'weary', more(
            say('A ONE-OFF tax rebate!', 'angry', [], {action: 'politicianBribe'})
          ));
          return say(intelligence === 'Low' ? 'Fine! Here, take it!' : 'Fine! Considerably cheaper than dental treatment.',
            intelligence === 'Low' ? 'weary' : 'irritated', [], {action: 'politicianBribe'});
        };
        choices.push(reply(label, () => {
          if (!consume(true)) return null;
          return intelligence === 'High' ? say("That's not how taxation works!", 'irritated', [
            reply('Would you prefer a demonstration of direct democracy?', intimidationOutcome, 'happy')
          ]) : intimidationOutcome();
        }));
      }
      const curdist = communist();
      const ideology = curdist ? [
        ['That money belongs to the workers! It should be redistributed amongst the peasants!', 'attentive', 'It is being redistributed.', 'smug'],
        ['To the workers?', 'thinking', 'To the owners of this establishment.', 'smug'],
        ["That's not what I meant!", 'exasperated', "Redistribution is rarely to everybody's satisfaction.", 'weary']
      ] : [
        ['Hardworking stickmen can barely afford to put milk on the table, and here you are gambling away their taxes!', 'exasperated', 'Yes, yes. What do you propose I do about it?', 'irritated'],
        ['Give the taxpayers their money back! You could start with me!', 'attentive', "Then I'd have to establish a department to administer the repayments. Imagine the expense!", 'skeptical'],
        ["You're unbullievable.", 'exasperated', 'Public administration is considerably more complicated than peasants appreciate.', 'smug']
      ];
      const ideologicalChoice = exchange(ideology);
      const firstResponse = ideologicalChoice.next;
      ideologicalChoice.next = () => consume(false, !curdist) ? firstResponse : null;
      choices.push(ideologicalChoice);
      return choices;
    }

    function menu() {
      const finish = (topic, text, mood) => say(text, mood, [reply('Continue', () => {
        completed.add(topic);
        return menu();
      })]);
      const replies = [];
      if (!completed.has('taxpayer')) {
        replies.push(reply("Hey! I've seen you on TV!", say('What? Damn it, lost again.', 'irritated', [
          reply("Aren't you a senator or something?", say('What? Yes, yes. Minister of Rural Affairs.', 'weary', [
            reply("Is that your money you're gambling with?", say('In a manner of speaking.', 'skeptical', [
              reply('Huh? What do you mean?', say("Well, I'm still a taxpayer, aren't I?", 'smug', [
                reply("You're gambling with taxpayer money?", finish('taxpayer', "Of course. I've already lost all of mine.", 'weary'), 'alarmed'),
                reply("I don't understand.", say('Peasants rarely do.', 'smug', [
                  reply('Continue', finish('taxpayer', 'Your responsibility is to pay taxes. Mine is to spend them.', 'smug'))
                ]), 'thinking')
              ]), 'thinking')
            ]), 'thinking')
          ]), 'thinking')
        ])));
      }
      if (!completed.has('taxpayer')) {
        const original = replies[0];
        const profession = original.next.replies[0].next;
        profession.learns = 'politicianProfession';
        if (knowledge.politicianProfession) replies[0] = profession.replies[0];
        else if (knowledge.recognitionMask()) {
          const shared = profession.replies[0];
          replies[0] = recognitionIntroduction('politician',knowledge.recognitionMask(),{responseChoices:[shared]}).replies[0];
        }
      }
      if (!completed.has('duration')) {
        replies.push(reply('How long have you been here?', say("I don't know. Eight?", 'skeptical', [
          reply('Eight hours?', finish('duration', 'Eight days.', 'weary'), 'thinking')
        ]), 'thinking'));
      }
      if (completed.has('taxpayer') && !completed.has('responsibility')) {
        replies.push(reply("Don't you feel bad gambling with taxpayers' money?", say('I feel worse about having to pay tax.', 'irritated', [
          reply("You're a bad person.", () => getKarma() < 0
            ? finish('responsibility', "You're one to talk. I've seen your behaviour around the club.", 'skeptical')
            : finish('responsibility', "It's easy to be moral when you're poor.", 'smug'))
        ]), 'thinking'));
      }
      if (completed.has('taxpayer') && !completed.has('money')) {
        replies.push(reply('Can I have some money?', say('What? No!', 'irritated', moneyOptions())));
      }
      replies.push(reply("I'll leave you to it.", null));
      return say(greeting, mood, replies);
    }

    return menu();
  };
}
