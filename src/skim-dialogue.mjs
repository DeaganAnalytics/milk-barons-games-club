import {createCharacterKnowledge} from './character-knowledge.mjs';
import {recognitionIntroduction} from './recognition-dialogue.mjs';
export const skimId = 'edmund-vale';

const unknownGreetings = [
  ['Just a humble janitor, my lord.', 'attentive'],
  ['Nobody important here, sir.', 'conspiratorial'],
  ['Please move along. Nothing of political significance here.', 'exasperated'],
  ['Have we met? No. Definitely not.', 'conspiratorial'],
  ["A magnificent establishment, isn't it? Absolutely magnificent.", 'attentive'],
  ['I have no statement to make at this time.', 'distressed'],
  ['All enquiries should be directed to management.', 'conspiratorial'],
  ['I can neither confirm nor deny the presence of milk spillage.', 'conspiratorial'],
  ['Just a janitor, sir. Nothing newsworthy.', 'attentive']
];

const confirmedGreetings = [
  "Oh, milkin hell. It's you again.", 'Keep your voice down, kid.',
  'What now? Another question about parliament?', "Please don't use my surname.",
  "I'm working, kid. Some of us don't have wealthy parents.",
  "If anyone asks, we're discussing cleaning products.",
  ['From parliamentary debates to milk stains. What a career.', 'wistful'],
  ["Unless you're here to announce an election, I'm busy.", 'exasperated'],
  ['I used to have people who did this for me, kid.', 'wistful'],
  ['Another day serving the electorate. With a mop.', 'exasperated'],
  ["I'd resign, but apparently that's not an option.", 'wistful'],
  ["I've survived three leadership challenges. I can survive this.", 'exasperated'],
  ["I hope you're not conducting an opinion poll.", 'conspiratorial'],
  ['If anyone asks, this is a community engagement exercise.', 'conspiratorial']
];

const greetingDetails = greeting => Array.isArray(greeting)
  ? {text: greeting[0], mood: greeting[1]}
  : {text: greeting, mood: 'attentive'};

const reply = (label, next) => ({label, next, playerMood: 'attentive'});
const say = (text, replies = [], extras = {}) => ({
  text, mood: 'attentive', replies, mustContinue: replies.length > 0, ...extras
});
const more = next => [reply('Continue', next)];
const exchange = (lines, ending = []) => lines.reduceRight((replies, [label, text, extras]) =>
  [{...reply(label, say(text, replies, extras)), ...(extras?.playerMood ? {playerMood:extras.playerMood} : {})}], ending)[0];

const distressed = {mood: 'distressed'};
const lookingAround = {mood: 'conspiratorial', direction: 'Skim looks around.'};
const whisper = {...distressed, direction: 'Whispers.'};

const returnTopics = [
  ['janitor', [
    ['Are you any good at being a janitor?', 'Under my leadership, this establishment has experienced a thirty-seven per cent reduction in visible milk spillage.'],
    ["So you're good at mopping?", 'I prefer to describe it as delivering measurable outcomes in sanitation.'],
    ['Right.', 'I had a press secretary who used to make these things sound impressive.', {mood: 'wistful'}]
  ]],
  ['election', [
    ['How close were you to winning the election?', 'We were ahead in every major poll.'],
    ['What happened?', 'The polls were abolished.', distressed],
    ['And the election?', 'Postponed.'],
    ['Until when?', 'The restoration of favourable polling conditions.', {mood: 'exasperated'}]
  ]],
  ['party', [
    ['What happened to the rest of your party?', 'Some retired. Some emigrated. Some discovered a profound admiration for the Milk Baron.', {mood: 'conspiratorial'}],
    ['What about you?', 'I discovered a profound admiration for cleaning products.', {mood: 'exasperated'}]
  ]],
  ['salary', [
    ['Do you get paid much?', 'I receive a competitive salary.'],
    ['Competitive with what?', 'Starvation.', {mood: 'exasperated'}],
    ["Can't you resign?", 'I have been informed that I am extremely passionate about my work.', distressed]
  ]],
  ['milo', [
    ['I met Milo.', 'Oh, that ploughing idiot.', {mood: 'exasperated'}],
    ['You know him?', 'Of course I know him. He was shouting “Where\'s my milk?” outside parliament for six months.'],
    ["Didn't you agree with him?", 'Broadly, yes. But we had a comprehensive, costed milk distribution policy.', {mood: 'wistful'}],
    ['His slogan was catchier.', 'Yes, thank you. My electoral strategist said much the same thing.', {mood: 'exasperated'}]
  ]],
  ['elias', [
    ['What do you think of Elias?', 'An extraordinarily capable administrator.'],
    ['Really?', 'The man dismantled my entire political career and processed my employment paperwork in the same afternoon.', distressed],
    ['Efficient.', 'Frighteningly so.', {mood: 'conspiratorial'}]
  ]],
  ['regret', [
    ['Do you regret opposing the Baron?', 'Every morning when I pick up this milkin mop.', {mood: 'exasperated'}],
    ["So you'd do things differently?", '...', {mood: 'wistful'}],
    ['Continue', "No, kid. I don't think I would.", {mood: 'wistful'}]
  ]]
];

