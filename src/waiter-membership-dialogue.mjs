const staff = (text, mood = 'attentive') => ({text, mood, exactNpcPortrait: true});
const pip = (text, playerMood = 'thinking') => ({text, speaker: 'Pip', mood: 'attentive', playerMood, exactPlayerPortrait: true});

export const membershipQuestion = 'Do all guests pay for milk?';

const variants = new Map([
  ['lin-waitress', [
    staff('No, sir.'),
    pip('Why not?'),
    staff('Most of our guests are members. Refreshments are included in their membership.'),
    pip('How much is membership?'),
    staff('Ten thousand coins, sir.'),
    pip('TEN THOUSAND?!', 'alarmed'),
    staff('Per week, sir.')
  ]],
  ['blonde-waitress', [
    staff("Oh, no! Only the ones who aren't members.", 'pleased'),
    pip("Why's that?"),
    staff("Members get all the milk they want! Isn't that lovely?", 'pleased'),
    pip('How much does membership cost?'),
    staff('Ten thousand coins!', 'pleased'),
    pip('TEN THOUSAND?!', 'alarmed'),
    staff('Every week! Imagine having that much money!', 'pleased')
  ]],
  ['female-waiter', [
    staff("No, sir. Most of our regular guests don't."),
    pip('Why not?'),
    staff("They're members, sir. Milk is included in their membership fee."),
    pip('How much is the membership fee?'),
    staff('Ten thousand coins, sir.'),
    pip('TEN THOUSAND?!', 'alarmed'),
    staff("That's the weekly rate, I'm afraid.", 'apologetic')
  ]],
  ['male-waiter', [
    staff('Certainly not, sir.'),
    pip('Why not?'),
    staff('The majority of our patrons enjoy the privileges of membership. Complimentary milk is one such privilege.'),
    pip('How much does membership cost?'),
    staff('A mere ten thousand coins, sir.', 'pleased'),
    pip('A MERE TEN THOUSAND?!', 'alarmed'),
    staff('Per week, naturally.')
  ]],
  ['handlebar-waiter', [
    staff('By the Great Cow, no, sir!', 'welcoming'),
    pip('Why not?'),
    staff('Our esteemed members are entitled to an unlimited supply of the finest milk!', 'pleased'),
    pip('How much does membership cost?'),
    staff('Ten thousand coins, sir!', 'pleased'),
    pip('TEN THOUSAND?!', 'alarmed'),
    staff('PER WEEK, SIR!', 'pleased')
  ]],
  ['martini-waiter', [
    staff('Only those without a membership, sir.'),
    pip('Why?'),
    staff('Our more affluent patrons prefer not to concern themselves with such trivial transactions.'),
    pip('How much does membership cost?'),
    staff('Ten thousand coins, sir.'),
    pip('TEN THOUSAND?!', 'alarmed'),
    staff("Per week. I take it you're not interested?")
  ]]
]);

