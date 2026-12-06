import {createCharacterKnowledge} from './character-knowledge.mjs';
import {characterAttributes} from './attributes.mjs';
import {mainEntrance, mainEntrancePortrait, createEntranceDialogue} from './main-entrance.mjs';
import {createArtworkDialogue} from './artwork-dialogue.mjs';
import {HALL_ARTWORKS, hallArtworkById} from './hall-artwork.mjs';
import {createPlantDialogue} from './pot-plant-dialogue.mjs';
import {audio} from './audio/game-audio.mjs';
import {divingBoardDialogue} from './diving-board.mjs';
import {createPortraitLoader} from './portrait-loader.mjs';
import {facialPortraitAlternates} from './portrait-alternates.mjs';
import {createPipeConversation} from './pipe-dialogue.mjs';
import {brieMysticIntervention, mysticSingleDialogue, mysticSingleQuestion} from './mystic-single-dialogue.mjs';
import {createBrieBoyfriendTopic, createBrieCurdTopic} from './brie-curd-dialogue.mjs';
import {createProfessorInterview} from './professor-interview.mjs';
import {baronCurdReply} from './baron-curd-dialogue.mjs';
import {createMysticVisibilityDialogue} from './mystic-visibility-dialogue.mjs';
import {createLinDepartureReactions} from './lin-departure-dialogue.mjs';
import {createMilkMysticConversation, createMysticEliasFollowup, milkMysticId, milkMysticMoods} from './milk-mystic.mjs';
import {createDjConversation, djMoods, djTarget} from './dj-dialogue.mjs';
import {miloIntroduction, miloMenu} from './milo-dialogue.mjs';
import {createMiloGreeting} from './milo.mjs';
import {createDancerConversation, dancerMoods, dancerPortraitName, dancerTargets} from './dancer-dialogue.mjs';
import {accountingReplies} from './elias-accounting.mjs';
import {createSkimConversation, skimId} from './skim-dialogue.mjs';
import {createPracticeGuardConversation} from './practice-range-dialogue.mjs';
import {gamblerPortraits, sleepingGamblerDialogue, sleepingGamblerId} from './sleeping-gambler.mjs';
import {createPokieConversation, pokieId, pokiePortraits} from './pokie-dialogue.mjs';
import {createExecutiveConversation, executiveFraudWarning, executiveId, executiveMoods} from './executive-dialogue.mjs';
import {createPoliticianConversation, politicianId, politicianMoods} from './politician-dialogue.mjs';
import {slotPlayers} from './slot-machines.mjs';
import {creameryGuardDialogue} from './creamery-guard-dialogue.mjs';
import {createBartenderConversation, bartenderMoods} from './bartender-dialogue.mjs';
import {baronMoneyReply, additionalBaronReplies, baronCowGuardReply, baronDanceDialogue, baronGreetings, baronKarmaDialogue, DJ_ADMISSION_PRICE} from './baron-dialogue.mjs';
import {isBaronDancing} from './baron.mjs';
import {elias, eliasConversation, eliasDanceConversation, eliasPostDanceConversation, eliasFollowingConversation, eliasPassThroughAvailable, eliasPassThroughDialogue, eliasPortraits, eliasPokieBan, eliasPokieRefusal, eliasTaxConversation, eliasWelcome, vampireFollowup} from './elias.mjs';
import {commissionerMoods, createCommissionerConversation} from './commissioner-dialogue.mjs';
import {attendantMoods, createAttendantConversation} from './attendant-dialogue.mjs';
import {pilloryAttendant, pilloryCommissioner} from './pillory.mjs';
import {createProfessorConversation, professorMoods} from './professor-dialogue.mjs';
import {professor} from './professor.mjs';
import {clothingReports, lifeguardDialogue, lifeguardMoods, lifeguardReplies, poolClothingInteraction} from './lifeguard-dialogue.mjs';
import {lifeguard, poolClothing} from './milk-pool.mjs';
import {availableReports, injuredMiloReply, lifeguardQualificationReport, poolReports, unattendedClothes} from './report-dialogue.mjs';
import {bartender} from './creamery.mjs';
import {partyGuests} from './party-guests.mjs';
import {staffIds} from './staff.mjs';
import {createWaiterConversation, linKindnessDialogue, waiterTippingIntervention} from './waiter-dialogue.mjs';
import {drawPipPortrait} from './pip-art.mjs';

const partyGuestCallsGuard = {
  text: 'Then get away from me! Guards!', mood: 'annoyed', action: 'callGuard'
};

const partyGuestOpening = (id, expressive) => ({
  text: "Where's your milk waiter?", mood: !expressive ? 'attentive' : id === 'plum' ? 'delighted' : 'amused', replies: [
    {label: "I'm not a waiter.", playerMood: 'thinking', next: partyGuestCallsGuard},
    {label: "I'll go get it.", playerMood: 'attentive', next: {
      text: "And hurry up with it. And where's your suit?", mood: id === 'plum' ? 'smug' : 'skeptical', replies: [
        {label: "I'm sorry.", playerMood: 'sorry', next: {
          text: 'Unacceptable. I must raise a complaint with the Baron!', mood: id === 'plum' ? 'shocked' : 'appalled'
        }},
        {label: "Actually I'm not a waiter.", playerMood: 'worried', next: partyGuestCallsGuard}
      ]
    }}
  ]
});

const postEscortWarning = {
  text: 'Central? Please send a guard to protect our esteemed female guests in the bottom left corner.',
  mood: 'radio', replies: [
    {label: 'Continue', playerMood: 'worried', next: {
      text: 'You have been warned. They are out of league.', mood: 'formal', replies: [
        {label: 'I just wanted to...', playerMood: 'sorry', next: {
          text: "Don't! Actually, open your wallet! Yes, I'll take that!", mood: 'angry', action: 'fineAndSecureGuests'
        }}
      ]
    }}
  ]
};

const guestGateWarning = {
  text: "Sir, stop bothering the ladies. Please leave or I'll have to shoot you.", mood: 'formal', replies: [
    {label: "You'll shoot me?", playerMood: 'alarmed', next: {text: "Yes. Baron's orders.", mood: 'deadpan'}},
    {label: "You can't shoot me, that's illegal!", playerMood: 'worried',
      next: {text: 'The Baron owns the courts. Try me.', mood: 'suspicious'}}
  ]
};

const guardOpening = 'Do you have a problem to report? Otherwise, get out of my way.';
const cowGuardQuestions = new Set([
  'Are those guards cows?',
  'Are you a cow?',
  'Why are all the guards cows?',
  'Why is the guard a cow?',
  'Why do you have cows for guards?',
  'Why are the guards cows?',
  'You seem like a smart man. Why are the guards cows?',
  'Am I crazy, or are the guards cows?',
  "The guards. Please tell me they're cows.",
  'How can a cow operate a gun?'
]);

const cowReply = {
  label: 'Are you a cow?', playerMood: 'thinking', once: 'guardCowQuestion', consumeOnSelect: true,
  next: {text: 'I am a guard.', mood: 'deadpan', replies: [
    {label: 'But you have horns.', playerMood: 'thinking', next: {text: 'I am a guard.', mood: 'deadpan'}}
  ]}
};

const postedGuardOpening = 'If you have something to report, find one of the roving security officers';
const postedGuardReplies = [
  cowReply,
  {
    label: 'Why do you have an assault rifle?', playerMood: 'thinking',
    next: {text: 'To guard the milk.', mood: 'deadpan'},
    once: 'postedGuardRifleQuestion', consumeOnSelect: true
  }
];

const guardReplies = [
  cowReply,
  {
    label: "No, I don't have anything to report.", playerMood: 'attentive',
    next: {text: 'Then get out of my way!', mood: 'speaking'}
  },
  {
    label: 'Yes I do.', playerMood: 'attentive',
    next: {text: "All right. What do you have to report?", mood: 'suspicious', replies: [
      {label: 'Actually, never mind.', playerMood: 'thinking', next: {text: 'Excellent. A problem that resolves itself. My favourite kind.', mood: 'deadpan'}}
    ]}
  }
];

const baronReplies = [
  {
    label: 'Do you own this place?', once: 'baronOwnership', consumeOnSelect: true, playerMood: 'thinking',
    next: {text: 'Of course, I own nearly every place.', mood: 'laughing'}
  }
];

const followingReply = {
  label: 'Are you following me?', once: 'baronFollowing', consumeOnSelect: true, playerMood: 'thinking',
  next: {text: 'Following you? Never! I am merely managing my institution.', mood: 'suspicious'}
};

