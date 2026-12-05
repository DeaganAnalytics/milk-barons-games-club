// Each row is Pip's selectable line, the Commissioner's response and their moods.
export const commissionerOpeningPaths = {
  A1: [
    ['How long have you been here?', "I've lost track of the days. Nobody will tell me when I'm being released.", 'despondent', 'worried'],
    ['Were you actually convicted of anything?', "I wasn't even charged with anything.", 'deadpan']
  ],
  A2: [
    ['What a splendid idea! We should consult the public like this more often!', 'Public humiliation is not a legitimate form of democratic participation!', 'frowning', 'happy'],
    ['When was the last time the public got to express its opinion of your work?', 'The independence of the Commission is fundamental to its function!', 'stressed'],
    ["Well, I'm glad the Baron is finally giving ordinary stickmen a voice.", 'How profoundly depressing.', 'despondent', 'happy']
  ],
  A3: [
    ['What a disgusting way to treat someone!', "I'm glad somebody thinks so.", 'sad', 'exasperated'],
    ['Do these people actually enjoy watching someone suffer?!', 'Public humiliation appears to be remarkably popular.', 'despondent', 'exasperated'],
    ["You shouldn't have to agree with someone to recognise that this is wrong!", 'I wish more people shared that sentiment.', 'sad', 'exasperated']
  ],
  B: [
    ['Are they at least looking after you?', "I've learnt to catch the milk as it runs down my face.", 'despondent', 'worried'],
    ['What the cow?! Has your family been to see you?', "They're not members.", 'sad', 'alarmed'],
    ["Don't you know anyone who is?", 'I thought I did... Nobody wants anything to do with me anymore.', 'sad'],
    ['How are you holding up?', "I just want to go home! I don't know how much more of this I can take!", 'stressed', 'worried'],
    ['I wish there was something I could do.', "Thank you... Nobody's even asked how I am in days.", 'sad', 'sorry']
  ],
  C: [
    ['I must say, the pillory rather suits you!', "I'm delighted you find my circumstances amusing.", 'frowning', 'happy'],
    ['What happens if you need to scratch your nose?', "I can't.", 'frowning'],
    ["Does it itch now that I've mentioned it?", 'Please stop.', 'stressed', 'happy'],
    ['Perhaps the Baron could install a little bell for you to ring whenever you need something.', "I can't move my hands!", 'sad', 'happy'],
    ['Oh, yes. Even better!', 'Just leave me alone.', 'despondent', 'happy']
  ],
  D: [
    ['The persecution of those who defend the proletariat! Karl Curd warned us about this!', "You don't have to be a Curdist to believe people deserve enough milk to feed their children.", 'sad', 'exasperated'],
    ['Surely you recognise that the Baron is the problem?', 'I spent years trying to work with him.', 'despondent'],
    ['You cannot negotiate with the bourgeoisie!', 'Yes... I\'m beginning to wonder whether I wasted those years.', 'sad', 'exasperated']
  ],
  E: [
    ["Your Commission wastes taxpayers' money stirring up petty grievances whilst hardworking stickmen struggle to put milk on the table!", 'What you dismiss as petty grievances are the lived experiences of marginalised stickmen!', 'frowning', 'exasperated'],
    ["We're ALL struggling! Why must you insist on dividing us into different categories of victims?!", 'Because not everyone experiences the same structural disadvantages!', 'stressed', 'exasperated'],
    ["My family can't afford milk! I don't need a milkin bureaucrat telling me how privileged I am!", 'Your hardship does not invalidate the experiences of others!', 'frowning', 'exasperated'],
    ['And how many florins are we paying you to tell us that?!', 'You think I endured all this for a salary?!', 'stressed', 'exasperated'],
    ['Perhaps if you spent less time telling ordinary stickmen what their problems are, you might actually understand them!', "Good meadows... As if being in this pillory wasn't humiliating enough.", 'despondent', 'exasperated']
  ],
  F: [
    ['Good meadows! The Baron can just DO this?!', "I was under the impression that he couldn't.", 'sad', 'alarmed'],
    ["Haven't you appealed to the government?", 'Several ministers have been here.', 'despondent', 'worried'],
    ['And what did they say?', 'Nothing. They bought milk balloons.', 'sad'],
    ['What about the courts?!', 'Who do you suppose the judges have milk with on weekends?', 'frowning', 'alarmed'],
    ['Oh milk... What have I gotten myself into?', 'You too?', 'sad', 'worried']
  ]
};

