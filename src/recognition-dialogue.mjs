import {recognitionExchange} from './character-knowledge.mjs';

const skim = {
  4: [["Have we met before? I'm having trouble remembering people.",'thinking','No! Absolutely not!','distressed'],['Oh. Okay.','attentive','I do hope your condition persists.','attentive']],
  2: [['Is that an important job?','thinking','What makes you ask that, kid?','attentive'],["You've got a very fancy mop.",'happy','...','exasperated'],['Continue','attentive','Yes. A very fancy mop.','attentive']],
  1: [['Excuse me, have you seen anyone famous around here?','thinking','No, my lord.','attentive'],['Not much of a celebrity establishment, then.','attentive','Evidently not, kid.','exasperated']],
  6: [["I've lost my memory. Do you know who I am?",'thinking','No, kid.','attentive'],['Do you know who you are?','thinking',"A janitor. And that's all either of us needs to remember.",'conspiratorial']],
  5: [["Excuse me, I'm trying to find someone who might recognise me. I've lost my memory.",'thinking','How unfortunate.','attentive'],["You don't look familiar.",'thinking','This conversation is becoming considerably less unfortunate.','attentive']],
  3: [['Do you work here?','thinking','No, kid. I mop floors recreationally.','exasperated'],['Oh! Is it fun?','happy','Good meadows.','exasperated']],
  7: [["Excuse me. I've lost my memory. Am I a janitor too?",'thinking','Have you got a mop?','attentive'],['No.','thinking','Then your prospects are considerably better than mine.','wistful']]
};
const milo = {
  4: [["I'm sorry. Am I supposed to know you?",'thinking',"Please don't talk to me.",'worried'],["I've lost my memory.",'worried','Sometimes I wish I could lose mine.','sad'],["What's your name?",'thinking','Milo. Keep your voice down.','worried']],
  2: [['Is there a fancy dress party somewhere?','thinking','No.','worried'],["Oh. What's your name?",'attentive','Milo.','worried'],["I'M PIP!",'happy',"Please don't shout.",'worried']],
  1: [["Oh! I didn't see you there.",'alarmed',"I'd prefer it if you hadn't.",'worried'],['Sorry. Are you alright?','sorry',"Please don't talk to me. Your presence attracts the Baron.",'worried'],["What's your name?",'thinking','Milo. Please keep your voice down.','worried']],
  6: [["I've lost my memory. Do you think that means I don't owe the Baron any money?",'thinking',"I wouldn't suggest trying that argument.",'worried'],['Have you tried it?','thinking','There are many things I wish I could forget.','sad'],["What's your name?",'thinking','Milo.','worried']],
  5: [["Oh! Sorry, I didn't see you there.",'alarmed','Good.','relieved'],["I'm trying to find someone who knows me. I've lost my memory.",'thinking',"Believe me, you're better off not being recognised around here.",'sad'],["What's your name?",'thinking','Milo. Quietly, please.','worried']],
  3: [['Are you cold?','thinking','What?','worried'],["That doesn't look like a very warm blanket.",'thinking',"It's not a blanket.",'sad'],["Oh. I'm Pip, by the way.",'happy','Milo. Please keep your voice down.','worried']],
  7: [['Have you lost your memory too?','thinking','No.','worried'],['Oh. You just looked a bit lost.','thinking','...','sad'],['Continue','attentive','I suppose I am.','sad'],["I'm Pip. Apparently.",'attentive','Milo.','worried']]
};
const politician = {
  4: [["I've lost my memory. Do you know what I do for a living?",'thinking','What? Do I look like the Minister for Amnesiacs?!','irritated'],['Are you?','thinking','NO! Rural Affairs!','angry']],
  2: [["Why don't you just keep putting money in until you win?",'thinking',"What do you think I've been doing?!",'irritated'],["Won't you run out of money?",'thinking',"Not while I'm the Minister of Rural Affairs!",'smug']],
  1: [['Are you winning?','thinking',"No! Damn it! I'll have to request more funding.",'irritated'],['From whom?','thinking','The treasury, obviously!','irritated'],['Why would the treasury give you money?','thinking',"I'm the Minister of Rural Affairs, you idiot!",'angry']],
  6: [["I've forgotten who I am.",'worried','Fascinating.','weary'],['Have you forgotten who you are?','thinking',"NO! I'M THE MINISTER OF RURAL AFFAIRS!",'angry'],['Oh, good.','happy','', 'weary']],
  5: [["Have we met before? I've lost my memory.",'thinking',"Possibly. If you're after an appointment, contact my office.",'weary'],["You've got an office here?",'thinking','AT THE MINISTRY OF RURAL AFFAIRS!','angry']],
  3: [['Are you rich?','thinking','Personally? Not anymore.','weary'],["But you've still got money.",'thinking','One of the considerable advantages of being the Minister of Rural Affairs.','smug']],
  7: [['Do you work for the Baron?','thinking','No.','irritated'],['Do I?','thinking','HOW WOULD I KNOW?!','angry'],['I thought you might be someone important.','thinking',"I'M THE MINISTER OF RURAL AFFAIRS!",'angry'],['Oh! Good guess, then.','happy','','weary']]
};

export function recognitionIntroduction(character, mask, end) {
  const rows = {skim, milo, politician}[character][mask];
  const annotated = rows.map(row => {
    const [label, playerMood, text, mood] = row;
    const learns = character === 'milo' && text.startsWith('Milo.') ? 'miloName'
      : character === 'politician' && /Rural Affairs|RURAL AFFAIRS/.test(text) ? 'politicianProfession' : undefined;
    return [label, playerMood, text, mood, learns ? {learns} : {}];
  });
  return recognitionExchange(annotated, end);
}