const watchingReply = {
  label: 'Why do you keep watching me?', once: 'baronWatching', consumeOnSelect: true, playerMood: 'thinking',
  next: {text: 'What are you talking about young Pip?', mood: 'pleased', replies: [
    {
      label: 'Your eyes never leave me.', playerMood: 'attentive',
      next: {text: 'Pip my boy, I am merely supervising the business.', mood: 'pleased'}
    }
  ]}
};

function availableBaronReplies(baron) {
  const replies = [...baronReplies];
  if (baron.completedRugTrips >= 3) replies.push(followingReply);
  if (baron.watchedDirections.size >= 6) replies.push(watchingReply);
  return replies;
}

const portraits = {
  baron: {row: 1, expressions: ['pleased', 'laughing', 'displeased']},
  milo: {row: 2, expressions: ['worried', 'sad', 'relieved']},
  guard: {row: 3, expressions: ['deadpan', 'suspicious', 'speaking']}
};

const reportPortraits = new Map(['guard-angry', 'guard-radio', 'guard-listening', 'guard-formal', 'milo-angry'].map(name =>
  [name, new URL('../assets/dialogue/' + name + '.webp', import.meta.url)]));
const injuredMiloPortraits = new Map(['worried', 'sad', 'relieved', 'angry', 'defiant'].map(mood =>
  [mood, new URL('../assets/dialogue/milo-injured/' + mood + '.webp', import.meta.url)]));
const sharedPortraitLoader = createPortraitLoader();
export function disposeDialoguePortraits(){sharedPortraitLoader.dispose();}
const portraitAtlas = new URL('../assets/dialogue/portraits.webp', import.meta.url);

const pipePortraitMoods = [
  'attentive', 'flustered', 'apologetic', 'relieved', 'angry',
  'smug', 'unimpressed', 'proud', 'disgusted'
];

const npcExpressions = new Map([
  ...Object.entries(portraits).map(([id, portrait]) => [id, portrait.expressions]),
  [djTarget.id, djMoods],
  [milkMysticId, milkMysticMoods],
  ['pipe', pipePortraitMoods],
  ['pot-plant', ['attentive']],
  [mainEntrance.id, ['attentive']],
  ...HALL_ARTWORKS.map(({id}) => [id, ['attentive']]),
  ...dancerTargets.map(({id}) => [id, dancerMoods]),
  ...partyGuests.map(({id}) => [id, ['attentive', 'annoyed']]),
  [skimId, ['attentive', 'distressed']],
  [sleepingGamblerId, gamblerPortraits],
  ...staffIds.filter(id => id !== skimId).map(id => [id, ['attentive']]),
  [bartender.id, bartenderMoods],
  [elias.id, eliasPortraits],
  [lifeguard.id, lifeguardMoods],
  [professor.id, [...professorMoods, 'notebook']],
  [pilloryAttendant.id, attendantMoods],
  [pilloryCommissioner.id, commissionerMoods],
  [executiveId, executiveMoods.filter(mood => mood !== 'tousled')],
  [politicianId, politicianMoods]
]);

const extraPortraitMoods = new Map([
  ['baron', ['suspicious', 'flustered', 'winded', 'milk-drool', 'sipping']],
  ['milo', ['defiant']],
  [bartender.id, ['offended', 'amused']],
  [lifeguard.id, ['sheepish']],
  [skimId, ['exasperated', 'wistful', 'conspiratorial']],
  ['plum', ['delighted', 'smug', 'shocked']],
  ['emerald', ['amused', 'skeptical', 'appalled']],
  [sleepingGamblerId, ['drowsy', 'protective', 'dismayed']],
  ...staffIds.filter(id => id !== skimId && id !== 'lin-waitress' && id !== 'handlebar-waiter' && id !== 'blonde-waitress').map(id => [id, ['welcoming', 'apologetic', 'hurried', 'pleased']]),
  ['blonde-waitress', ['welcoming', 'apologetic', 'hurried', 'pleased',
    'shocked', 'angry', 'worried', 'gossiping', 'lovestruck', 'confused', 'sulking', 'thinking']],
  ['handlebar-waiter', ['welcoming', 'apologetic', 'hurried', 'pleased', 'offended']],
  ['lin-waitress', ['welcoming', 'apologetic', 'hurried', 'pleased', 'angry', 'hurt', 'skeptical', 'blushing']]
]);

function extraPortraitUrl(id, mood, withoutMilk) {
  if (!withoutMilk && extraPortraitMoods.get(id)?.includes(mood)) {
    return new URL('../assets/dialogue/expressions/' + id + '-' + mood + '.webp', import.meta.url);
  }
  return null;
}

const expressionFamilies = [
  ['attentive', 'deadpan', 'formal', 'speaking', 'polite', 'reserved', 'weary'],
  ['thinking', 'skeptical', 'suspicious', 'stern', 'deadpan'],
  ['happy', 'pleased', 'welcoming', 'amused', 'delighted', 'laughing', 'laugh', 'current-smile', 'exuberant', 'excited', 'big-excited-smile', 'relieved', 'blushing'],
  ['sad', 'despondent', 'dismayed', 'wistful', 'sorry', 'worried', 'distressed', 'nervous', 'sheepish', 'apologetic', 'hurt'],
  ['alarmed', 'flustered', 'shocked', 'stressed', 'hurried', 'worried', 'appalled', 'exasperated'],
  ['angry', 'demonic-angry', 'frown', 'frowning', 'displeased', 'irritated', 'annoyed', 'offended', 'insulted', 'defiant', 'appalled'],
  ['smug', 'self-assured', 'self-assured-smirk', 'condescending', 'devious', 'conspiratorial', 'evil-laugh']
];

export function createPortraitRotation() {
  const lastVariants = new Map();
  return {
    select(character, key, variantCount, advance, preview = false) {
      if (variantCount < 2) return 0;
      if (!lastVariants.has(character)) lastVariants.set(character, new Map());
      const variants = lastVariants.get(character);
      const previous = variants.get(key);
      const selected = advance ? ((previous ?? -1) + 1) % variantCount : previous ?? 0;
      if (advance && !preview) variants.set(key, selected);
      return selected;
    }
  };
}

function chooseExpression(mood, alternatives, history) {
  let selected = mood;
  if (history.mood === mood && history.count >= 2) {
    selected = alternatives.find(expression => expression !== mood) ?? mood;
  }
  history.count = history.mood === selected ? history.count + 1 : 1;
  history.mood = selected;
  return selected;
}

const pipReactions = {
  angry: ['alarmed', 'worried'],
  displeased: ['worried', 'thinking'],
  distressed: ['worried', 'sorry'],
  sad: ['sorry', 'worried'],
  stressed: ['worried', 'alarmed'],
  happy: ['happy', 'attentive'],
  laughing: ['happy', 'thinking'],
  excited: ['happy', 'alarmed'],
  skeptical: ['thinking', 'attentive'],
  hurt: ['sorry', 'worried'],
  blushing: ['happy', 'worried']
};

const cameraPortrait = new URL('../assets/dialogue/security-camera.webp', import.meta.url);