export function createSkimConversation(hasSpokenToMilo = () => false, standing = () => ({}), knowledge = createCharacterKnowledge()) {
  let met = false;
  let restricted = false;
  let confirmed = false;
  let unknownIndex = 0;
  let confirmedIndex = 0;

  const singleTopics = new Set([
    'Why are all the guards cows?',
    'So your job is to clean up after the Baron?',
    "Do you think you'll ever return to politics?",
    'Do you still believe in democracy?',
    'Could you spare a few coins?'
  ]);
  const usedTopics = new Set();
  function menu(text, returning = false, mood = 'attentive') {
    const back = more(() => menu(text, returning));
    const followups = returning ? returnTopics
      .filter(([id]) => (!restricted || ['janitor', 'salary'].includes(id)) && !usedTopics.has(id) && (id !== 'party' || usedTopics.has('election'))
        && (id !== 'milo' || hasSpokenToMilo()))
      .map(([id, lines]) => {
        const topicLines = restricted && id === 'janitor' ? [...lines.slice(0,-1),
          ['Right.', "It's a mop, kid. Of course I'm good at it.", {mood:'exasperated'}]] : lines;
        const option = exchange(topicLines, back);
        return {...option, next: () => {
          usedTopics.add(id);
          return option.next;
        }};
      }) : [];
    const {coins, karma} = standing();
    const oneTime = (id, label, next) => reply(label, () => {
      usedTopics.add(id);
      return next;
    });
    if (returning && !usedTopics.has('myLord')) {
      const responses = [
        exchange([
          ['You can just call me Pip.', 'Thank you, kid. Unfortunately, management insists otherwise.'],
          ["Even when nobody's listening?", 'There is always somebody listening.', lookingAround]
        ], back),
        exchange([
          ["Actually, I quite like being called 'my lord'.", 'Of course you do.', {mood: 'exasperated'}],
          ['Say it again.', 'Whatever pleases you, my lord.'],
          ['Continue', 'Another promising young tyrant.', {...whisper, enterAction: 'skimEnjoyStatus'}]
        ], back),
        exchange([
          ['Who came up with that rule?', 'The Baron believes that every patron should feel like royalty.'],
          ["That's rather nice of him.", "Particularly when you're paying for the privilege."],
          ['What about the employees?', 'Well, every aristocracy needs a peasantry.', {mood: 'wistful'}]
        ], back)
      ];
      const topic = exchange([
        ["Why do you keep calling me 'my lord'?", 'Employees are required to address patrons with the utmost respect.'],
        ["But I'm not a lord.", restricted ? "A minor inconvenience that management has chosen to overlook." : "Yes, and I'm not a ploughing janitor. Yet here we are.", {mood: 'exasperated'}]
      ], responses);
      followups.push(oneTime('myLord', topic.label, topic.next));
    }
    if (returning && !usedTopics.has('falseSpill')) {
      followups.push(oneTime('falseSpill', "[Lie] Thank the Cow you're here! There's been a milk spillage over there.",
        say('How much milk?!', [
          reply('Quite a lot.', say('Milkin hell. Out of my way, kid!', [], {mood: 'exasperated', action: 'skimFalseSpill'}))
        ], distressed)));
    }
    if (returning && coins > 100 && karma < 0 && !usedTopics.has('patronisingTip')) {
      followups.push(oneTime('patronisingTip', 'Keep up the good work, janitor.',
        say("I see you're fitting in nicely.", [], {mood: 'exasperated', enterAction: 'tipSkim'})));
    }
    return {...say(text, [
      exchange([
        ['So your job is to clean up after the Baron?', 'Correct.'],
        ['That must be humiliating.', 'Not at all! It is an extraordinary privilege to serve such a magnificent individual.'],
        ['Really?', restricted ? 'The fat swine spills more milk than most families drink in a week.' : 'The fat swine spills more milk than my entire electorate used to receive.', {...lookingAround, mood: restricted ? 'conspiratorial' : lookingAround.mood, direction: 'The janitor looks around and whispers.'}],
        ['What?!', "I SAID HE'S A MAGNIFICENT INDIVIDUAL!", {mood: 'exasperated', ...(restricted ? {playerMood:'alarmed'} : {})}]
      ], back),
      exchange([
        ["Do you think you'll ever return to politics?", 'Politics? Me? Good meadows, no!', distressed],
        ['But you were quite popular.', "Yes. I've since learnt the dangers of popularity.", {mood: 'wistful'}],
        ["My dad said you should've been Prime Minister.", 'Your father sounds like an intelligent man.'],
        ['Should I tell the Baron that?', 'Your father sounds like a dangerously misinformed individual.', distressed]
      ], back),
      exchange([
        ['Do you still believe in democracy?', 'Of course! Our current system is a shining example of democratic governance.'],
        ['But you used to say the Baron had too much influence.', 'Did I?'],
        ['It was your campaign slogan.', 'Was it?'],
        ['My parents still have the poster.', 'Tell them to burn it.', whisper]
      ], back),
      exchange([
        ['Why are all the guards cows?', "Oh, for milk's sake, they're obviously..."],
        ['Continue', '...exceptionally well-trained security personnel.', lookingAround],
        ['But the horns?', 'Decorative.'],
        ['And the tails?', 'Traditional.'],
        ['And the mooing?', 'Regional accents.'],
        ["You don't actually believe that, do you?", 'I believe in continued employment.']
      ], back),
      exchange(restricted ? [
        ['Could you spare a few coins?', "Kid, I'm a janitor.", {mood:'exasperated'}],
        ["But you've got a job.", 'I can afford to be a janitor, kid. Not much else.', {mood:'wistful', playerMood:'thinking'}]
      ] : [
        ['Could you spare a few coins?', "Kid, I'm a janitor."],
        ['But you used to be a politician!', 'An opposition politician.'],
        ["What's the difference?", 'About twelve million florins and a holiday residence.']
      ], back),
      ...followups,
      exchange([
        ["I'll leave you to it.", 'Thank the Cow.'],
        ['Continue', 'Ahem. Thank you, my lord.']
      ])
    ].filter(option => !restricted || !["Do you think you'll ever return to politics?", 'Do you still believe in democracy?'].includes(option.label))
      .filter(option => !singleTopics.has(option.label) || !usedTopics.has(option.label))
      .map(option => {
        if (option.label === "I'll leave you to it.") return {...option, conversationExit: true};
        if (!singleTopics.has(option.label)) return option;
        return {...option, next: () => {
          usedTopics.add(option.label);
          return option.next;
        }};
      })), mood, linDepartureMenu: true};
  }

  function spillFollowup() {
    const {coins, karma} = standing();
    const back = more(() => menu("If anyone asks, we're discussing cleaning products.", true));
    return say('Thanks a lot, kid. Almost got me fired.', [
      exchange([
        ["I'm genuinely sorry. I didn't think you'd get in trouble.", 'Yes, well, thinking before acting is a skill that appears to be in short supply around here.', {mood: 'exasperated'}],
        ["It won't happen again.", 'I appreciate that, kid.', {enterAction: 'skimSpillApology'}]
      ], back),
      exchange([
        ["Hahahaha! You should've seen how fast you ran!", restricted ? 'Yes, kid. Unemployment is particularly amusing.' : 'Yes, hilarious. The former opposition leader running around with a ploughing mop.', {mood: 'exasperated'}],
        ['Hahahaha!', restricted ? "Oh, for milk's sake." : "I'm beginning to understand why your parents' generation had such concerns about the future.", {mood: 'exasperated', enterAction: 'skimSpillLaughter'}]
      ], back),
      ...(karma < 0 ? [exchange([
        ["Perhaps if you were a better janitor, you wouldn't have to worry about being fired.", restricted ? 'Have you ever worked a day in your life?' : 'I used to represent hundreds of thousands of people.', {mood: restricted ? 'exasperated' : 'distressed'}],
        [restricted ? 'How hard can it be to use a mop?' : 'And now you represent a bucket and mop.', restricted ? "I'd happily let you find out." : "You'd make an excellent member of the Baron's cabinet.", {mood: 'exasperated', enterAction: 'skimSpillInsult'}]
      ], back)] : []),
      exchange([
        ['Sounds like a you problem.', 'Spoken like a true government minister.', {mood: 'exasperated'}],
        ['Anyway...', "Yes, let's move on. Apparently my concerns aren't worthy of parliamentary time."]
      ], back),
      ...(coins >= 10 && karma > -2 ? [exchange([
        ["Look, I'm sorry. Here, take this for your troubles.", "You're compensating someone for the consequences of your own actions?", {mood: 'distressed'}],
        ['Yes?', "Good meadows. You'd never survive in politics.", {mood: 'wistful'}],
        ['Do you want the money or not?', "Of course I milkin do. I'm a janitor.", {enterAction: 'skimSpillCompensation'}]
      ], back)] : [])
    ], {mood: 'exasperated'});
  }

  return function open(followUpOnSpill = false) {
    if (followUpOnSpill) return spillFollowup();
    if (restricted) {
      const {text,mood}=greetingDetails(unknownGreetings[unknownIndex++ % unknownGreetings.length]);
      return menu(text,true,mood);
    }
    if (!met && knowledge.recognitionMask()) {
      met = true; restricted = true;
      return recognitionIntroduction('skim', knowledge.recognitionMask(), () => menu('Just a humble janitor, my lord.',true));
    }
    if (confirmed) {
      const {text, mood} = greetingDetails(confirmedGreetings[confirmedIndex++ % confirmedGreetings.length]);
      return menu(text, true, mood);
    }

    const recognition = exchange([
      ["You're Edmund Skim!", 'Damn it.', {...whisper, mood: 'exasperated'}],
      ['Continue', 'I mean, get dem it... Ahem. Get to it. Must get to it.', distressed],
      ['I can call over the Baron.', 'NO!', {mood: 'exasperated', direction: 'Whispers.'}],
      ['What?', 'No need to disturb such a magnificent gentleman.', {...distressed, mood: 'conspiratorial'}],
      ['So you are Edmund Skim?', 'Yes! Now keep your ploughing voice down!', {...whisper, mood: 'conspiratorial', learns:'skimRecognised'}],
      ['What happened to you?', 'A career change.', {mood: 'wistful'}],
      ['From opposition leader to janitor?', 'An involuntary career change.', {mood: 'wistful'}],
      ['But you nearly won the election!', 'Yes. That was apparently the problem.', {mood: 'wistful'}]
    ], more(() => {
      confirmed = true;
      knowledge.skimRecognised = true;
      return menu('Keep your voice down, kid.');
    }));
    const retry = reply('Actually, I do recognise you.', () => denial);
    const lookalike = exchange([
      ['No, I definitely recognise you.', '...', distressed],
      ['You used to be the opposition leader! My parents voted for you!', 'Me? Must be a lookalike.', distressed]
    ], [recognition, exchange([
      ['Oh yeah, I guess all janitors look alike.', 'Wow. You actually are that stupid, kid.', {mood: 'exasperated'}],
      ['What?', 'Nothing, my lord. A pleasure serving you.', {mustContinue: false}]
    ], [retry])]);
    const denial = say("No, no. I'm just a janitor.", [
      reply("Maybe I'm mistaken.", say('That you are, my lord.', [retry], {mustContinue: false, mood: 'conspiratorial'})),
      lookalike
    ], {mood: 'conspiratorial'});
    if (met) {
      const {text, mood} = greetingDetails(unknownGreetings[unknownIndex++ % unknownGreetings.length]);
      return say(text, [reply('Hey, I recognise you!', denial)], {mood, mustContinue: false});
    }

    met = true;
    return say('Hey, I recognise you!', more(denial), {speaker: 'Pip'});
  };
}
