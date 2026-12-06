import {characterAttributes} from './attributes.mjs';

export const sleepingGamblerId = 'sleeping-gambler';
export const gamblerPortraits = ['asleep', 'awake'];

export function createSleepingGambler({attributes = () => characterAttributes, random = Math.random} = {}) {
  let tokens = true;
  let wokeAt = null;
  let attempted = false;
  let reward;
  return {
    get hasTokens() { return tokens; },
    get keenSenses() { return attributes().keenSenses ?? 'Avg'; },
    get tokenReward() { return reward ?? {Low: 5, Avg: 10, High: 20}[attributes().keenSenses ?? 'Avg']; },
    attemptTheft() {
      if (!tokens || attempted) return null;
      attempted = true;
      const probability = {Low: .6, Avg: .9, High: 1}[attributes().dexterity ?? 'Avg'];
      const success = random() < probability;
      reward = success ? this.tokenReward : 0;
      return success;
    },
    takeTokens(wake, elapsed) {
      if (!tokens) return false;
      tokens = false;
      if (wake) wokeAt = elapsed;
      return true;
    },
    pose(elapsed) {
      const time = wokeAt === null ? Infinity : elapsed - wokeAt;
      return {
        tokens: tokens || time < 0.75,
        awake: time < 5.5,
        reach: time < 0.75 ? Math.sin(time / 0.75 * Math.PI) : 0,
        pull: time >= 1 && time < 1.9 ? Math.sin((time - 1) / 0.9 * Math.PI) ** 2 : 0,
        remark: time >= 2.1 && time < 5.5 ? 'Damn it! There goes breakfast.' : null
      };
    }
  };
}

export function sleepingGamblerDialogue(gambler) {
  const reply = (label, next) => ({label, next, playerMood: 'attentive'});
  if (!gambler.hasTokens) return {
    text: 'The man is fast asleep.', speaker: 'Narrator', mood: 'asleep',
    mustContinue: true, replies: [{...reply('Leave him alone', null), conversationExit: true}]
  };
  const awake = (text, replies, action, mood = 'awake') => ({
    text, mood, replies, action, mustContinue: replies.length > 0
  });
  return {
    text: gambler.keenSenses === 'Low' ? "You notice a few milk tokens in the sleeping man's payout tray."
      : gambler.keenSenses === 'High' ? 'You notice milk tokens in the payout tray, including several partially concealed beneath its rim.'
        : 'You notice the sleeping man has milk tokens in the payout tray.',
    speaker: 'Narrator', mood: 'asleep', mustContinue: true,
    replies: [
      reply('Wake the man', awake('What?!', [
        reply('Continue', awake('What time is it? Where am I?!', [
          reply('Continue', awake('Who are you?', [
            reply('You have tokens in the tray.', awake('Mine! Get back! Mine!', [], 'wakeSleepingGambler', 'protective'))
          ], undefined, 'drowsy'))
        ], undefined, 'dismayed'))
      ])),
      reply('Steal the tokens', () => {
        const success = gambler.attemptTheft();
        if (success === null) return null;
        if (success) return {exitAction: 'stealSleepingGamblerTokens'};
        return {
          text: 'You clumsily knock several tokens against the payout tray.',
          speaker: 'Narrator', mood: 'awake', mustContinue: true, enterAction: 'failSleepingGamblerTheft',
          replies: [reply('Continue', awake('WHAT?!', [{
            label: 'Good morning!', playerMood: 'alarmed', next: awake('GET YOUR HANDS OFF MY WINNINGS!', [{
              label: 'Congratulations, by the way.', playerMood: 'worried', next: null
            }], undefined, 'protective')
          }]))]
        };
      }),
      {...reply('Leave him alone', null), conversationExit: true}
    ]
  };
}