function standalonePortraitUrl(id, withoutMilk = false, mood, splattered = false, tousled = false) {
  if (hallArtworkById.has(id)) return hallArtworkById.get(id).portrait;
  if (id === mainEntrance.id) return mainEntrancePortrait;
  if (id === 'pot-plant') return new URL('../assets/hall/potted-plant.webp', import.meta.url);
  if (id === 'diving-board') return new URL('../assets/dialogue/diving-board.webp', import.meta.url);
  if (id === 'pipe') return new URL('../assets/dialogue/pipe/' + (mood ?? 'attentive') + '.webp', import.meta.url);
  if (id === milkMysticId) return new URL('../assets/dialogue/milk-mystic/' + mood + '.webp', import.meta.url);
  if (id === djTarget.id) return new URL('../assets/dance/portraits/dj-' + mood + '.webp', import.meta.url);
  if (id === 'security-camera') return cameraPortrait;
  if (id.startsWith('dancer-')) return new URL('../assets/dance/portraits/' + dancerPortraitName(id, mood), import.meta.url);
  if (id === skimId && mood === 'distressed') return new URL('../assets/waiters/edmund-vale-distressed-portrait.webp', import.meta.url);
  if (id === sleepingGamblerId) return new URL('../assets/slots/gambler-' + mood + '.webp', import.meta.url);
  if (id === pokieId) return new URL('../assets/slots/pokie-' + mood + '.webp', import.meta.url);
  if (id === pilloryCommissioner.id) return new URL('../assets/dialogue/commissioner/' + mood + (splattered ? '-milk.webp' : '.webp'), import.meta.url);
  if (id === pilloryAttendant.id) return new URL('../assets/dialogue/attendant/' + mood + '.webp', import.meta.url);
  if (id === elias.id) return new URL('../assets/dialogue/elias/' + mood + '.webp', import.meta.url);
  if (id === professor.id) return new URL('../assets/dialogue/professor/' + mood + '.webp', import.meta.url);
  if (id === poolClothing.id) return new URL('../assets/pool/clothes.webp', import.meta.url);
  if (id === lifeguard.id) return new URL('../assets/dialogue/lifeguard-' + mood + '.webp', import.meta.url);
  if (id === bartender.id) return new URL(mood === 'deadpan' ? '../assets/dialogue/creamery-bartender.webp'
    : '../assets/dialogue/bartender/' + mood + '.webp', import.meta.url);
  if (partyGuests.some(guest => guest.id === id)) {
    const suffix = mood === 'annoyed' ? '-annoyed-portrait.webp' : '-portrait.webp';
    return new URL('../assets/guests/' + id + suffix, import.meta.url);
  }
  if (id === executiveId && executiveMoods.includes(mood)) {
    const variant = tousled && mood !== 'tousled' ? '-tousled' : '';
    return new URL('../assets/slots/' + id + '-' + mood + variant + '-portrait.webp', import.meta.url);
  }
  if (id === politicianId && politicianMoods.includes(mood) && mood !== 'weary') {
    return new URL('../assets/slots/' + id + '-' + mood + '-portrait.webp', import.meta.url);
  }
  if (slotPlayers.some(player => player.id === id)) return new URL('../assets/slots/' + id + '-portrait.webp', import.meta.url);
  const filename = id + (withoutMilk ? '-empty-portrait.webp' : '-portrait.webp');
  return new URL('../assets/waiters/' + filename, import.meta.url);
}

const alternateNpcPortraits = new Map([
  [professor.id, new Map([...professorMoods, 'notebook'].map(mood => {
    const suffixes = mood === 'thinking' ? ['-alt', '-alt-2'] : ['-alt'];
    return [mood, suffixes.map(suffix => standalonePortraitUrl(professor.id, false, mood + suffix))];
  }))],
  [elias.id, new Map([['current-smile', [new URL('../assets/dialogue/elias/current-smile-alt.webp', import.meta.url)]]])],
  [skimId, new Map([['attentive', [new URL('../assets/waiters/edmund-vale-attentive-alt-portrait.webp', import.meta.url)]]])]
]);

function portraitArtworkKey(base, character, mood) {
  return base ? base.pathname.split('/assets/').at(-1) : 'atlas:' + character + '/' + mood;
}

