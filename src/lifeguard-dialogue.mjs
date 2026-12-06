import {characterAttributes} from './attributes.mjs';

export const lifeguardMoods = ['deadpan', 'big-excited-smile', 'frown', 'thinking'];

const [deadpan, grin, frown, thinking] = lifeguardMoods;
const say = (text, mood, replies) => ({text, mood, replies});
const reply = (label, playerMood, next) => ({label, playerMood, next});

export const lifeguardDialogue = say('', deadpan, []);
const back = [reply('Continue', 'attentive', lifeguardDialogue)];

const poolSafety = {
  ...say('Oh, you know... pool safety and all that.', 'sheepish', back),
  direction: 'Turns his gaze back towards the pool.'
};

const plausibleDeniability = say('Now get out of here before you compromise my plausible deniability any further!', frown);
const lookAtPool = say('Furthermore, I shall be looking exclusively at the pool for the foreseeable future.', deadpan, [
  reply('Understood.', 'attentive', plausibleDeniability)
]);
const hypotheticalTheft = say('I am neither encouraging nor discouraging any hypothetical theft of clothing.', deadpan, [
  reply('Right...', 'thinking', lookAtPool)
]);
const implicated = say("There's a considerable difference between hoping for something and being implicated in it!", frown, [
  reply("So you wouldn't stop me?", 'thinking', hypotheticalTheft)
]);

const clothesTheft = reply('What if someone steals their clothes?', 'thinking', say(
  'By the horns, I hope someone does! Just imagine the view! Although, preferably, the gentleman stays in the pool.', grin, [
    reply("Aren't you supposed to be watching their clothes?", 'thinking', say(
      'No, no. I have far more important things to keep an eye on.', deadpan, [
        reply('Such as?', 'thinking', poolSafety)
      ]
    )),
    reply('What if I steal them?', 'thinking', say(
      "Damn it! Don't tell me that! Now I'll be held accountable.", frown, [
        reply('But you just said you hoped someone would.', 'attentive', implicated)
      ]
    ))
  ]
));

function moneyOutcome(roll = Math.random(), attributes = {}) {
  const eloquence = attributes.eloquence ?? 'Avg';
  const combined = eloquence === 'High' && attributes.intelligence === 'High';
  const gift = combined ? .9 : {Low: .25, Avg: .5, High: .75}[eloquence];
  const refusalEnd = combined ? 1 : {Low: .5, Avg: .75, High: .95}[eloquence];
  if (combined) return roll < gift
    ? {...say("Here! ₥3. A small price to pay to keep that man's rump submerged!", 'sheepish'), action: 'lifeguardMoneyGift'}
    : say("On second thoughts, you wouldn't want to see his rump any more than I would. MOOOVE IT!", deadpan);
  if (roll < gift) return {
    ...say("Heh, I'm enjoying the view today. Here, have ₥3. Now MOOOVE your scrawny rump out of the way!", grin),
    action: 'lifeguardMoneyGift'
  };
  if (roll < refusalEnd) return say("Do I look like a charity? I don't care! Now MOOOVE IT!", frown);
  return say("So you're desperate, eh? Give me ₥5 or I'll tell the Baron you've been begging his staff for money.", frown, [
    reply("You've got to be kidding me.", 'alarmed', {
      ...say('Pay up, scrawny.', deadpan), action: 'lifeguardMoneyPenalty'
    })
  ]);
}

export function lifeguardMoneyReply(attributes = characterAttributes) {
  const eloquence = attributes.eloquence ?? 'Avg';
  const combined = eloquence === 'High' && attributes.intelligence === 'High';
  const outcome = (roll = Math.random()) => moneyOutcome(roll, attributes);
  const explanation = combined
    ? reply("I'm a little short of the ₥200 I need. Do you suppose that wealthy gentleman in the pool might be feeling generous?", 'thinking',
      say('How would I know? Why are you asking me?', frown, [
        reply("Good point. I'll ask him to get out and fetch his wallet.", 'happy', say("DON'T YOU MILKIN DARE!", frown, [
          reply('So... a few tokens?', 'attentive', outcome)
        ]))
      ]))
    : reply(eloquence === 'Low'
      ? "Well... I owe the Baron money, and I really don't want to work at the dairy, and... please?"
      : eloquence === 'High'
        ? "A few tokens could save me a lifetime of milking cows. A small price to pay for a good deed, wouldn't you agree?"
        : "If I don't get ₥200, the Baron will send me to the dairy.", eloquence === 'High' ? 'attentive' : 'worried', outcome);
  return {
    ...reply(eloquence === 'Low' ? 'Um... have you got any spare tokens?' : eloquence === 'High'
      ? 'Could I trouble you for a few tokens?' : 'Can I have some money?',
    eloquence === 'High' ? 'happy' : 'worried', say('What? Why?', thinking, [explanation])),
    once: 'lifeguardMoneyRequest', consumeOnSelect: true
  };
}
const requestMoney = lifeguardMoneyReply({eloquence: 'Avg'});

