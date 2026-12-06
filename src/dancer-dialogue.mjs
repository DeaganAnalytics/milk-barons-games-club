import {characterAttributes} from './attributes.mjs';
import {dancers} from './dancers.mjs';

export const dancerMoods = ['happy', 'excited', 'nervous', 'reserved', 'thinking', 'laughing', 'deadpan'];

const titles = {mascot: 'Milk Bottle Boy', coral: 'Coral', jade: 'Jade', guard: 'Off-Duty Bull Guard'};
export const dancerTargets = dancers.map(({id, x, y}) => ({
  id: 'dancer-' + id, title: titles[id], x, y: y - 18, radius: 15
}));

const greetings = {
  mascot: [
    ['WOOOOO! MILK!', 'excited'],
    ['Have you tried the milk here?!', 'happy'],
    ['Best night of my life!', 'laughing'],
    ['Do I look good? Be honest!', 'nervous'],
    ['I think the bunnies have been looking at me!', 'happy'],
    ['Hey, you! Do you think I’m handsome?', 'nervous'],
    ['Do bunnies like guys who drink lots of milk?', 'thinking'],
    ["I'm just waiting for the right moment, you know!", 'reserved'],
    ["You don't think that guard's better looking than me, do you?", 'nervous'],
    ["Feel my muscles! I've been drinking whole milk!", 'excited'],
    ["Tonight's the night, my friend! I can feel it!", 'excited'],
    ["You haven't got any spare milk, have you?", 'deadpan']
  ],
  coral: [
    ['WOOOOO! PARTY TIME!', 'excited'],
    ['Come on! Shake it!', 'happy'],
    ['Are you here to dance or what?!', 'deadpan'],
    ['Someone get me another milk!', 'excited'],
    ['Jade! This is our song!', 'excited'],
    ['Oh, hiiiii!', 'happy'],
    ['Having fun, cutie?!', 'laughing'],
    ['I LOVE THIS PLACE!', 'excited'],
    ['Have you come to party with us?!', 'happy'],
    ["Jade! We've got another one!", 'laughing'],
    ['Less talking, more dancing!', 'deadpan'],
    ['Oh my goodness! I love your outfit!', 'happy']
  ],
  jade: [
    ['Oh! Hi!', 'nervous'],
    ['Are those two still looking at us?', 'nervous'],
    ['Coral, behave yourself!', 'deadpan'],
    ["Please tell me you're not another waiter.", 'reserved'],
    ["I'm just here to dance!", 'reserved'],
    ['Oh, thank the Cow. Someone relatively normal.', 'happy'],
    ['Is that guard looking at me?', 'nervous'],
    ["Sorry about Coral. She's had a lot of milk.", 'reserved'],
    ['Can you tell that guy to stop shouting about milk?', 'deadpan'],
    ['Coral! Stop encouraging them!', 'nervous'],
    ["You're not going to moo at me, are you?", 'thinking'],
    ['Why do we always attract the weird ones?', 'deadpan']
  ],
  guard: [
    ['MOOOOOO! How are ya, little fella?!', 'excited'],
    ["I'm off duty! No ploughing complaints!", 'deadpan'],
    ['What a night! What a magnificent night!', 'happy'],
    ['Have you seen those two ladies?!', 'excited'],
    ['The Great Cow bless the Baron!', 'happy'],
    ["I'd arrest myself for looking this milkin good!", 'laughing'],
    ["You haven't got any red on you, have ya?", 'nervous'],
    ["Between you and me, little fella, I'm milkin irresistible.", 'reserved'],
    ['That idiot with the milk bottle is getting on my nerves.', 'deadpan'],
    ['Watch and learn, runt. Watch and learn!', 'excited'],
    ["I'm normally much smooother than this.", 'reserved'],
    ["I'm not drunk! I've just got four... never mind.", 'nervous'],
    ['You reckon the ladies like a man in uniform?', 'thinking'],
    ["Milkin hell, that milk's starting to hit me.", 'deadpan'],
    ['MOOOOOO! Sorry about that. Hiccups.', 'laughing'],
    ['Look at these mooves! Light on my hooves!', 'excited'],
    ['Finest specimen on the dance floor!', 'excited'],
    ['Not bad for a big fella, eh?', 'excited'],
    ["MOOOOOO! That's my singing voice!", 'excited'],
    ["Careful, little fella. Don't get trampled!", 'excited']
  ]
};

export function dancerPortraitName(id, mood) {
  return id.slice('dancer-'.length) + '-' + mood + '.webp';
}

const djResponses = {
  mascot: ["DJ Dairy?! He's the best! I go to every one of his gigs! WOOOOO! MILK THAT COW!", 'excited'],
  guard: ["The DJ?! I'm here for the bunnies!", 'reserved'],
  coral: ['I LOVE HIM! I could dance to his music all night! WOOOOO!', 'excited'],
  jade: ["He's really good! Although I think Coral's louder than the speakers.", 'happy']
};
const choice = (label, next, playerMood = 'thinking') => ({label, next, playerMood});
const beat = (text, mood, replies = []) => ({text, mood, replies});