export function createDialogue(baron, {portraitLoader = sharedPortraitLoader, onMusicState, onAction, tallies, placePokieWager, transactMysticMoney, sleepingGambler, baronStanding, baronDiscoveries, hasSeenCowGuard, hasKarmaChanged, hasPlayedMilkBalloon, isCommissionerSplattered, getStolenClothing, canReportMilo, canReportPillory, canReportPool, canReportPoolClothes, takeMiloInjury, hasDjAccess, hasSeenDjDairy, hasSeducedExecutive, hasReceivedLinGift, hasVisitedMilkPool, hasLinLeft, hasHeardJadeCowGuard, canDeliverDjGift, hasTippedAnyone} = {}) {

  const knowledge = createCharacterKnowledge();
  const panel = document.getElementById('conversation');
  panel.tabIndex = -1;
  let keyboardInput = false;
  document.addEventListener('pointerdown', () => { keyboardInput = false; });
  document.addEventListener('keydown', () => { keyboardInput = true; }, true);
  const map = document.getElementById('game').closest('.viewport');
  const info = document.getElementById('info').closest('.panel');
  const controls = document.querySelector('.controls');
  const interact = document.getElementById('interact');
  const title = document.getElementById('conversation-title');
  const pokieCounter = document.getElementById('pokie-coin-counter');
  const speaker = document.getElementById('conversation-speaker');
  const line = document.getElementById('conversation-line');
  const replyList = document.getElementById('conversation-replies');
  const advance = document.getElementById('conversation-advance');
  const playerPortrait = document.getElementById('conversation-player');
  const playerArt = playerPortrait.querySelector('canvas');
  const npcPortrait = document.getElementById('conversation-npc');
  let musicState = null;
  let musicCue = null;
  let musicScripted = false;
  let greetingIndex = 0;
  let bartenderGreetingIndex = 0;
  let metDancingBaron = false;
  let completedBaronCowEncounters = 0;
  let slappedByBaron = false;
  let askedEliasAboutVampires = false;
  let spokeToCreamery = false;
  const pipeOpening = createPipeConversation(() => ({
    coins: 100, karma: 0, ...baronStanding?.(),
    communist: politicalDispositions.communist, spokeToCreamery, askedEliasAboutVampires,
    seenCowGuard: hasSeenCowGuard?.(), metMystic: mysticVisibility.hasMetMystic()
  }));
  let vampireStage = 0;
  let askedBaronForMoney = false;
  const usedReplies = new Set();
  const politicalDispositions = {communist: false};
  let populism = 0;
  let reportedBaronFollowing = false;
  let heardLifeguardCannotSwim = false;
  let askedPoolEntry = false;
  let askedClothesQuestion = false;
  let admittedClothingTheft = false;
  const closeButton = document.getElementById('conversation-close');
  let action = null;
  let activeTarget;
  let passThroughAvailableAtOpen = false;
  let autoClose;
  let disguise;
  let pipLipstick = false;
  const executiveOpening = createExecutiveConversation(() => baronStanding?.()?.coins ?? 0,
    () => hasLinLeft?.() && hasSeducedExecutive?.());
  const linDepartureReaction = createLinDepartureReactions();
  let departureMenu;
  let brieMenu;
  const spokenToMysticStaff = new Set();
  let finishedBrieBoyfriend = false;
  let finishedGenevieveSingle = false;
  let usedMysticSingle = false;
  let returningToBrie = false;
  const brieBoyfriendTopic = createBrieBoyfriendTopic();
  const brieCurdTopic = createBrieCurdTopic();
  const mysticVisibility = createMysticVisibilityDialogue();
  const pokieOpening = createPokieConversation(placePokieWager);
  const practiceGuardOpening = createPracticeGuardConversation();
  let skimSpillFollowupPending = false;
  const skimOpening = createSkimConversation(() => knowledge.miloCampaign, () => baronStanding?.() ?? {}, knowledge);
  const askedAboutCowGuards = new Set();
  const mysticEliasFollowup = createMysticEliasFollowup();
  const mysticOpening = createMilkMysticConversation(() => ({
    lin: {
      relationship: waiterOpening.relationship(),
      normal: waiterOpening.relationship() === 'normal',
      chats: waiterOpening.completedLinChats(),
      seduced: hasSeducedExecutive?.(),
      receivedGift: hasReceivedLinGift?.()
    },
    seenDj: hasSeenDjDairy?.(),
    coins: baronStanding?.()?.coins ?? 0,
    canBuyHint: (baronStanding?.()?.coins ?? 0) >= 1,
    askedFourCharacters: askedAboutCowGuards.size >= 4,
    askedAboutVampires: askedEliasAboutVampires
  }), undefined, transactMysticMoney);
  const djOpening = createDjConversation(() => hasSeducedExecutive?.(),
    () => (baronStanding?.()?.coins ?? 0) >= 5, canDeliverDjGift);
  const dancerOpening = createDancerConversation(hasHeardJadeCowGuard, () => askedAboutCowGuards.size > 0);
  let heardLifeguardBunnies = false;
  let heardLifeguardBeauties = false;
  const waiterOpening = createWaiterConversation(() => baronStanding?.()?.coins ?? 0, () => askedAboutCowGuards.size > 0, () => hasSeducedExecutive?.(), () => ({
    clothing: getStolenClothing?.(), visited: hasVisitedMilkPool?.(),
    heardBunnies: heardLifeguardBunnies, heardBeauties: heardLifeguardBeauties,
    karma: baronStanding?.()?.karma ?? 0
  }), () => characterAttributes, knowledge);
  const bartenderConversation = createBartenderConversation({
    lactoseTolerance: () => characterAttributes.lactoseTolerance,
    balance: () => baronStanding?.()?.coins ?? 100
  });
  const politicianOpening = createPoliticianConversation(() => baronStanding?.()?.karma ?? 0, Math.random, {
    knowledge, communist: () => politicalDispositions.communist,
    onPopulistChoice: () => { populism += 1; },
    onThreat: () => onAction?.('blackmailPolitician', activeTarget)
  });
  const commissionerOpening = createCommissionerConversation(() => ({
    karma: baronStanding?.()?.karma ?? 0, communist: politicalDispositions.communist
  }), delta => onAction?.(delta > 0 ? 'commissionerOpeningKind' : 'commissionerOpeningCruel', activeTarget), () => { populism += 1; });
  const attendantOpening = createAttendantConversation();
  const professorOpening = createProfessorConversation();
  const professorInterview = createProfessorInterview();
  const guestGreetingSeen = new Set();
  const miloGreeting = createMiloGreeting();
  let metMilo = false;
  let spokeToDjDairy = false;
  let spokeToProfessor = false;
  let miloWasInjured = false;
  let miloInjuryReplyPending = false;

  function openMilo() {
    const newlyInjured = Boolean(takeMiloInjury?.());
    miloWasInjured ||= newlyInjured;
    miloInjuryReplyPending ||= newlyInjured;
    if (!metMilo) {
      metMilo = true;
      const greeting = miloWasInjured ? "Shh! I'm trying to stay out of the Baron's way." : miloGreeting();
      return miloIntroduction(greeting, knowledge, () => openMilo());
    }
    const injuryReply = miloInjuryReplyPending ? injuredMiloReply : null;
    miloInjuryReplyPending = false;
    return miloMenu(miloGreeting(miloWasInjured), slappedByBaron, injuryReply, miloWasInjured, hasSeenCowGuard?.(), knowledge);
  }

  const entranceOpening = createEntranceDialogue({balance: () => baronStanding?.().coins ?? 100});
  const artworkOpening = createArtworkDialogue({balance: () => baronStanding?.().coins ?? 100});
  const plantOpening = createPlantDialogue({balance: () => baronStanding?.().coins ?? 100});
  const requestPortrait = portraitLoader;
  const pipHistory = {};
  const artwork = createPortraitRotation();

  let portraitRevision = 0;
  let paintedCharacter;

  function resolvePortrait(character, mood, withoutMilk, speaking, preview = false) {
    const expressions = [
      ...(npcExpressions.get(character) ?? []),
      ...(!withoutMilk ? extraPortraitMoods.get(character) ?? [] : [])
    ];
    const special = (character === djTarget.id && mood === 'microphone') || reportPortraits.has(character + '-' + mood) || mood === 'tousled' || mood === 'asleep';
    if (expressions.length && !special && !expressions.includes(mood)) mood = expressions[0];
    const extraPortrait = extraPortraitUrl(character, mood, withoutMilk);
    const reportPortrait = reportPortraits.get(character + '-' + mood);
    const injuredPortrait = character === 'milo' && miloWasInjured ? injuredMiloPortraits.get(mood) : null;
    const base = injuredPortrait ?? extraPortrait ?? reportPortrait
      ?? (!portraits[character] ? standalonePortraitUrl(character, withoutMilk, mood, isCommissionerSplattered?.(), pipLipstick) : null);
    const existing = !special && !withoutMilk && !injuredPortrait
      ? alternateNpcPortraits.get(character)?.get(mood) : undefined;
    const key = portraitArtworkKey(base, character, mood);
    const facial = facialPortraitAlternates.get(key);
    const variants = existing ?? (facial ? [new URL('../' + facial, import.meta.url)] : []);
    const variant = artwork.select(character, key, variants.length + 1, speaking, preview);
    const selected = variants[variant - 1] ?? base ?? portraitAtlas;
    return {mood, urls: [...new Set([base ?? portraitAtlas, ...variants].map(url => url.href))], url: selected.href, standalone: Boolean(base), injuredPortrait, reportPortrait};
  }

  function setPortrait(element, character, node, withoutMilk) {
    const {mood, url, standalone, injuredPortrait, reportPortrait} = resolveNodePortrait(node, character, withoutMilk);
    const revision = ++portraitRevision;
    element.dataset.portrait = character;
    element.dataset.expression = mood;
    element.dataset.requestedPortrait = url;
    element.dataset.injured = String(Boolean(injuredPortrait));
    if (paintedCharacter !== character) {
      paintedCharacter = undefined;
      element.classList.add('standalone-portrait');
      element.style.removeProperty('--portrait-image');
      delete element.dataset.paintedPortrait;
    }
    requestPortrait(url, 0, () => {
      if (revision !== portraitRevision) return;
      paintedCharacter = character;
      element.classList.toggle('milo-injury-portrait', Boolean(injuredPortrait));
      element.classList.toggle('report-portrait', Boolean(reportPortrait));
      element.classList.toggle('standalone-portrait', Boolean(standalone));
      if (standalone) {
        element.style.setProperty('--portrait-image', `url(${url})`);
      } else {
        element.style.setProperty('--portrait-atlas', `url(${url})`);
        const {row, expressions} = portraits[character];
        element.style.setProperty('--portrait-position', `${expressions.indexOf(mood) * 50}% ${row * 100 / 3}%`);
      }
      element.dataset.paintedPortrait = url;
    });
  }

  function resolveNodePortrait(node, character, withoutMilk, preview = false) {
    const keepLinExpression = character === 'lin-waitress' && ['angry', 'hurt', 'skeptical', 'blushing'].includes(node.mood);
    const directionOnly = Boolean(node.direction && !node.text?.trim());
    const notebook = character === professor.id && node.mood === 'notebook' && directionOnly;
    const speaking = notebook || (node.speaker !== 'Pip' && node.speaker !== 'Narrator' && !directionOnly && Boolean(node.text));
    return resolvePortrait(character, node.mood, !node.exactNpcPortrait && withoutMilk && !keepLinExpression,
      speaking, preview);
  }

  function preloadNext(node, character, withoutMilk, replies, priority = 1) {
    // Optional declarative hints cover dynamic factories without executing them.
    for (const mood of [...(node.preloadPortraits ?? []), ...replies.flatMap(reply => reply.preloadPortraits ?? [])]) {
      for (const url of resolvePortrait(character, mood, withoutMilk, false, true).urls) requestPortrait(url, priority);
    }
    const destinations = [node.advanceTo, node.fadeTo, ...replies.map(reply => reply.selectPipLine ?? reply.next)];
    for (let next of destinations) {
      // Preview authored destinations only. Dynamic replies can mutate dialogue or game state.
      if (next?.speaker === 'Pip') next = next.replies?.length === 1 ? next.replies[0].next : null;
      if (!next || typeof next !== 'object' || next.exitAction) continue;
      const {urls} = resolveNodePortrait(next, next.character ?? character, withoutMilk, true);
      for (const url of urls) requestPortrait(url, priority);
    }
  }

  function preloadNearby(nearest, visible) {
    function preload(target, priority) {
      const withoutMilk = target.withoutMilk || (target.serviceDuty && staffIds.includes(target.id) && !target.sweeps);
      const mood = target.id === professor.id ? 'thinking'
        : !withoutMilk && extraPortraitMoods.get(target.id)?.includes('welcoming') ? 'welcoming'
          : npcExpressions.get(target.id)?.[0];
      if (!mood) return;
      const moods = [mood, ...(npcExpressions.get(target.id) ?? [])].filter((value, index, all) => all.indexOf(value) === index).slice(0, 3);
      for (const expression of moods) for (const url of resolvePortrait(target.id, expression, withoutMilk, false, true).urls) requestPortrait(url, priority);
    }
    if (nearest) preload(nearest, 2);
    for (const target of visible) preload(target, 3);
  }

  requestPortrait(resolveNodePortrait(eliasWelcome, elias.id, false, true).url, 0);
  preloadNext(eliasWelcome, elias.id, false, eliasWelcome.replies, 0);

  function finishAction(finishedAction, target) {
    if (finishedAction === 'chargeDanceFee') {
      if (usedReplies.has(finishedAction)) return;
      usedReplies.add(finishedAction);
    }
    if (target?.id === 'pipe') pipeOpening.finish(finishedAction);
    if (finishedAction === 'finishBrieBoyfriend') finishedBrieBoyfriend = true;
    if (finishedAction === 'finishGenevieveSingle') finishedGenevieveSingle = true;
    if (finishedAction === 'finishMysticSingle' && !waiterOpening.hasStartedLinFlirting()) return;
    if (finishedAction === 'queueLinBrieReferral') {
      waiterOpening.queueBrieReferral();
      return;
    }
    if (finishedAction === 'finishLinBrieReferral') {
      waiterOpening.finishBrieReferral();
      return;
    }
    if (finishedAction === 'queueMysticEliasFollowup') {
      mysticEliasFollowup.queue();
      return;
    }
    if (finishedAction === 'finishMysticEliasFollowup') {
      mysticEliasFollowup.complete();
      return;
    }
    if (finishedAction === 'completeCurdistInterview') professorInterview.complete();
    if (['curdistCompensation', 'curdistCoercedCompensation', 'curdistWorkerReward', 'curdistMilk'].includes(finishedAction)
        && !professorInterview.applyEffect(finishedAction)) return;
    if (finishedAction === 'finishEliasKarlCurd') {
      usedReplies.add('eliasKarlCurd');
      return;
    }
    if (finishedAction === 'finishEliasBloodsuckingLeech') {
      usedReplies.add('eliasBloodsuckingLeech');
      onAction?.('eliasBloodsuckingLeech', target);
      return;
    }
    if (finishedAction === 'finishBaronKarlCurd') {
      usedReplies.add('baronKarlCurd');
      return;
    }
    if (finishedAction === 'finishBaronCowEncounter') {
      completedBaronCowEncounters++;
      return;
    }
    if (finishedAction === 'finishBaronCowFine') {
      if (completedBaronCowEncounters !== 5) return;
      completedBaronCowEncounters++;
      onAction?.('baronCowFine', target);
      return;
    }
    if (finishedAction === 'reportBaronFollowing') {
      reportedBaronFollowing = true;
      return;
    }
    if (finishedAction === 'chargeProfessorFee') {
      if (usedReplies.has(finishedAction)) return;
      usedReplies.add(finishedAction);
    }
    if (finishedAction === 'finishPoliticalConversion' || finishedAction === 'baronReviewIntro'
        || finishedAction.startsWith('baronSurveillance')) {
      usedReplies.add(finishedAction);
      return;
    }
    if (['finishBaronPenalty', 'finishBaronReward', 'finishBaronRewardWithGuard'].includes(finishedAction)) {
      usedReplies.add('baronKarmaEncounter');
    }
    if (finishedAction === 'beginWaiterTipBan') {
      open({...elias, waiterTipBan: true});
      return;
    }
    if (finishedAction === 'finishWaiterTipBan') {
      waiterOpening.finishTipBan();
      return;
    }
    if (finishedAction === 'skimFalseSpill') skimSpillFollowupPending = true;
    if (finishedAction === 'hearLifeguardBeauties') {
      heardLifeguardBeauties = true;
      return;
    }
    if (finishedAction === 'rewardMissingDresses') heardLifeguardBunnies = true;
    if (['alienateLin', 'linCruelRejection', 'linAlienatingSlap'].includes(finishedAction)) {
      waiterOpening.endRelationship('alienated');
    }
    if (finishedAction === 'finishLinConfrontation') waiterOpening.finishExecutiveConfrontation();
    if (finishedAction === 'linDepart' || finishedAction === 'linDepartWithRegret') waiterOpening.endRelationship('departed');
    onAction?.(finishedAction, target);
  }

  function close(runAction = true) {
    clearTimeout(autoClose);
    panel.classList.remove('executive-fade');
    disguise = null;
    panel.hidden = true;
    portraitRevision++;
    map.hidden = info.hidden = controls.hidden = false;
    interact.focus({preventScroll: true});
    const finishedAction = action ?? (activeTarget?.postEscort ? 'secureGuests' : null);
    const finishedTarget = activeTarget;
    activeTarget = null;
    musicState = null;
    onMusicState?.(null);
    action = null;
    if (runAction && finishedAction) finishAction(finishedAction, finishedTarget);
  }

  function requestClose() {
    if (activeTarget?.id === bartender.id && !activeTarget.boughtDrink && !action) {
      activeTarget.bartenderExitPending = true;
      show(bartenderConversation.exit, bartender.id, 'thinking');
    } else close();
  }

  function selectPipLine(node, character, withoutMilk) {
    const silent = {...node, text: '', speaker: node.direction ? 'Narrator' : undefined};
    const next = node.replies?.length === 1 && node.replies[0].label === 'Continue'
      ? node.replies[0] : null;
    if (next && !node.direction && !node.action && !node.enterAction) {
      const destination = typeof next.next === 'function' ? next.next() : next.next;
      if (destination?.exitAction) {
        action = destination.exitAction;
        close();
      } else if (destination) show(destination, character, node.playerMood, withoutMilk, true);
      else close();
      return;
    }
    show(silent, character, node.playerMood, withoutMilk, true);
    if (activeTarget && !node.replies?.length && !node.direction
        && !node.advanceTo && !node.fadeTo && !node.autoCloseMs) close();
  }

  function unusualGuardReplies(menu, character, eliasMenu) {
    const more = next => [{label: 'Continue', next}];
    const pip = (label, mood, next) => ({label, playerMood: mood, next});
    const say = (text, mood, replies = more(menu)) => ({text, mood, replies});
    let topic;
    if (eliasMenu) topic = pip("There's something odd about the guards, but I can't quite put my finger on it.", 'thinking',
      say('Oh?', 'thinking', [pip("Perhaps it's the uniforms.", 'thinking',
        say('Da. Zat must be it, Master Pip.', 'current-smile', more(
          say('I must say, I find your company most refreshing.', 'self-assured-smirk')
        )))]));
    else if (menu.baronConversationMenu) topic = pip('Your guards seem a little unusual.', 'thinking',
      say('UNUSUAL?! IN WHAT WAY?!', 'flustered', [pip("I don't know. I can't quite work it out.", 'thinking',
        say('EXCELLENT, MY BOY! EXCELLENT!', 'laughing', [pip("What's excellent?", 'thinking',
          say('NOTHING! Carry on!', 'pleased'))]))]));
    else if (menu.rovingGuardMenu) topic = pip("Has anyone ever told you that there's something unusual about your appearance?", 'thinking',
      say('NEGATIVE, SIR!', 'formal', [pip('Must just be me, then.', 'happy', say('Affirmative, sir. Most reassuring, sir.', 'formal'))]));
    return topic ? [{...topic, once: 'unusualGuards:' + character, consumeOnSelect: true}] : [];
  }

  function show(node, character, playerMood, withoutMilk, pipSelected = false) {
    for (const key of node.learns ? [node.learns].flat() : []) knowledge[key] = true;
    if (node.learnsName) knowledge.staffNames.add(node.learnsName);
    if (node.musicCue !== undefined) musicCue = node.musicCue;
    const musicCharacter = node.character ?? ((node.speaker === 'Pip' || !node.text) ? musicState?.character ?? character : character);
    musicState = {character: musicCharacter, cue: musicCue, scripted: musicScripted || musicCharacter !== activeTarget?.id};
    onMusicState?.(musicState);
    if (node.speaker === 'Pip' && node.text) {
      const line = node;
      node = {text: '', mood: line.mood, playerMood: line.playerMood, mustContinue: true,
        replies: [{label: line.text, playerMood: line.playerMood, selectPipLine: line}]};
    }
    clearTimeout(autoClose);
    panel.classList.toggle('executive-fade', Boolean(node.fadeTo));
    if (node.disguise !== undefined) disguise = node.disguise;
    pipLipstick ||= Boolean(node.pipLipstick);
    action = node.action ?? null;
    if (node.vampireStage) vampireStage = Math.max(vampireStage, node.vampireStage);
    if (node.remembersPoolEntry) askedPoolEntry = true;
    if (node.admitsClothingTheft) admittedClothingTheft = true;
    if (node.revealsLifeguardCannotSwim) heardLifeguardCannotSwim = true;
    closeButton.hidden = Boolean((activeTarget.bartenderExitPending && node.replies?.length && !action)
      || node === lifeguardDialogue || node.mustContinue
      || ((activeTarget.welcome || activeTarget.danceFee || activeTarget.tax || activeTarget.pokieBan || activeTarget.baronKarma) && !action));
    slappedByBaron ||= node.enterAction === 'baronSlap';
    panel.classList.toggle('baron-slap', node.enterAction === 'baronSlap' || ['linSlap', 'linPrivateSlap', 'linAlienatingSlap', 'linBunniesSlap', 'brieCurdSlap'].includes(node.enterAction) || node.action === 'politicianHit' || node.enterAction === 'politicianHit');
    panel.classList.toggle('mystic-collapse', Boolean(node.pipCollapsed));
    panel.classList.toggle('lin-milk-throw', node.enterAction === 'linThrowMilk');
    panel.classList.toggle('guard-strike', node.enterAction === 'guardRifleStrike');
    closeButton.textContent = action === 'finishEliasWelcome' ? 'Begin'
      : action === 'startMilkBalloon' ? 'Play'
      : action === 'attendantMilkBalloon' ? 'Exit dialogue' : 'End conversation';
    closeButton.classList.toggle('conversation-exit', closeButton.textContent === 'End conversation');
    const pipIsSpeaking = node.speaker === 'Pip';
    line.textContent = node.text;
    line.hidden = !node.text && !node.direction;
    if (node.direction) {
      const direction = document.createElement('em');
      direction.textContent = '(' + node.direction + ') ';
      line.prepend(direction);
    }
    const reactions = pipReactions[node.mood] ?? ['attentive', 'thinking'];
    const preferred = node.playerMood ?? playerMood ?? reactions[0];
    const playerExpression = chooseExpression(preferred, node.exactPlayerPortrait ? [] : [...reactions, 'thinking', 'attentive'], pipHistory);
    const milkMoustache = Boolean(node.milkMoustache);
    const portraitKey = playerExpression + ':' + (disguise ?? '') + ':' + pipLipstick + (milkMoustache ? ':milk' : '');
    const alternate = artwork.select('pip', portraitKey, 2, pipSelected) === 1;
    if (playerPortrait.dataset.expression !== portraitKey || playerPortrait.dataset.alternate !== String(alternate)) {
      drawPipPortrait(playerArt, playerExpression, disguise, pipLipstick, milkMoustache, alternate);
      playerPortrait.dataset.alternate = String(alternate);
      playerPortrait.dataset.expression = portraitKey;
    }
    const currentSpeaker = node.character ?? character;
    const directionOnly = Boolean(node.direction && !node.text?.trim());
    const narration = directionOnly || node.speaker === 'Narrator';
    const fallbackName = currentSpeaker === milkMysticId ? 'Milk Mystic'
      : (!pipIsSpeaking && !narration && node.speaker) || (currentSpeaker === elias.id ? elias.title
        : currentSpeaker === bartender.id ? bartender.title
        : currentSpeaker === 'guard' ? 'Bull Guard'
        : currentSpeaker === pilloryAttendant.id ? pilloryAttendant.title : activeTarget.title);
    const npcName = knowledge.title(currentSpeaker, fallbackName);
    title.hidden = directionOnly;
    title.textContent = directionOnly ? '' : pipIsSpeaking ? 'Pip' : narration ? 'Narrator' : npcName;
    speaker.textContent = npcName;
    panel.dataset.speakingSide = pipIsSpeaking ? 'player' : narration ? 'narrator' : 'npc';
    setPortrait(npcPortrait, currentSpeaker, node, withoutMilk);
    const report = node === lifeguardDialogue && clothingReports[activeTarget.missingClothing];
    const options = character === lifeguard.id
      ? lifeguardReplies(node, {askedPoolEntry, askedClothesQuestion, admittedClothingTheft,
        stolenClothing: getStolenClothing?.(), usedReplies})
      : node.replies ?? [];
    const eliasMenu = node === eliasConversation || node === eliasFollowingConversation;
    const vampire = eliasMenu ? vampireFollowup(node, vampireStage) : null;
    const passThrough = eliasMenu && passThroughAvailableAtOpen && !elias.passThroughStarted ? [{
      label: 'Did I just... walk through you?', playerMood: 'thinking', next: () => {
        elias.passThroughStarted = true;
        return eliasPassThroughDialogue(mysticVisibility.hasMetMystic());
      }
    }] : [];
    const replies = eliasMenu ? [...passThrough, ...options, ...(vampire ? [vampire] : []), ...accountingReplies(tallies, node)]
      : report ? [report, ...options] : options;
    const seenCowGuard = hasSeenCowGuard?.();
    const reaction = hasLinLeft?.() && (node === departureMenu || node.linDepartureMenu)
      ? linDepartureReaction(activeTarget, node, knowledge.skimRecognised) : null;
    const visibility = node.mysticVisibilityMenu || node.linDepartureMenu
        || (node === departureMenu && ![pilloryAttendant.id, pilloryCommissioner.id, professor.id, 'lin-waitress'].includes(character))
      ? mysticVisibility.option(character, node, {
        linChats: waiterOpening.completedLinChats(), linRelationship: waiterOpening.relationship()
      }) : null;
    const interview = character === professor.id && node.mysticVisibilityMenu
      ? professorInterview.option({
        curdist: politicalDispositions.communist, seducedExecutive: hasSeducedExecutive?.(),
        seenDj: hasSeenDjDairy?.() || spokeToDjDairy, spokeToMilo: metMilo, knowledge
      }) : null;
    let brieTopic = null;
    if (node === brieMenu && !activeTarget.serviceDuty) {
      const state = {
        seduced: hasSeducedExecutive?.(), relationship: waiterOpening.relationship(), flirts: waiterOpening.completedLinChats()
      };
      brieTopic = politicalDispositions.communist ? brieCurdTopic(true, node, state)
        : brieBoyfriendTopic.option(false, returningToBrie, state);
      if (brieTopic && !politicalDispositions.communist) brieTopic = {...brieTopic, musicCue: 'flirt'};
    }
    const mysticSingle = character === milkMysticId && node.linDepartureMenu
      && !usedMysticSingle && finishedBrieBoyfriend && finishedGenevieveSingle
      && spokenToMysticStaff.size === 3 && waiterOpening.relationship() === 'normal'
      ? {label: mysticSingleQuestion, playerMood: 'thinking', next: () => {
        usedMysticSingle = true;
        return mysticSingleDialogue();
      }} : null;
    const extraReplies = [reaction, visibility, interview, brieTopic, mysticSingle,
      ...(seenCowGuard && characterAttributes.keenSenses === 'Low' ? unusualGuardReplies(node, character, eliasMenu) : [])].filter(Boolean);
    // Older menus use the standard farewell without explicit exit metadata.
    const isExit = reply => reply.conversationExit || reply.label === "I'll leave you to it."
      || reply.label === "I'll leave you to it, then.";
    const visibleReplies = [...replies, ...extraReplies].filter(reply => !usedReplies.has(reply.once)
      && (!reply.requiresDisposition || (!knowledge.amnesiac && politicalDispositions[reply.requiresDisposition]))
      && (!knowledge.amnesiac || reply.expressesDisposition !== 'communist')
      && (!reply.requiresTippedAnyone || hasTippedAnyone?.())
      && (!reply.requiresUsedReplies || reply.requiresUsedReplies.every(key => usedReplies.has(key)))
      && (!reply.requiresUnusedReplies || reply.requiresUnusedReplies.some(key => !usedReplies.has(key)))
      && (!cowGuardQuestions.has(reply.label) || (seenCowGuard && characterAttributes.keenSenses !== 'Low'))
      && (!reply.requiresKarmaChange || hasKarmaChanged?.())
      && (askedEliasAboutVampires || reply.label !== 'Do you have any garlic-flavoured milk?'));
    const availableReplies = visibleReplies.filter(reply => !isExit(reply));
    if (node.randomizeWelcomeChoices) {
      const communist = availableReplies.filter(reply => reply.requiresDisposition === 'communist' || reply.expressesDisposition === 'communist');
      const regular = availableReplies.filter(reply => !communist.includes(reply));
      for (let index = regular.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [regular[index], regular[other]] = [regular[other], regular[index]];
      }
      availableReplies.splice(0, availableReplies.length, ...regular, ...communist);
    }
    availableReplies.push(...visibleReplies.filter(isExit));
    preloadNext(node, character, withoutMilk, availableReplies);
    const choiceButtons = [];
    const advanceButtons = [];
    for (const reply of availableReplies) {
      const pipLine = reply.selectPipLine ?? (reply.next?.speaker === 'Pip' && reply.next.text
        && (reply.label === 'Continue' || reply.label.replace(/^\[Lie\] /, '') === reply.next.text)
        ? reply.next : null);
      const isContinue = reply.label === 'Continue' && !pipLine;
      const button = document.createElement('button');
      button.type = 'button';
      button.disabled = reply.canSelect ? !reply.canSelect() : false;
      button.textContent = isContinue ? 'Continue →' : pipLine && reply.label === 'Continue' ? pipLine.text : reply.label;
      if (isExit({...reply, label: button.textContent})) button.classList.add('conversation-exit');
      button.addEventListener('click', () => {
        if (reply.canSelect && !reply.canSelect()) return;
        if (reply.musicCue !== undefined) musicCue = reply.musicCue;
        if (cowGuardQuestions.has(reply.label)) {
          askedAboutCowGuards.add(activeTarget?.guard ?? (activeTarget?.practiceGuard ? activeTarget.x + ',' + activeTarget.y : character));
        }
        if (character === elias.id && reply.label === 'Are you a vampire?') {
          askedEliasAboutVampires = true;
        }
        if (reply.curdistChoice) professorInterview.score(reply.curdistChoice);
        if (reply.setsAmnesia) { knowledge.amnesiac = true; politicalDispositions.communist = false; }
        if (reply.expressesDisposition && !knowledge.amnesiac) politicalDispositions[reply.expressesDisposition] = true;
        if (reply.consumeOnSelect || reply.once === 'bartenderMoneyRequest') usedReplies.add(reply.once);
        if (reply.remembersClothesQuestion) askedClothesQuestion = true;
        const next = typeof reply.next === 'function' ? reply.next() : reply.next;
        const selectedLine = pipLine ?? (next?.speaker === 'Pip' && next.text
          && reply.label.replace(/^\[Lie\] /, '') === next.text ? next : null);
        if (selectedLine) {
          selectPipLine(selectedLine, character, withoutMilk);
        } else if (next?.exitAction) {
          action = next.exitAction;
          close();
        } else if (next?.action === 'stealPoolClothing') {
          activeTarget.selection = next.selection;
          action = next.action;
          close();
        } else if (next === null) close();
        else {
          if (node.action === 'chargeProfessorFee') {
            action = null;
            finishAction(node.action, activeTarget);
            if (!activeTarget) return; // The fee may end the game.
          }
          show(next, character, reply.playerMood, withoutMilk, !isContinue && !reply.conversationExit);
        }
      });
      (isContinue ? advanceButtons : choiceButtons).push(button);
    }
    replyList.replaceChildren(...choiceButtons);
    advance.replaceChildren(...advanceButtons);
    if (node.order) {
      activeTarget.order = node.order;
      activeTarget.boughtDrink = true;
      activeTarget.bartenderExitPending = false;
      closeButton.hidden = false;
    }
    const focusTarget = keyboardInput
      ? replyList.firstElementChild ?? advance.firstElementChild ?? (closeButton.hidden ? panel : closeButton)
      : panel;
    focusTarget.focus({preventScroll: true});
    if (node.enterAction) finishAction(node.enterAction, activeTarget);
    if (node.advanceTo) {
      if (node.mood === 'toward') {
        audio.playEffect(new URL('../assets/dialogue/security-camera-buzz.wav', import.meta.url));
      }
      autoClose = setTimeout(() => show(node.advanceTo, character, playerMood, withoutMilk), 900);
    } else if (node.fadeTo) {
      autoClose = setTimeout(() => show(node.fadeTo, character, playerMood, withoutMilk), 1200);
    } else if (node.autoCloseMs && activeTarget) autoClose = setTimeout(close, node.autoCloseMs);
  }

  closeButton.addEventListener('click', requestClose);
  document.addEventListener('keydown', event => {
    if (event.code === 'Escape' && !panel.hidden) {
      event.preventDefault();
      if (!closeButton.hidden) requestClose();
    }
  });

  function baronConversation() {
    if (isBaronDancing(baron)) {
      const opening = baronDanceDialogue(metDancingBaron,
        () => (baronStanding?.()?.coins ?? 0) >= DJ_ADMISSION_PRICE, hasDjAccess?.());
      metDancingBaron = true;
      return opening;
    }
    const {karma = 0, coins = 100} = baronStanding?.() ?? {};
    const greetings = baronGreetings(karma, coins);
    const replies = availableBaronReplies(baron);
    const cowGuardReply = baronCowGuardReply(completedBaronCowEncounters, hasSeenCowGuard?.());
    if (cowGuardReply) replies.splice(1, 0, cowGuardReply);
    const opening = greetings[greetingIndex++ % greetings.length];
    const menu = () => ({
      ...opening, baronConversationMenu: true,
      replies: [...replies, baronCurdReply(menu), ...additionalBaronReplies({
        used: usedReplies,
        standing: baronStanding,
        discoveries: baronDiscoveries?.() ?? {},
        discussedVampires: vampireStage > 0,
        askedEliasAboutVampires,
        spokeToMilo: knowledge.recognitionMask() ? knowledge.miloCampaign && knowledge.miloMistreatment : metMilo,
        spokeToDjDairy,
        seducedExecutive: hasSeducedExecutive?.(),
        returnToMenu: menu
      })]
    });
    if (!askedBaronForMoney) replies.push(baronMoneyReply({
      eloquence: characterAttributes.eloquence,
      communist: politicalDispositions.communist,
      onSelect: () => { askedBaronForMoney = true; }
    }));
    return menu();
  }

  function reportingReplies(target) {
    const [cow, decline, report] = guardReplies;
    const status = canReportMilo?.() ?? {};
    const reports = [...availableReports(baron.completedRugTrips, status.seen, status.unavailable, reportedBaronFollowing)];
    if (canReportPool?.()) reports.push(...poolReports.filter(report =>
      (report !== unattendedClothes || canReportPoolClothes?.() !== false)
      && (report !== lifeguardQualificationReport || heardLifeguardCannotSwim)));
    if (canReportPillory?.(target.guard)) reports.push({
      label: 'Someone has the Stickman Rights Commissioner in a pillory!',
      playerMood: 'alarmed',
      next: {text: 'What?! Unacceptable. Show me where this is!', mood: 'speaking', action: 'reportPillory'}
    });
    const replies = [cow];
    if (reports.length) replies.push({...report, next: {...report.next, replies: [...reports, ...report.next.replies]}});
    replies.push(decline);
    return replies;
  }

  function open(target) {
    spokeToCreamery ||= target.id === bartender.id || Boolean(target.guard?.creamery);
    if (target.id === milkMysticId) mysticVisibility.meetMystic();
    spokeToDjDairy ||= target.id === djTarget.id;
    pipHistory.mood = null;
    activeTarget = target;
    musicCue = null;
    passThroughAvailableAtOpen = target.id === elias.id && eliasPassThroughAvailable(elias);
    spokeToProfessor ||= target.id === professor.id;
    pokieCounter.hidden = target.id !== pokieId;
    disguise = target.executiveFraud ? 'woman' : null;
    const firstGuestGreeting = !guestGreetingSeen.has(target.id);
    if (partyGuests.some(guest => guest.id === target.id)) guestGreetingSeen.add(target.id);
    if (['lin-waitress', 'blonde-waitress', 'female-waiter'].includes(target.id)
        && !target.slotReaction && !target.brieMysticIntervention) spokenToMysticStaff.add(target.id);
    panel.classList.toggle('diving-board-conversation', target.id === 'diving-board');
    const opening = target.id === mainEntrance.id ? entranceOpening(target) : hallArtworkById.has(target.id) ? artworkOpening(target) : target.id === 'pot-plant' ? plantOpening(target) : target.id === 'diving-board' ? divingBoardDialogue : target.brieMysticIntervention ? brieMysticIntervention() : target.waiterTipBan ? waiterTippingIntervention() : target.linDepartureRegret ? {
      text: 'Oh, milkin hell.', speaker: 'Pip', mood: 'hurt', playerMood: 'exasperated'
    } : target.linKindness ? linKindnessDialogue() : target.linAftermath ? {
      text: "Oh, I've really messed this up.", speaker: 'Pip', mood: 'attentive', playerMood: 'sad', mustContinue: true,
      replies: [{label: 'Continue', next: {
        text: 'Nice!', speaker: 'Male Patron', character: 'male-waiter', mood: 'pleased', mustContinue: true,
        replies: [{label: 'SHUT UP!', next: {exitAction: 'finishLinConfrontation'}, playerMood: 'exasperated'}]
      }}]
    } : target.slotReaction ? {
      text: target.slotReaction.text, mood: staffIds.includes(target.id) ? 'pleased' : 'speaking', mustContinue: true,
      playerMood: target.slotReaction.playerMood,
      replies: [{label: target.slotReaction.response, next: target.slotReaction.final ? {exitAction: 'finishSlotReactions'} : null}]
    } : partyGuests.some(guest => guest.id === target.id) ? partyGuestOpening(target.id, !firstGuestGreeting)
      : target.id === pilloryCommissioner.id ? commissionerOpening(hasPlayedMilkBalloon?.(), isCommissionerSplattered?.(), baronDiscoveries?.()?.pool)
      : target.id === pilloryAttendant.id ? attendantOpening(hasPlayedMilkBalloon?.())
      : target.id === elias.id && target.pokieBan ? eliasPokieBan
      : target.id === elias.id && target.pokieRefusal ? eliasPokieRefusal
      : target.id === elias.id && target.tax ? eliasTaxConversation(target.tax)
      : target.id === elias.id && target.danceFee ? eliasPostDanceConversation(target.dancedWithGirls)
      : target.id === elias.id ? (target.welcome ? eliasWelcome : elias.hasFollowedPip ? eliasFollowingConversation : eliasConversation)
      : target.id === 'baron' && target.baronKarma ? (target.baronKarma === 'reward' ? baronKarmaDialogue.reward(knowledge.recognitionMask() ? knowledge.miloCampaign : metMilo, completedBaronCowEncounters > 0) : baronKarmaDialogue.fine(spokeToProfessor))
      : target.id === 'pipe' ? pipeOpening()
      : target.id === bartender.id ? bartenderConversation.opening(bartenderGreetingIndex++, politicalDispositions.communist)
      : target.id === professor.id ? professorOpening()
      : target.id === sleepingGamblerId ? sleepingGamblerDialogue(sleepingGambler)
      : target.id === pokieId ? pokieOpening()
      : target.id === politicianId ? politicianOpening()
      : target.id === executiveId ? executiveOpening()
      : target.executiveFraud ? executiveFraudWarning
      : target.practiceGuard ? practiceGuardOpening()
      : target.id === poolClothing.id ? poolClothingInteraction()
      : target.id === lifeguard.id ? lifeguardDialogue
      : target.poolClothesThanks ? {
          text: "Thanks for the tip about the women skimmy-dipping in the milk pool. Best bloody shift I've had in months. Here, take a few coins for your troubles.",
          mood: 'speaking', action: 'awardPoolClothesTip'
        }
      : target.pilloryThanks ? {text: 'Thanks, I needed a laugh today. Have ₥5 as a tip.', mood: 'deadpan', action: 'awardPilloryTip'}
      : target.postEscort ? postEscortWarning
      : target.guestGate ? guestGateWarning
      : target.summoned ? {
          text: target.repeat ? 'Sir, please stop bothering the ladies.' : 'Sir I have to ask you to leave.',
          mood: target.repeat ? 'formal' : 'speaking', action: 'escortGuest'
        }
      : target.id === skimId ? skimOpening(skimSpillFollowupPending)
      : target.id === milkMysticId ? (mysticEliasFollowup.open() ?? mysticOpening())
      : target.id === djTarget.id ? djOpening()
      : target.id.startsWith('dancer-') ? dancerOpening(target.id)
      : staffIds.includes(target.id) ? waiterOpening(target.withoutMilk, target.id, target.linConfrontation)
      : !portraits[target.id] ? {text: target.message, mood: 'attentive'}
      : target.id === 'guard' && target.guard?.creamery ? creameryGuardDialogue(target.guard)
      : target.id === 'guard' ? {
          text: target.posted ? postedGuardOpening : guardOpening,
          rovingGuardMenu: !target.posted,
          replies: target.posted ? postedGuardReplies : reportingReplies(target),
          mood: 'deadpan'
        }
      : target.id === 'milo' ? openMilo()
        : baronConversation();
    const scripted = target.brieMysticIntervention || target.waiterTipBan || target.slotReaction || target.linDepartureRegret || target.linKindness || target.linAftermath || target.linConfrontation
      || target.welcome || target.pokieBan || target.pokieRefusal || target.tax || target.danceFee
      || target.baronKarma || target.executiveFraud || target.poolClothesThanks || target.pilloryThanks
      || target.postEscort || target.guestGate || target.summoned || target.withoutMilk;
    musicScripted = Boolean(scripted && !target.withoutMilk);
    brieMenu = target.id === 'blonde-waitress' && !target.withoutMilk && !target.slotReaction && !target.brieMysticIntervention ? opening : null;
    returningToBrie = Boolean(brieMenu) && brieBoyfriendTopic.meet();
    departureMenu = !scripted && !opening.linBrieReferral && target.id !== skimId && target.id !== milkMysticId && target.id !== 'pipe' && target.id !== 'pot-plant' && target.id !== mainEntrance.id && !hallArtworkById.has(target.id)
      && !(target.id === 'baron' && isBaronDancing(baron)) ? opening : null;
    if (target.id === skimId) skimSpillFollowupPending = false;
    map.hidden = info.hidden = controls.hidden = true;
    panel.hidden = false;
    show(opening, target.id, (target.id === 'milo' && miloWasInjured) || target.summoned || target.guestGate || target.postEscort ? 'worried' : 'attentive', target.withoutMilk);
  }

  return {open, preloadNearby, knowledge, titleFor: target => knowledge.title(target.id,target.title), populism: () => populism, musicState: () => musicState, hasAskedPoolEntry: () => askedPoolEntry, linWillConfront: waiterOpening.willConfront, linRelationship: waiterOpening.relationship, linCanOfferKindness: waiterOpening.canOfferKindness, dismiss: () => close(false), isOpen: () => !panel.hidden};
}