const poolEntry = reply('Can I go in?', 'thinking', {...say('Are you a beautiful woman or a wealthy man?', thinking, [
  reply('[Lie] Yes.', 'attentive', {...say("And I'm a qualified lifeguard. Get out of here!", frown), enterAction: 'lifeguardEntryLie'}),
  reply('Well... no.', 'sorry', say("Well, there's your answer.", deadpan, back))
]), remembersPoolEntry: true});
const repeatPoolEntry = {
  ...reply('Can I go in?', 'thinking', say("We've already discussed this. No!", frown, back)),
  once: 'lifeguardRepeatPoolEntry', consumeOnSelect: true
};
const skinnyDipping = {
  ...reply('Are they skinny dipping?', 'thinking', say("No, they're skimmy dipping. It's skim milk, you see!", grin, [
    reply('Oh... okay.', 'attentive', lifeguardDialogue),
    reply('Is that allowed in here?', 'thinking', say(
      "Don't question the Dairy Aristocracy. Their customs may seem profligate to your peasant mind, but it's all perfectly above board... almost.",
      frown, [reply('Almost?', 'worried', say("As long as you don't go in.", deadpan, back))]
    ))
  ])),
  once: 'lifeguardSkinnyDippingQuestion', consumeOnSelect: true
};
const clothesTheftOnce = {
  ...clothesTheft,
  once: 'lifeguardClothesTheftQuestion', consumeOnSelect: true
};
const clothesQuestionNode = alreadyAsked => ({
  ...say(alreadyAsked ? "Yes, you've already mentioned that." : 'And?', deadpan, [skinnyDipping, clothesTheftOnce]),
  lifeguardClothesQuestion: true
});
const clothesQuestion = reply('I see piles of clothes everywhere.', 'attentive', clothesQuestionNode(false));

const theftReactions = {
  women: [
    say("Somebody already did! There used to be women's clothes here. This is the best day of my career!", grin, back),
    say('You already did, you magnificent beast!', grin, back)
  ],
  man: [
    say("Unfortunately, someone stole the man's clothing. Why the man's? WHY?!", frown, back),
    say("This conversation is over. I know you did it. Why the man's?!", frown)
  ]
};

export function lifeguardReplies(node, {
  askedPoolEntry, askedClothesQuestion = false, stolenClothing, admittedClothingTheft, usedReplies = new Set()
} = {}) {
  if (node === lifeguardDialogue) {
    const allClothingQuestionsAsked = usedReplies.has('lifeguardSkinnyDippingQuestion')
      && usedReplies.has('lifeguardClothesTheftQuestion');
    return node.replies.filter(option => (stolenClothing !== 'all' || option !== clothesQuestion)
      && (option !== clothesQuestion || !allClothingQuestionsAsked))
      .map(option => {
        if (option === requestMoney) return lifeguardMoneyReply();
        if (askedPoolEntry && option === poolEntry) return repeatPoolEntry;
        if (option === clothesQuestion) return {
          ...option,
          next: clothesQuestionNode(askedClothesQuestion),
          remembersClothesQuestion: true
        };
        return option;
      }).filter(option => !usedReplies.has(option.once));
  }
  const reaction = theftReactions[stolenClothing];
  if (node.lifeguardClothesQuestion) {
    const available = node.replies.filter(option => !usedReplies.has(option.once));
    if (reaction) return available.map(option => option === clothesTheftOnce
      ? {...option, next: reaction[Number(Boolean(admittedClothingTheft))]} : option);
    return available;
  }
  return node.replies ?? [];
}

const once = option => ({...option, once: option.label, consumeOnSelect: true});