const extensions = new Map([
  ["lin-waitress", [
    [["Good meadows! Have you ever actually seen that many coins?", "alarmed"], ["No, sir.", "attentive"], ["What's the most you've ever seen?", "thinking"], ["A few hundred, perhaps.", "skeptical"], ["Where do they keep the rest?!", "alarmed"], ["I wouldn't know, sir.", "attentive"]],
    [["How long would it take you to earn that much?", "thinking"], ["I don't imagine I'd live long enough, sir.", "hurt"], ["What do these people do for a living?!", "exasperated"], ["I often wonder that myself, sir.", "skeptical"]]
  ]],
  ["blonde-waitress", [
    [["Does EVERY member pay that much?!", "alarmed"], ["Oh! One of the ladies was telling me she'd never paid for membership!", "pleased"], ["How did she become a member, then?", "thinking"], ["I don't know! She's quite pretty, though!", "pleased"], ["Can pretty people join for free?!", "alarmed"], ["Ooh! Do you think I could become a member?", "pleased"], ["That's not quite what I meant...", "exasperated"]],
    [["What if a member wants to bring a friend?", "thinking"], ["Oh, they do that all the time! Although some gentlemen bring a different lady every evening!", "pleased"], ["Do the ladies have to pay for milk?", "thinking"], ["I've never charged them!", "pleased"], ["So I just need to make friends with a member?", "thinking"], ["Ooh! Have you got someone in mind?", "pleased"], ["Not yet...", "thinking"]]
  ]],
  ["female-waiter", [
    [["Please tell me you're not responsible for collecting all that money!", "alarmed"], ["Good meadows, no, sir!", "hurried"], ["Oh, thank the Cow. Who collects it?", "relieved"], ["I imagine Mr Elias deals with that.", "attentive"], ["I wouldn't trust myself with ten thousand coins.", "worried"], ["Neither would I, sir.", "pleased"]],
    [["Could I pay for membership in florins instead?", "thinking"], ["I wouldn't know about membership, sir, but we're not permitted to accept florins.", "apologetic"], ["Not even for a glass of milk?!", "alarmed"], ["I'm afraid not.", "apologetic"], ["But they're legal tender!", "exasperated"], ["Perhaps you should raise that with Mr Elias, sir.", "attentive"]]
  ]],
  ["male-waiter", [
    [["What could possibly justify spending that much money on milk?!", "exasperated"], ["Many of our more distinguished patrons attend in a professional capacity, sir.", "attentive"], ["Professional?!", "alarmed"], ["Indeed. I've heard several gentlemen describe their attendance as a business expense.", "pleased"], ["How do I get a job like that?!", "alarmed"], ["I wouldn't know, sir. I'm a waiter.", "attentive"]],
    [["Surely there are cheaper places to drink milk?!", "exasperated"], ["Undoubtedly, sir.", "attentive"], ["Then why come here?!", "alarmed"], ["I imagine a gentleman is rather more concerned with whom he drinks his milk than where he drinks it.", "pleased"], ["So they're paying for the company?", "thinking"], ["Such matters are beyond my social standing, sir.", "attentive"]]
  ]],
  ["handlebar-waiter", [
    [["So if I somehow acquired ten thousand coins, I could become a member?", "thinking"], ["YOU, SIR?!", "offended"], ["Well, theoretically!", "exasperated"], ["Membership of this establishment is a most prestigious honour!", "pleased"], ["Is that a no?", "thinking"], ["I should imagine you'd require the approval of His Excellency!", "pleased"], ["Oh. Definitely a no, then.", "sad"]],
    [["What happens if a member loses all their money gambling?", "thinking"], ["A most unfortunate evening, sir!", "apologetic"], ["Would they be asked to leave?", "thinking"], ["GOOD MEADOWS, NO! I've served milk to gentlemen who've lost every coin in their possession!", "pleased"], ["But they can't pay for it!", "alarmed"], ["They're MEMBERS, sir!", "pleased"]]
  ]],
  ["martini-waiter", [
    [["Not at that price! How do you know who's a member?", "exasperated"], ["We're provided with a list, sir.", "attentive"], ["And everyone on that list has paid ten thousand coins?", "thinking"], ["It merely means they're on the list, sir.", "attentive"], ["Oh...", "thinking"], ["Indeed, sir.", "pleased"]],
    [["Not particularly. If they're spending ten thousand coins a week, why do they get so excited about winning a few coins?", "thinking"], ["An excellent question, sir.", "pleased"], ["Have you noticed that too?", "thinking"], ["Indeed. Some of our wealthiest patrons become remarkably distressed upon losing a handful of coins.", "attentive"], ["But these people are supposed to be millionaires!", "exasperated"], ["In florins, perhaps, sir.", "pleased"]]
  ]]
]);

function responseBranch(lines, menu) {
  let next = {replies: [{label: 'Continue', next: menu}]};
  for (let index = lines.length - 1; index >= 0; index--) {
    const [text, mood] = lines[index];
    if (index % 2 === 0) {
      next = {replies: [{label: text, playerMood: mood, exactPlayerPortrait: true, next: index === lines.length - 1 ? menu : next}]};
    } else {
      next = {...staff(text, mood), ...(next ?? {})};
    }
  }
  return next.replies[0];
}

export function waiterMembershipDialogue(id, menu = null) {
  const branches = extensions.get(id)?.map(lines => responseBranch(lines, menu));
  return variants.get(id)?.reduceRight((next, beat) => next ? {
    ...beat, mustContinue: true, replies: [{label: 'Continue', next}]
  } : {...beat, replies: branches}, null);
}