// Read-only inventory for the asset checks and creative tools.
export function dialoguePortraitInventory() {
  const catalogue = [];
  const add = (character, mood, url, variant = '', cell = null) => {
    catalogue.push({character, mood, asset: url.href, variant, cell,
      default: npcExpressions.get(character)?.[0] === mood && !variant});
  };
  const atlas = new URL('../assets/dialogue/portraits.webp', import.meta.url);
  for (const [id, {row, expressions}] of Object.entries(portraits)) {
    expressions.forEach((mood, column) => add(id, mood, atlas, '', {row, column}));
  }
  for (const [id, moods] of extraPortraitMoods) {
    for (const mood of moods) add(id, mood, extraPortraitUrl(id, mood));
  }
  for (const [id, moods] of alternateNpcPortraits) {
    for (const [mood, variants] of moods) {
      variants.forEach((asset, index) => add(id, mood, asset, index ? 'alternate artwork ' + (index + 1) : 'alternate artwork'));
    }
  }
  for (const [mood, asset] of injuredMiloPortraits) add('milo', mood, asset, 'injured');
  for (const [id, asset] of reportPortraits.entries()) {
    const separator = id.indexOf('-');
    add(id.slice(0, separator), id.slice(separator + 1), asset);
  }
  for (const [id, moods] of npcExpressions.entries()) {
    if (portraits[id]) continue;
    for (const mood of moods) {
      add(id, mood, standalonePortraitUrl(id, false, mood));
      if (id === pilloryCommissioner.id) add(id, mood, standalonePortraitUrl(id, false, mood, true), 'milk splattered');
      if (id === executiveId) add(id, mood, standalonePortraitUrl(id, false, mood, false, true), 'tousled');
    }
  }
  for (const id of staffIds.filter(id => id !== skimId)) add(id, 'attentive', standalonePortraitUrl(id, true), 'empty tray');
  for (const [id, moods] of [[djTarget.id, ['microphone']], [pokieId, pokiePortraits], [executiveId, ['tousled']]]) {
    for (const mood of moods) add(id, mood, standalonePortraitUrl(id, false, mood));
  }
  add('security-camera', null, cameraPortrait);
  add(poolClothing.id, null, standalonePortraitUrl(poolClothing.id));
  for (const {character, mood, asset, variant, cell} of [...catalogue]) {
    if (variant.startsWith('alternate artwork')) continue;
    const alternate = facialPortraitAlternates.get(portraitArtworkKey(cell ? null : new URL(asset), character, mood));
    if (alternate) {
      add(character, mood, new URL('../' + alternate, import.meta.url),
        variant ? variant + ' / alternate facial artwork' : 'alternate facial artwork', cell);
    }
  }
  return {catalogue, expressionFamilies, pipReactions};
}