lifeguardDialogue.replies.push(
  poolEntry,
  once(reply('Can you swim?', 'thinking', {
    ...say('Nope.', deadpan, [
      reply('Then what are you doing up there?', 'thinking', say('Enjoying the view!', grin, back))
    ]),
    revealsLifeguardCannotSwim: true
  })),
  clothesQuestion,
  once(reply("I'd like to report something.", 'attentive', say(
    'Bother someone else. I need to keep a VERY close eye on this lot. Oh yes. Very important work.', frown
  ))),
  once(reply('What happens if someone starts drowning?', 'worried', say(
    'In this economy? Do you have any idea how much that milk costs?', frown, [
      reply('What about the person?', 'worried', say('I suppose we could fish them out eventually.', thinking, back))
    ]
  ))),
  once(reply('Is the milk fresh?', 'thinking', say('Fresh every morning. The Baron insists upon it.', deadpan, [
    reply("What happens to yesterday's milk?", 'thinking', say(
      "I wouldn't order the complimentary milkshake if I were you.", thinking, back
    ))
  ]))),
  once(reply("What's it like working here?", 'thinking', say('Best ploughing job in the club!', grin, [
    reply('Really?', 'curious', {
      ...say('I get paid to keep my eyes on these aristocratic beauties all day!', grin, [
        reply("Isn't your job to prevent people from drowning?", 'thinking', say("Got milk in your ears, boy?", deadpan, [
          reply('Right...', 'attentive', lifeguardDialogue)
        ]))
      ]),
      enterAction: 'hearLifeguardBeauties'
    })
  ]))),
  requestMoney,
  {...reply("I'll leave you to it.", 'attentive', say("Excellent. You're obstructing my view.", deadpan)), conversationExit: true}
);

const reportMissingDresses = reply("Hey, the women's clothing is gone.", 'attentive', {
  enterAction: 'tellLifeguardAboutClothing',
  ...say(
    'Oh, yes. Yes, yes, YES! Thank the Baron! Here, have ₥15.', grin, [
      reply('Continue', 'attentive', {
        ...say("I'm gonna see some aristocratic bunnies tonight!", grin, [
          reply("I didn't do it.", 'thinking', say("Then consider it a reward for bringing me news that's made my milkin day!", grin)),
          reply('I did it.', 'attentive', {...say("Don't tell me that! Of course you milkin did, you little animal! Now get out of here before someone sees us talking. Take the money and keep your mouth shut!", frown), admitsClothingTheft: true})
        ]),
        enterAction: 'rewardMissingDresses'
      })
    ])
});

const reportMissingSuit = reply("Hey, the man's clothing is gone.", 'attentive', {
  enterAction: 'tellLifeguardAboutClothing',
  ...say(
    "Oh, curds. What the plough?! I don't wanna see him getting out of that pool! Did you take it?", frown, [
      reply('Yes.', 'sorry', {
        ...say("Give it here! And I'm fining you ₥10 for churning me up.", frown), action: 'fineMissingSuit', admitsClothingTheft: true
      }),
      reply('No.', 'worried', {
        ...say("MILK AND MANURE! Now I've gotta deal with this. MOOOVE IT!", frown), action: 'dismissMissingSuit'
      })
    ])
});

export const clothingReports = {women: reportMissingDresses, all: reportMissingDresses, man: reportMissingSuit};

export const poolClothingDialogue = say('The swimmers left their clothes by the pool.', 'deadpan', [
  reply("Steal women's clothing.", 'thinking', {action: 'stealPoolClothing', selection: 'women'}),
  reply("Steal man's clothing.", 'thinking', {action: 'stealPoolClothing', selection: 'man'}),
  reply('Steal all clothing.', 'thinking', {action: 'stealPoolClothing', selection: 'all'}),
  {...reply('Leave the clothing alone.', 'attentive', null), conversationExit: true}
]);

export function poolClothingInteraction(attributes = characterAttributes) {
  if (attributes.keenSenses !== 'Low' || attributes.intelligence !== 'Low') return poolClothingDialogue;
  const narration = {
    text: 'There is a pile of clothes by the pool.', speaker: 'Narrator', mood: deadpan,
    playerMood: 'thinking', exactPlayerPortrait: true, mustContinue: true
  };
  return {...narration, replies: [reply('I wonder how they got there.', 'thinking', {
    ...narration, replies: [{...reply('Leave the clothing alone.', 'thinking', null), conversationExit: true}]
  })]};
}