export const commissionerContext = {
  greeting: {
    A1: ['Oh... hello again.', 'sad'], A2: ['Come to participate in another public consultation?', 'deadpan'],
    A3: ["It's good to see a friendly face.", 'sad'], B: ["Oh! I'm glad you've come back.", 'sad'],
    C: ["Haven't you had enough amusement at my expense?", 'frowning'], D: ['Ah, the young Curdist.', 'sad'],
    E: ['Come to explain what else is wrong with my profession?', 'frowning'], F: ['Still trying to make sense of this place?', 'deadpan']
  },
  postGame: {
    A2: ['I trust your democratic participation was satisfactory.', 'deadpan'],
    A3: ['What was it you said about recognising right from wrong?', 'frowning'],
    B: ['You were so kind to me... Why would you do that?', 'sad'], C: ["I hope you're thoroughly entertained.", 'despondent'],
    D: ['So much for proletarian solidarity.', 'frowning'], E: ['I take it that was your formal submission to the Commission?', 'deadpan'],
    F: ["You're becoming rather accustomed to the way things work here, aren't you?", 'despondent']
  },
  gratitude: {
    A2: ['Perhaps you could express that opinion without a milk balloon next time.', 'frowning'],
    B: ["I just wish I'd been able to do more for families like yours.", 'sad'],
    C: ["You've a rather peculiar way of expressing gratitude.", 'frowning'], E: ["So you approve of at least one of my Commission's activities?", 'deadpan']
  },
  play: {
    A2: ['Of course. Another valuable contribution to democracy.', 'deadpan'], A3: ['But... I thought you understood!', 'sad'],
    B: ['No! Please, not you as well!', 'stressed'], C: ["I suppose this is what you've been waiting for.", 'despondent'],
    D: ['I thought we were supposed to stand in solidarity?', 'sad'], E: ["Haven't you expressed your dissatisfaction sufficiently?", 'frowning'],
    F: ['And so it continues...', 'despondent']
  },
  offer: {
    B: ["You've been kind to me. I have some coins in my pocket. Please, take them.", 'sad'],
    D: ['I have some coins in my pocket. If it helps another stickman escape this place, take them.', 'sad'],
    C: ["Is it money you want?! I've got some in my pocket! Just leave me alone!", 'stressed']
  },
  refusal: {
    B: ["Are you sure? You've been kinder to me than anyone else here.", 'sad'],
    D: ['Please. One of us ought to get out of here.', 'sad'],
    E: ["Well, at least you won't be receiving any more taxpayers' money.", 'frowning']
  },
  pool: {
    B: ['A swimming pool full of milk... And here I am trying to catch droplets running down my face.', 'sad'],
    D: ['I imagine Karl Curd would have had something to say about that.', 'frowning'], E: ["Perhaps that's a grievance worthy of your attention?", 'frowning']
  },
  guards: {
    B: ["Please don't ask them about it. I'm the one who suffers the consequences.", 'sad'],
    C: ["Don't you think you've caused me enough discomfort?", 'frowning'], F: ["Of all the peculiarities of this establishment, that's the one that concerns you?", 'deadpan']
  },
  theft: {
    A2: ['Is theft another form of democratic participation?', 'frowning'], B: ['Was any of that kindness genuine?', 'sad'],
    D: ['Redistributing what little wealth I have left, are we?', 'frowning'], E: ['And you had the audacity to lecture me about leeching off ordinary stickmen!', 'frowning']
  },
  farewell: {
    B: ['Thank you for stopping to talk to me.', 'sad'], C: ['Oh, thank the Cow.', 'despondent'],
    D: ['I hope things improve for families like yours.', 'sad'], E: ["I think we've exhausted the subject.", 'frowning'], F: ['Do be careful in here.', 'sad']
  }
};