export function createDancerConversation(hasHeardJadeCowGuard = () => false, hasAskedAboutCowGuards = () => false) {
  const nextGreeting = new Map();
  const consumed = new Set();
  let groupDanceOccurred = false;
  let offendedGirls = false;
  const singleTopics = new Set(['What do you think of the DJ?', 'Had much to drink?', 'By the Great Cow! You said cow guard!', "What's with the outfit?"]);
  return function open(id) {
    const who = id.slice('dancer-'.length);
    if (offendedGirls && (who === 'coral' || who === 'jade')) return beat(
      who === 'coral' ? 'Ugh. Not you again.' : 'Coral told me what you said. Go away.', 'deadpan',
      [{...choice("I'll leave you to it.", null), conversationExit: true}]
    );
    const lines = greetings[who];
    const index = nextGreeting.get(id) ?? 0;
    nextGreeting.set(id, (index + 1) % lines.length);
    const [text, mood] = lines[index];
    const topicKey = option => id + ':' + (option.danceInvitation ? 'danceInvitation' : option.label);
    const menu = () => ({text, mood, mustContinue: true, replies: options()
      .filter(option => !consumed.has(topicKey(option)))
      .map(option => !(singleTopics.has(option.label) || option.danceInvitation) ? option : {...option, next: () => {
        if (consumed.has(topicKey(option))) return null;
        consumed.add(topicKey(option));
        return typeof option.next === 'function' ? option.next() : option.next;
      }})});
    const back = () => [choice('Continue', menu)];
    function options() {
      const [answer, expression] = djResponses[who];
      let label = 'Can we dance?', playerMood = 'thinking';
      let invitation = who === 'guard'
        ? beat('What the milk?! No! Ploughing get away from me, you runt!', 'deadpan')
        : who === 'mascot' ? beat("No way! Can't have you stealing my style!", 'happy', back())
        : who === 'coral' ? {...beat("Okay! Let's dance!", 'excited'), action: 'danceWithCoral'}
        : {...beat('Only if Coral does too!', 'happy'), action: 'danceWithJade'};
      const {eloquence, intelligence} = characterAttributes;
      const offensive = who === 'coral' && eloquence === 'Low' && intelligence === 'Low' && !groupDanceOccurred;
      if (who === 'coral') {
        if (eloquence === 'Low') {
          label = intelligence === 'Low'
            ? "You look like you've had a lot of milk. I reckon you've got a pretty good chance of going home with me tonight."
            : "Do you come here often? Wait... that's a terrible line. Wanna dance?";
          playerMood = intelligence === 'Low' ? 'happy' : 'worried';
          invitation = offensive ? beat('EXCUSE ME?!', 'deadpan', [
            choice('Oh, sorry! Have you already promised someone else?', beat("JADE! LET'S GET AWAY FROM THIS ONE!", 'deadpan'), 'sorry')
          ]) : {...beat('HAHAHAHA! Come on, cutie!', 'laughing'), action: 'danceWithCoral'};
        } else if (eloquence === 'High') {
          label = 'Hey, gorgeous. Think you can keep up with me?'; playerMood = 'happy';
          invitation = {...beat('OOOH! IS THAT A CHALLENGE?!', 'excited'), action: 'danceWithCoral'};
        }
        if (groupDanceOccurred) invitation = beat('We just did!', 'excited');
      } else if (who === 'jade') {
        if (eloquence === 'Low') {
          label = 'Wanna dance? Just you, though.'; playerMood = 'happy';
          invitation = beat("Um... I'm happy dancing with Coral, thanks.", 'reserved');
        } else if (eloquence === 'High') {
          label = 'Fancy a dance? I promise not to steal you away from Coral.'; playerMood = 'happy';
          invitation = {...beat('Haha! Alright, come join us!', 'laughing'), action: 'danceWithJade'};
        }
      }
      const invite = {...choice(label, () => {
        if (invitation.action === 'danceWithJade') groupDanceOccurred = true;
        if (offensive) offendedGirls = true;
        return invitation;
      }, playerMood), danceInvitation: true};
      return [choice('What do you think of the DJ?', beat(answer, expression, back())),
        ...(who === 'mascot' ? [choice("What's with the outfit?", beat('Do you love it?! My girlfriend made it for me!', 'excited',
          ['Really?', 'You have a girlfriend?'].map(label => choice(label,
            beat('Well, my friend. Who is a girl.', 'nervous', [
              choice('...', beat('My mum, actually.', 'reserved', [choice('Good chat.', null)]))
            ]))))) ] : []),
        ...(who === 'guard' ? [choice('Had much to drink?',
          {...beat('Five piña-cowladas!', 'laughing', characterAttributes.keenSenses === 'Low' ? back() : [
            choice("So you're a cow?", {...beat('A cow...', 'reserved', [
              choice('YES?!', beat('...ard. Terrible coward around dogs. Scare the milk out of me.', 'nervous', [
                choice('DAMN IT!', menu, 'exasperated')
              ]), 'alarmed')
            ]), direction: 'Hic'}, 'thinking')
          ]), direction: 'Burps'})] : []),
        ...(who === 'jade' && characterAttributes.keenSenses !== 'Low' && hasHeardJadeCowGuard() && hasAskedAboutCowGuards() ? [choice('By the Great Cow! You said cow guard!',
          beat('So?', 'thinking', [
            choice("You're the first person to admit the guards are cows!", beat("C.O.W. Corporate Order and Welfare. It's the security company they work for.", 'reserved', [
              choice("Oh, for milk's sake...", menu, 'exasperated')
            ]), 'alarmed'),
            choice("The guards are cows, right? Please tell me I'm not crazy?!", beat("What are you talking about? He's not a cow.", 'thinking', [
              choice('What?!', beat("He's a stickman. A cute stickman.", 'happy', [
                choice('YOU SAID HE WAS A COW GUARD!', beat("Corporate Order and Welfare. C.O.W. It's the security company. Jeez.", 'deadpan', [
                  choice('Kill me.', beat("I'm going to dance with Coral now.", 'reserved'), 'sorry')
                ]), 'exasperated')
              ]), 'alarmed')
            ]), 'worried'),
            choice("I'M NOT CRAZY!!!!", beat('Umm... right. Could you please leave?', 'nervous'), 'exasperated')
          ]), 'alarmed')] : []),
        invite,
        {...choice("I'll leave you to it.", null), conversationExit: true}];
    }
    return menu();
  };
}
