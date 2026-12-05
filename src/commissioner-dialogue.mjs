import {commissionerOpeningPaths, commissionerContext} from './commissioner-opening-dialogue.mjs';

export const commissionerMoods = ['sad', 'despondent', 'frowning', 'stressed', 'deadpan'];
const [sad, despondent, frowning, stressed, deadpan] = commissionerMoods;
const guardWarning = {
  text: "No, no, no! What a ridiculous claim! Spreading such rumours is a dangerous game!",
  character: 'pillory-attendant',
  mood: 'self-assured',
  replies: [{
    label: 'But she just said—', playerMood: 'alarmed', next: {
      text: "I... um... I'd rather not talk about it. I don't want to attract any more attention.",
      mood: stressed, replies: [], action: 'attendantMilkBalloon'
    }
  }]
};
export function createCommissionerConversation(getState = () => ({}), onOpeningKarma = () => {}, onPopulistChoice = () => {}) {
  let openingPath = null;
  let hostile = false;
  let playedAtCompletion = false;
  let postGameReactionSeen = false;
  let playedNow = false;
  let splatteredNow = false;
  let seenPoolNow = false;

  const menu = {text: '', mysticVisibilityMenu: true, mood: sad, replies: []};
  const back = [{label: 'Continue', playerMood: 'attentive', next: menu}];

  function exchange(steps, replies = back) {
    return steps.reduceRight((next, [label, text, mood, playerMood = 'thinking']) => ({
      label, playerMood, next: {text, mood, replies: next ? [next] : replies}
    }), null);
  }

  const introductionStart = [
    ['Who are you?', "I'm the Stickman Rights Commissioner. Or at least, I was.", sad],
    ['What happened?', 'I asked the Baron to increase milk rations for the poor. I thought if I presented enough evidence, he might listen.', sad],
    ['And he put you here?', 'He called it a public consultation exercise.', deadpan, 'alarmed']
  ];
  function completeOpening(path) {
    if (!openingPath) {
      openingPath = path;
      playedAtCompletion = playedNow;
      hostile ||= path === 'C' || playedNow;
      const adjustment = path === 'A3' || path === 'B' ? 1 : path === 'C' ? -2 : 0;
      if (adjustment) onOpeningKarma(adjustment);
    }
    return open(playedNow, splatteredNow, seenPoolNow);
  }

  function openingChoice(path) {
    const choice = exchange(commissionerOpeningPaths[path], [{label: 'Continue', playerMood: 'attentive', next: () => completeOpening(path)}]);
    if (path === 'E') {
      const response = choice.next;
      choice.next = () => { onPopulistChoice(); return response; };
    }
    return choice;
  }

  function introduction(played, splattered) {
    const {karma = 0, communist = false} = getState();
    const branches = [exchange([['A public consultation?', 'Apparently, the public is invited to express its opinion of my work through milk balloons.', frowning]],
      ['A1', 'A2', 'A3'].map(openingChoice))];
    if (karma > 5) branches.push(openingChoice('B'));
    if (karma < -5) branches.push(openingChoice('C'));
    if (communist) branches.push(openingChoice('D'));
    if (!communist) branches.push(openingChoice('E'));
    branches.push(openingChoice('F'));
    return {
      text: played ? "Oh... it's you. Come to throw another balloon?" : splattered ? 'Please... not another one.' : 'Please... help me.',
      mood: played ? despondent : stressed,
      replies: [exchange(introductionStart, branches)]
    };
  }

  const thankHer = {
    ...exchange([['My family is struggling. Thank you for standing up for us.', "I'm not sure it was worth it.", despondent, 'attentive']]),
    once: 'thankCommissioner',
    consumeOnSelect: true
  };

  const play = exchange([["I'm going to play the game.", "Why...? Please don't.", stressed, 'attentive']], []);
  const reconsider = {label: "Maybe I won't.", next: null};
  const dismiss = exchange([["Screw you and your stickman rights. I'm going to be wealthy!", '...Why did I even bother?', despondent, 'attentive']], []);
  let offerUsed = false;
  let canPickpocket = false;


  const moneyOutcome = (label, text, mood, action) => ({
    label,
    next: () => {
      offerUsed = true;
      if (action === 'commissionerBetrayal' || !action) hostile = true;
      if (!action) canPickpocket = true;
      return {text, mood, replies: [], action};
    }
  });

  const askForHelp = exchange([[
    "I need ₥200 to be free of the Baron. I don't have much choice.",
    "Please... if you need coin, I have some in my pocket. Take it... Just don't throw the balloon.",
    sad
  ]], [
    moneyOutcome('Thank you, I appreciate it.', 'I hope you make it out of here.', sad, 'commissionerGift'),
    moneyOutcome("No, I think I'll still throw the balloon.", "Please... Haven't I suffered enough?", stressed),
    moneyOutcome("Thanks for the coin. I'm still going to play.", "What...? But you... Oh, what's the point?", despondent, 'commissionerBetrayal'),
    {label: 'No, thank you. You need it more than I do.', playerMood: 'sorry', next: () => {
      offerUsed = true;
      const [text, mood] = commissionerContext.refusal[openingPath] ?? ['I hope you make it out of here.', sad];
      return {text, mood, replies: back};
    }}
  ]);

  const pickpocket = {
    label: '<Pickpocket the Commissioner>',
    once: 'pickpocketCommissioner',
    consumeOnSelect: true,
    next: {
      text: 'What are you doing?! GUARDS! GUARDS!', mood: stressed, mustContinue: true,
      replies: [{label: 'Continue', next: {
        text: '...', mood: frowning, mustContinue: true,
        replies: [{label: 'Continue', next: {
          text: 'Why do I bother?', mood: despondent, action: 'commissionerTheft'
        }}]
      }}]
    }
  };

  menu.replies.push(
    thankHer,
    {...play, next: () => {
      hostile = true;
      return {
      ...play.next,
      replies: offerUsed ? [reconsider, dismiss] : [reconsider, askForHelp, dismiss]
    }; }},
    exchange([
      ['Am I crazy, or are the guards cows?', "You're... not... crazy.", deadpan, 'worried'],
      ['So they are cows?', 'Yes.', deadpan]
    ], [{label: 'Continue', playerMood: 'attentive', next: guardWarning}])
  );

  const theftOpening = pickpocket.next;
  pickpocket.next = () => { hostile = true; return theftOpening; };

  const farewell = {label: "I'll leave you to it.", conversationExit: true, playerMood: 'attentive', next: () => {
    const response = commissionerContext.farewell[openingPath];
    return response && (!hostile || !['B', 'D', 'F'].includes(openingPath))
      ? {text: response[0], mood: response[1], replies: []} : null;
  }};
  menu.replies.push(farewell);

  const poolTopic = 'commissionerMilkPool';
  const poolBranches = [
    exchange([['I just thought it was cool.', 'What... are you? A... child?', frowning]]),
    exchange([
      ["Apparently, it's good for your skin.", 'How... is this... relevant?', deadpan],
      ['It might help you see the bright side of all this?', 'Great Cow help me.', despondent]
    ]),
    exchange([
      ['Just another display of wastefulness.', "Be quiet! That's how I ended up here.", stressed],
      ['By complaining about the pool?', "I'm surrounded by idiots.", frowning]
    ])
  ];
  poolBranches[2].next.direction = 'Whispers';
  const poolQuestion = {
    ...exchange([["Did you know there's a milk pool here?", 'Why... are you telling me this?', deadpan]],
      poolBranches.map(branch => ({...branch, once: poolTopic, consumeOnSelect: true}))),
    once: poolTopic
  };

  let milkQuestionAnswered = false;
  const milkQuestion = {
    label: "What's that on your face?",
    playerMood: 'thinking',
    next: null
  };
  const finishMilkQuestion = {
    label: 'Continue',
    next: () => {
      milkQuestionAnswered = true;
      menu.replies = menu.replies.filter(reply => reply !== milkQuestion);
      return menu;
    }
  };

  const originals = new Map();
  function contextual(node, kind, enabled = true) {
    if (!originals.has(node)) originals.set(node, [node.text, node.mood]);
    const [text, mood] = enabled && commissionerContext[kind][openingPath] || originals.get(node);
    Object.assign(node, {text, mood});
  }
  function applyContext() {
    contextual(thankHer.next, 'gratitude', openingPath !== 'A2' || playedNow);
    contextual(play.next, 'play');
    contextual(askForHelp.next, 'offer');
    if (commissionerContext.offer[openingPath]) {
      // Keep the existing plea attached to the contextual monetary offer.
      askForHelp.next.text += " Just don't throw the balloon.";
    }
    contextual(menu.replies.find(reply => reply.label === 'Am I crazy, or are the guards cows?').next, 'guards');
    contextual(poolQuestion.next, 'pool');
    contextual(theftOpening, 'theft');
  }

  const open = (played = false, splattered = false, seenMilkPool = false) => {
    playedNow = played;
    splatteredNow = splattered;
    seenPoolNow = seenMilkPool;
    if (!openingPath) return introduction(played, splattered);
    hostile ||= played;
    applyContext();
    if (seenMilkPool && !menu.replies.includes(poolQuestion)) menu.replies.push(poolQuestion);
    menu.replies = menu.replies.filter(reply => reply !== milkQuestion);
    if (splattered && !milkQuestionAnswered && openingPath !== 'B') {
      milkQuestion.next = {
        text: played ? 'Milk. You put it there...' : 'Milk. It drips off eventually.',
        mood: played ? frowning : deadpan,
        mustContinue: true,
        replies: [finishMilkQuestion]
      };
      menu.replies.push(milkQuestion);
    }
    if (canPickpocket) {
      menu.replies.push(pickpocket);
      canPickpocket = false;
    }
    let greeting = played
      ? openingPath === 'B' ? ['I really thought you were different.', sad]
        : ["Oh... it's you. You're just like all the rest.", despondent]
      : commissionerContext.greeting[openingPath];
    if (played && !playedAtCompletion && !postGameReactionSeen) {
      postGameReactionSeen = true;
      greeting = commissionerContext.postGame[openingPath] ?? greeting;
    }
    [menu.text, menu.mood] = greeting;
    return menu;
  };
  open.openingPath = () => openingPath;
  return open;
}
