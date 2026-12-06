import {runGameAudioChecks} from './game-audio-browser-checks.mjs';
import {installPipDialogueCheck} from './pip-dialogue-check.mjs';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {connectChrome} from '../scripts/chrome-session.mjs';

const browser = await connectChrome(process.env.CHROME_DEBUG_URL);
const {send, evaluate, events} = browser;
const entry = new URL(process.env.GAME_URL);
async function waitFor(expression, message) {
  for (let attempt = 0; attempt < 150; attempt++) {
    if (await evaluate(expression)) return;
    await delay(50);
  }
  assert.fail(message);
}
try {
  await send('Page.enable');
  await send('Runtime.enable');
  await installPipDialogueCheck(send);
  await send('Network.enable');
  // Render the real encounter nodes through the same dialogue controller as gameplay.
  await send('Page.navigate', {url: entry.href});
  await waitFor("document.readyState === 'complete' && document.getElementById('new-game')", 'Title menu did not load');
  assert.equal(await evaluate("document.querySelector('main.shell').hidden && !document.getElementById('title-menu').hidden && !document.getElementById('music-settings').disabled && document.getElementById('audio-settings') instanceof HTMLDialogElement"), true);
  const titleShot = await send('Page.captureScreenshot', {format: 'png'});
  (await import('node:fs')).writeFileSync('/tmp/milk-title-preview.png', Buffer.from(titleShot.data, 'base64'));
  await evaluate("document.getElementById('new-game').click(); document.getElementById('confirm-attributes').click()");
  await waitFor("document.readyState === 'complete' && document.getElementById('conversation')", 'Game did not load');
  assert.equal(await evaluate(`(async () => {
    const {createDialogue} = await import('./src/dialogue.mjs');
    const dialogue = createDialogue();
    for (const guard of [{creamery: true, drunk: true}, {creamery: true}]) {
      dialogue.open({id: 'guard', title: 'Bull Guard', guard});
      const farewell = [...document.querySelectorAll('#conversation-replies button')]
        .find(button => button.textContent === "I'll leave you to it.");
      if (farewell && !farewell.classList.contains('conversation-exit')) return false;
      if (guard.drunk && !farewell) return false;
      dialogue.dismiss();
    }
    return true;
  })()`), true);
  assert.equal(await evaluate(`(async () => {
    const {createDialogue} = await import('./src/dialogue.mjs');
    const dialogue = createDialogue();
    for (const id of ['mascot', 'guard', 'coral', 'jade']) {
      dialogue.open({id: 'dancer-' + id, title: id});
      if (!document.getElementById('conversation-close').hidden) return false;
      const farewell = [...document.querySelectorAll('#conversation-replies button')]
        .find(button => button.textContent === "I'll leave you to it.");
      if (!farewell?.classList.contains('conversation-exit')) return false;
      farewell.click();
      if (dialogue.isOpen()) return false;
    }
    return true;
  })()`), true);
  assert.equal(await evaluate(`(async () => {
    const {createDialogue} = await import('./src/dialogue.mjs');
    let charges = 0;
    const dialogue = createDialogue(undefined, {onAction: action => {
      if (action === 'chargeDanceFee') charges++;
    }});
    const click = text => [...document.querySelectorAll('#conversation-replies button, #conversation-advance button')]
      .find(button => button.textContent === text)?.click();
    for (const answer of ['Yes.', 'No.', 'Yes! Did you see me dance with those girls?!']) {
      dialogue.open({id: 'elias', title: 'Elias', danceFee: true, dancedWithGirls: true});
      click(answer);
      if (answer.startsWith('Yes!')) click('Continue →');
      click('Dancing fee?! What dancing fee?');
      if (charges !== 1) return false;
      click('Do you charge the other dancers?');
      click('The Milk Bottle Boy?'); click('Continue →'); click('Continue →');
      click('Never mind.');
      document.getElementById('conversation-close').click();
      if (dialogue.isOpen() || charges !== 1) return false;
    }
    return true;
  })()`), true);
  const plantsCheck = await evaluate(`(async () => {
    const {createDialogue} = await import('./src/dialogue.mjs');
    const {plantOutcomes} = await import('./src/pot-plant-dialogue.mjs');
    const originalRandom = Math.random;
    const choices = () => [...document.querySelectorAll('#conversation-replies button')];
    const click = label => choices().find(b => b.textContent === label)?.click();
    let actions = 0, roll = 0;
    Math.random = () => roll;
    const dialogue = createDialogue(undefined, {baronStanding: () => ({coins: 100}), onAction: (action, target) => {
      if (action === 'searchPotPlant') {actions++; delete target.plantResult;}
    }});
    try {
      let threshold = 0;
      for (const [index, row] of plantOutcomes.entries()) {
        roll = 0;
        const target = {id: 'pot-plant', plantId: String(index), title: 'Pot Plant'};
        dialogue.open(target);
        if (choices().length !== 2 || !choices()[1].classList.contains('conversation-exit')) return false;
        click('Leave it alone.');
        if (dialogue.isOpen() || actions !== index) return false;
        dialogue.open(target);
        roll = (threshold + row[0] / 2) / 100;
        threshold += row[0];
        click('Try to pull it out.');
        if (actions !== index + 1 || choices().length !== 1
          || !document.getElementById('conversation-line').textContent.startsWith(row[1])
          || !document.getElementById('conversation-close').hidden
          || document.getElementById('conversation-title').textContent !== 'Pot Plant'
          || document.getElementById('conversation-npc').dataset.portrait !== 'pot-plant'
          || getComputedStyle(document.querySelector('.conversation-portraits figure')).display === 'none') return {stage: 'result', index, actions, choices: choices().map(b => b.textContent), text: document.getElementById('conversation-line').textContent};
        const expectedMood = index === 15 ? 'thinking' : row[3];
        if (!document.getElementById('conversation-player').dataset.expression.startsWith(expectedMood + ':')) return {stage: 'mood', index, expectedMood, actual: document.getElementById('conversation-player').dataset.expression};
        choices()[0].click();
        if (dialogue.isOpen() || actions !== index + 1) return false;
        dialogue.open({...target});
        if (choices().length !== 1 || choices()[0].textContent !== 'Moving on.'
          || document.getElementById('conversation-line').textContent !== "You've already searched this pot plant.") return false;
        click('Moving on.');
      }
      dialogue.open({id: 'pot-plant', plantId: 'portrait-check', title: 'Pot Plant'});
      return true;
    } finally {Math.random = originalRandom;}
  })()`);
  assert.equal(plantsCheck, true, 'plant outcomes, actions, exit buttons and Pip portraits');
  await waitFor("document.getElementById('conversation-npc').dataset.paintedPortrait?.includes('/assets/hall/potted-plant.webp')", 'Shared plant portrait did not load');
  await send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: true});
  assert.equal(await evaluate(`(() => {
    const figures = [...document.querySelectorAll('.conversation-portraits figure')];
    return figures.length === 2 && figures.every(f => getComputedStyle(f).display !== 'none')
      && figures[0].getBoundingClientRect().right <= figures[1].getBoundingClientRect().left + 1
      && document.documentElement.scrollWidth <= 390;
  })()`), true, 'plant keeps Pip and the plant side by side on mobile without horizontal overflow');
  const plantShot = await send('Page.captureScreenshot', {format: 'png'});
  (await import('node:fs')).writeFileSync('/tmp/milk-plant-mobile.png', Buffer.from(plantShot.data, 'base64'));
  await send('Emulation.clearDeviceMetricsOverride');
  const artworks = await evaluate("(async()=>{const {HALL_ARTWORKS}=await import('./src/hall-artwork.mjs');return HALL_ARTWORKS.map(({id,title,kind})=>({id,title,kind}));})()");
  for (const mobile of [false, true]) {
    await send('Emulation.setDeviceMetricsOverride', {width: mobile ? 390 : 1100, height: mobile ? 844 : 950, deviceScaleFactor: 1, mobile});
    await evaluate(`(async()=>{
      const {createDialogue}=await import('./src/dialogue.mjs');
      window.artworkActions=0;
      window.artworkInspection=createDialogue(undefined,{onAction:action=>{if(action==='searchArtwork')artworkActions++;}});
    })()`);
    for (const [index,artwork] of artworks.entries()) {
      assert.equal(await evaluate(`(()=>{
        artworkInspection.open(${JSON.stringify(artwork)});
        const replies=[...document.querySelectorAll('#conversation-replies button')];
        return document.getElementById('conversation-title').textContent===${JSON.stringify(artwork.title)}
          && replies.length===2 && replies[0].textContent===${JSON.stringify(artwork.kind==='banner'?'Have a look behind it.':'Examine it more closely.')}
          && replies[1].textContent==='Leave it alone.' && replies[1].classList.contains('conversation-exit')
          && document.getElementById('conversation-close').hidden
          && getComputedStyle(document.querySelector('.conversation-portraits figure')).display!=='none';
      })()`),true,'Artwork opening: '+artwork.id);
      await waitFor(`document.getElementById('conversation-npc').dataset.paintedPortrait?.includes('/assets/dialogue/artwork/${artwork.kind}.webp')`,'Shared artwork portrait did not load: '+artwork.id);
      assert.equal(await evaluate("document.documentElement.scrollWidth<=innerWidth"),true,'Artwork mobile overflow');
      await evaluate("document.querySelectorAll('#conversation-replies button')[1].click()");
      assert.equal(await evaluate(`(()=>{
        artworkInspection.open(${JSON.stringify(artwork)});
        document.querySelector('#conversation-replies button').click();
        return artworkActions===${index+1} && document.querySelectorAll('#conversation-replies button').length===1
          && document.getElementById('conversation-close').hidden && document.querySelectorAll('#conversation-advance button').length===0;
      })()`),true,'Artwork search applies once and shows a single Pip response');
      if(mobile){
        const shot=await send('Page.captureScreenshot',{format:'png'});
        (await import('node:fs')).writeFileSync('/tmp/milk-'+artwork.id+'-mobile.png',Buffer.from(shot.data,'base64'));
      }
      assert.equal(await evaluate(`(()=>{
        document.querySelector('#conversation-replies button').click();
        if(artworkInspection.isOpen())return false;
        artworkInspection.open(${JSON.stringify(artwork)});
        const response=document.querySelector('#conversation-replies button');
        if(document.getElementById('conversation-line').textContent!==${JSON.stringify(artwork.kind==='banner'?"You've already looked behind this banner.":"You've already examined this tapestry.")}
          ||response.textContent!=='Moving on.'||artworkActions!==${index+1})return false;
        response.click();return !artworkInspection.isOpen();
      })()`),true,'Searched artwork stays consumed');
    }
  }
  await send('Emulation.clearDeviceMetricsOverride');
  const entranceRows=await evaluate("(async()=>{const {entranceOutcomes}=await import('./src/main-entrance.mjs');return entranceOutcomes;})()");
  for(const mobile of [false,true]){
    await send('Emulation.setDeviceMetricsOverride',{width:mobile?390:1100,height:mobile?844:950,deviceScaleFactor:1,mobile});
    let threshold=0;
    for(const [index,row] of entranceRows.entries()){
      const roll=(threshold+row[0]/2)/100;threshold+=row[0];
      assert.equal(await evaluate(`(async()=>{
        const {createDialogue}=await import('./src/dialogue.mjs'),{mainEntrance}=await import('./src/main-entrance.mjs');
        const original=Math.random;let roll=0;Math.random=()=>roll;
        try{
          window.entranceActions=0;window.entranceTarget={...mainEntrance};
          window.entranceInspection=createDialogue(undefined,{baronStanding:()=>({coins:100}),onAction:(action,target)=>{
            if(action==='searchEntrance'){entranceActions++;window.entranceEffect={...target.entranceResult};delete target.entranceResult;}
          }});
          entranceInspection.open(entranceTarget);
          const before=[...document.querySelectorAll('#conversation-replies button')];
          if(before.length!==2||before[0].textContent!=='Try the door.'||before[1].textContent!=='Keep gambling.'||!before[1].classList.contains('conversation-exit'))return false;
          before[1].click();if(entranceInspection.isOpen()||entranceActions!==0)return false;
          entranceInspection.open(entranceTarget);roll=${roll};
          document.querySelector('#conversation-replies button').click();
          const replies=[...document.querySelectorAll('#conversation-replies button')];
          return entranceActions===1 && document.getElementById('conversation-title').textContent==='Main Entrance'
            && document.getElementById('conversation-line').textContent.startsWith(${JSON.stringify(row[1])})
            && replies.length===1 && replies[0].textContent===${JSON.stringify(row[2])}
            && document.getElementById('conversation-player').dataset.expression.startsWith(${JSON.stringify(row[3]+':')})
            && document.getElementById('conversation-close').hidden && !document.querySelector('#conversation-advance button')
            && getComputedStyle(document.querySelector('.conversation-portraits figure')).display!=='none'
            && entranceEffect.coins===${row[4]??0} && entranceEffect.hearts===${row[5]??0};
        }finally{Math.random=original;}
      })()`),true,'Entrance outcome '+index);
      await waitFor("document.getElementById('conversation-npc').dataset.paintedPortrait?.includes('/assets/dialogue/main-entrance.webp')",'Entrance portrait did not load');
      assert.equal(await evaluate("document.documentElement.scrollWidth<=innerWidth"),true,'Entrance horizontal overflow');
      if(mobile&&index===6){
        const shot=await send('Page.captureScreenshot',{format:'png'});
        (await import('node:fs')).writeFileSync('/tmp/milk-main-entrance-mobile.png',Buffer.from(shot.data,'base64'));
      }
      assert.equal(await evaluate(`(()=>{
        document.querySelector('#conversation-replies button').click();if(entranceInspection.isOpen()||entranceActions!==1)return false;
        entranceInspection.open({...entranceTarget});
        const replies=[...document.querySelectorAll('#conversation-replies button')];
        if(document.getElementById('conversation-line').textContent!=='The door remains locked.'||replies.length!==1
          ||replies[0].textContent!=='Back to gambling, then.'||!replies[0].classList.contains('conversation-exit')||entranceActions!==1)return false;
        replies[0].click();return !entranceInspection.isOpen();
      })()`),true,'Entrance remains consumed after outcome '+index);
    }
  }
  await send('Emulation.clearDeviceMetricsOverride');
  const boardCheck = await evaluate(`(async () => {
    const {createDialogue} = await import('./src/dialogue.mjs');
    const dialogue = createDialogue();
    const click = text => [...document.querySelectorAll('#conversation-replies button, #conversation-advance button')]
      .find(button => button.textContent === text)?.click();
    dialogue.open({id: 'lifeguard', title: 'Bull Lifeguard'});
    const before = dialogue.hasAskedPoolEntry();
    click('Can I go in?');
    const after = dialogue.hasAskedPoolEntry();
    dialogue.dismiss();
    dialogue.open({id: 'diving-board', title: 'Diving Board'});
    const result = {before, after,
      text: document.getElementById('conversation-line').textContent,
      single: getComputedStyle(document.querySelector('.conversation-portraits figure')).display === 'none',
      choices: [...document.querySelectorAll('#conversation-replies button')].map(button => button.textContent)};
    click('No, the lifeguard told me not to.');
    result.closed = !dialogue.isOpen();
    return result;
  })()`);
  assert.equal(boardCheck.before, false);
  assert.equal(boardCheck.after, true);
  assert.equal(boardCheck.text, 'Would you like to go in?');
  assert.equal(boardCheck.single, false);
  assert.equal(boardCheck.closed, true);
  assert.deepEqual(new Set(boardCheck.choices), new Set([
    'No, the lifeguard told me not to.', "You only live once, let's go!"
  ]));
  const playerLines = await evaluate(`(async () => {
    const {createDialogue} = await import('./src/dialogue.mjs');
    const {createBaron} = await import('./src/baron.mjs');
    const {elias} = await import('./src/elias.mjs');
    const {milkMysticId} = await import('./src/milk-mystic.mjs');
    const dialogue = createDialogue(createBaron());
    const snapshot = () => [
      document.getElementById('conversation-title').textContent,
      document.getElementById('conversation-line').textContent,
      document.getElementById('conversation-player').dataset.expression.split(':')[0]
    ];
    const click = label => [...document.querySelectorAll('#conversation-replies button, #conversation-advance button')]
      .find(button => button.textContent === label).click();
    dialogue.open({id: milkMysticId, title: 'Milk Mystic'});
    elias.passThroughAt = performance.now();
    dialogue.open(elias);
    click('Did I just... walk through you?');
    const eliasResponse = snapshot();
    click("I'm going to ask the Milk Mystic about this!");
    click('She might know what you are!');
    click('Continue →');
    dialogue.open({id: milkMysticId, title: 'Milk Mystic'});
    click('The Great Cow, maybe she can read the future.');
    click('Oh. Sorry.');
    click('Can you explain to me what happened?');
    const mysticResponse = snapshot();
    dialogue.dismiss();
    return {eliasResponse, mysticResponse};
  })()`);
  assert.equal(playerLines.eliasResponse[0], 'Elias');
  assert.equal(playerLines.eliasResponse[1], 'Vhat are you talking about, Master Pip? Zat is physically impossible.');
  assert.equal(playerLines.mysticResponse[0], 'Milk Mystic');

  const brieLines = await evaluate(`(async () => {
    const {createDialogue} = await import('./src/dialogue.mjs');
    const {createBaron} = await import('./src/baron.mjs');
    const {elias} = await import('./src/elias.mjs');
    const dialogue = createDialogue(createBaron());
    const brie = {id: 'blonde-waitress', title: 'Waitress Brie'};
    const topic = 'What do you think of Karl Curd?';
    const find = label => [...document.querySelectorAll('#conversation-replies button, #conversation-advance button')]
      .find(button => button.textContent === label);
    const snapshot = () => [
      document.getElementById('conversation-title').textContent,
      document.getElementById('conversation-line').textContent
    ];
    dialogue.open(brie);
    const boyfriendTopic = 'So, do you have a boyfriend?';
    const locked = !find(topic) && !find(boyfriendTopic);
    dialogue.open(brie);
    const unlocked = Boolean(find(boyfriendTopic)) && !find(topic);
    dialogue.open({...elias, welcome: true});
    find('I refuse to recognise the legitimacy of this bourgeois establishment!').click();
    dialogue.open(brie);
    const exclusive = !find(boyfriendTopic);
    const exitLast = document.querySelector('#conversation-replies').lastElementChild
      ?.textContent === "I'll leave you to it.";
    find(topic).click();
    const portrait = document.getElementById('conversation-npc');
    const brieReply = [...snapshot(), portrait.dataset.portrait, portrait.dataset.expression];
    find('I love him too!').click();
    find('Continue →').click();
    find("No! I don't love him romantically. I just admire him.").click();
    find('Continue →').click();
    find('Continue →').click();
    find("He's my hero!").click();
    find('No, not really.').click();
    const referralLine = snapshot();
    dialogue.open({id: 'lin-waitress', title: 'Waitress Lin'});
    find('Excuse me, are you Lin?').click();
    const linReply = snapshot();
    dialogue.open(brie);
    const consumed = !find(topic);
    dialogue.dismiss();
    return {locked, unlocked, exclusive, exitLast, brieReply, consumed, referralLine, linReply};
  })()`);
  assert.deepEqual(brieLines, {
    locked: true, unlocked: true, exclusive: true, exitLast: true,
    brieReply: ['Waitress Brie', 'Oh, I love him!', 'blonde-waitress', 'lovestruck'], consumed: true,
    referralLine: ['Waitress Brie', "Have you spoken to Lin? She's single, you know!"],
    linReply: ['Waitress Lin', 'Yes, sir. Can I help you?']
  });

  const waitForPortrait = `async element => {
    for (let attempt = 0; attempt < 150; attempt++) {
      if (element.dataset.paintedPortrait && element.dataset.paintedPortrait === element.dataset.requestedPortrait) return;
      await new Promise(resolve => setTimeout(resolve, 30));
    }
    throw new Error('Portrait did not paint: ' + element.dataset.requestedPortrait);
  }`;

  const attribution = await evaluate(`(async () => {
    const {createDialogue} = await import('./src/dialogue.mjs');
    const {createBaron} = await import('./src/baron.mjs');
    const {elias} = await import('./src/elias.mjs');
    const {bartender} = await import('./src/creamery.mjs');
    const dialogue = createDialogue(createBaron());
    const snapshot = () => [
      document.getElementById('conversation-title').textContent,
      document.getElementById('conversation-line').textContent,
      document.getElementById('conversation').dataset.speakingSide,
      document.getElementById('conversation-player').nextElementSibling.textContent,
      document.getElementById('conversation-speaker').textContent,
      document.getElementById('conversation-npc').dataset.portrait
    ];
    const click = label => [...document.querySelectorAll('#conversation-replies button, #conversation-advance button')]
      .find(button => button.textContent === label).click();
    const pipe = {id: 'pipe', title: 'Pipe'};
    dialogue.open(pipe);
    click("Sorry! I didn't notice the sign.");
    document.getElementById('conversation-close').click();
    dialogue.open(pipe);
    click("My name's Pip. What's yours?");
    const other = snapshot();
    dialogue.dismiss();

    dialogue.open(bartender);
    document.getElementById('conversation-close').click();
    click('What?');
    click('Continue →');
    const guest = snapshot();
    dialogue.dismiss();
    dialogue.open({id: 'martini-waiter', title: 'Waiter Sterling'});
    const pipOptions = () => [
      [...document.querySelectorAll('#conversation-replies button')].map(button => button.textContent),
      document.querySelectorAll('#conversation-advance button').length
    ];
    const pipArt = () => document.querySelector('#conversation-player canvas').toDataURL();
    click('Do all guests pay for milk?');
    const firstPipOptions = pipOptions();
    const firstPipArt = pipArt();
    const membershipOpening = snapshot().slice(0, 2);
    const npc = document.getElementById('conversation-npc');
    const waitForPaint = ${waitForPortrait};
    await waitForPaint(npc);
    const membershipPortrait = npc.dataset.paintedPortrait;
    const firstPose = getComputedStyle(npc, '::before').transform;
    click('Why?');
    const membershipReply = snapshot().slice(0, 2);
    await waitForPaint(npc);
    const secondPose = getComputedStyle(npc, '::before').transform;
    const rotatesSameExpression = npc.dataset.expression === 'attentive'
      && membershipPortrait.endsWith('/martini-waiter-portrait.webp')
      && npc.dataset.paintedPortrait.endsWith('/martini-waiter-portrait-facial.webp')
      && firstPose === secondPose;
    const avoidsRepeat = pipArt() !== firstPipArt;
    const secondPipOptions = pipOptions();
    click('How much does membership cost?');
    const membershipPrice = snapshot().slice(0, 2);
    dialogue.dismiss();
    const eliasArt = async () => {
      await waitForPaint(npc);
      return npc.style.getPropertyValue('--portrait-image');
    };
    dialogue.open(elias);
    const firstEliasArt = await eliasArt();
    dialogue.dismiss();
    dialogue.open(bartender);
    dialogue.dismiss();
    dialogue.open(elias);
    const secondEliasArt = await eliasArt();
    const alternate = new Image();
    alternate.src = secondEliasArt.slice(4, -1);
    await alternate.decode();
    const eliasRotates = firstEliasArt.endsWith('/current-smile.webp)')
      && secondEliasArt.endsWith('/current-smile-alt.webp)')
      && npc.dataset.expression === 'current-smile';
    dialogue.dismiss();
    return {other, guest, membershipOpening, membershipReply, membershipPrice, firstPipOptions, secondPipOptions, avoidsRepeat, eliasRotates, rotatesSameExpression};
  })()`);
  assert.deepEqual(attribution, {
    other: ['Pipe', "Pip?! That's the stupidest name I've ever heard.", 'npc', 'Pip', 'Pipe', 'pipe'],
    guest: ['Elias', 'He vants a tip.', 'npc', 'Pip', 'Elias', 'elias'],
    membershipOpening: ['Waiter Sterling', 'Only those without a membership, sir.'],
    membershipReply: ['Waiter Sterling', 'Our more affluent patrons prefer not to concern themselves with such trivial transactions.'],
    membershipPrice: ['Waiter Sterling', 'Ten thousand coins, sir.'],
    firstPipOptions: [['Why?'], 0],
    secondPipOptions: [['How much does membership cost?'], 0],
    avoidsRepeat: true, eliasRotates: true, rotatesSameExpression: true
  });

  const atlasArtwork = await evaluate(`(async () => {
    const {createDialogue} = await import('./src/dialogue.mjs');
    const {createBaron} = await import('./src/baron.mjs');
    const dialogue = createDialogue(createBaron());
    const guard = {id: 'guard', title: 'Bull Guard', posted: true};
    const npc = document.getElementById('conversation-npc');
    const waitForPaint = ${waitForPortrait};
    const capture = async () => {
      dialogue.open(guard);
      await waitForPaint(npc);
      const result = [npc.dataset.expression, npc.style.getPropertyValue('--portrait-position'),
        getComputedStyle(npc, '::before').backgroundImage];
      dialogue.dismiss();
      return result;
    };
    return [await capture(), await capture(), await capture()];
  })()`);
  assert.equal(atlasArtwork[0][0], 'deadpan');
  assert.deepEqual(atlasArtwork[0].slice(0, 2), atlasArtwork[1].slice(0, 2));
  assert.match(atlasArtwork[0][2], /portraits\.webp/);
  assert.match(atlasArtwork[1][2], /portraits-facial\.webp/);
  assert.deepEqual(atlasArtwork[0], atlasArtwork[2]);

  const professorPortraits = await evaluate(`(async () => {
    const {createDialogue} = await import('./src/dialogue.mjs');
    const {professor} = await import('./src/professor.mjs');
    const {createPortraitLoader} = await import('./src/portrait-loader.mjs');
    const dialogue = createDialogue(undefined, {portraitLoader: createPortraitLoader()});
    const portrait = document.getElementById('conversation-npc');
    const waitForPaint = ${waitForPortrait};
    const capture = async () => {
      await waitForPaint(portrait);
      const image = new Image();
      image.src = portrait.style.getPropertyValue('--portrait-image').slice(4, -1);
      await image.decode();
      return [portrait.dataset.expression, new URL(image.src).pathname.split('/').pop()];
    };
    const click = label => [...document.querySelectorAll('#conversation-replies button, #conversation-advance button')]
      .find(button => button.textContent === label).click();
    // Delay before opening: lookahead now preloads all variants of each beat.
    const originalDecode = Image.prototype.decode;
    let releaseSmirk, releaseCondescending, condescendingDecode;
    const smirkDelay = new Promise(resolve => { releaseSmirk = resolve; });
    const condescendingDelay = new Promise(resolve => { releaseCondescending = resolve; });
    Image.prototype.decode = function () {
      const decoded = originalDecode.call(this);
      if (this.src.endsWith('/professor/condescending-alt.webp')) {
        condescendingDecode = Promise.all([decoded, condescendingDelay]);
        return condescendingDecode;
      }
      return this.src.endsWith('/professor/self-assured-smirk-alt.webp')
        ? Promise.all([decoded, smirkDelay]) : decoded;
    };
    dialogue.open(professor);
    const firstThinking = await capture();
    click('My name is Pip.');
    click("And what's your name?");
    const firstSmirk = await capture();
    click("That's quite a long name.");
    const heldSmirk = portrait.dataset.paintedPortrait.endsWith('/professor/self-assured-smirk.webp')
      && document.getElementById('conversation-line').textContent === 'Naturally. We can afford the additional syllables.';
    releaseSmirk();
    const secondSmirk = await capture();
    click('Can I just call you Professor?');
    click('Continue →');
    click('Can I have some money?');
    click('Continue →');
    click('Continue →');
    const secondThinking = await capture();
    releaseCondescending();
    await condescendingDecode;
    await new Promise(resolve => setTimeout(resolve, 0));
    Image.prototype.decode = originalDecode;
    const ignoredLatePortrait = Boolean(condescendingDecode) && portrait.dataset.paintedPortrait.endsWith('/professor/thinking-alt.webp');
    click('Continue →');
    click('I suppose that makes sense.');
    click('Well, yes.');
    const thirdThinking = await capture();
    dialogue.dismiss();
    return [firstThinking, secondThinking, thirdThinking, firstSmirk, secondSmirk, heldSmirk, ignoredLatePortrait];
  })()`);
  assert.deepEqual(professorPortraits, [
    ['thinking', 'thinking.webp'], ['thinking', 'thinking-alt.webp'], ['thinking', 'thinking-alt-2.webp'],
    ['self-assured-smirk', 'self-assured-smirk.webp'], ['self-assured-smirk', 'self-assured-smirk-alt.webp'], true, true
  ]);

  for (const [choice, expected, mood, pipMood] of [
    ['Even worse!', 'Only to those in debt, Master Pip.', 'self-assured-smirk', 'alarmed'],
    ['Oh, phew.', 'Your relief may be premature.', 'devious', 'happy'],
    ['Why do you dress like that?', 'I find that a suitably ominous appearance encourages prompt repayment of outstanding debts, Master Pip.', 'self-assured-smirk', 'thinking']
  ]) {
    await send('Page.navigate', {url: entry.href});
    await waitFor("document.readyState === 'complete' && document.getElementById('new-game')", 'Title menu did not load');
    await evaluate("document.getElementById('new-game').click(); document.getElementById('confirm-attributes').click()");
    await waitFor("!document.getElementById('conversation')?.hidden && document.getElementById('conversation-title')?.textContent === 'Elias'", 'Elias welcome did not open');
    const click = async label => {
      assert.ok(await evaluate(`[...document.querySelectorAll('#conversation-replies button, #conversation-advance button')]
        .some(button => { if (button.textContent !== ${JSON.stringify(label)}) return false; button.click(); return true; })`), 'Missing response ' + label);
    };
    await click('BAH! A VAMPIRE!');
    assert.deepEqual(await evaluate(`[
      document.getElementById('conversation-speaker').textContent,
      document.getElementById('conversation-line').textContent,
      document.getElementById('conversation-npc').dataset.expression,
      document.getElementById('conversation-player').dataset.expression.split(':')[0]
    ]`), ['Elias', 'Accountant, Master Pip. Accountant.', 'insulted', 'alarmed']);
    assert.ok(await evaluate(`[...document.querySelectorAll('#conversation-replies button')].some(button => button.textContent === ${JSON.stringify(choice)})`));
    await click(choice);
    assert.deepEqual(await evaluate(`[
      document.getElementById('conversation-speaker').textContent,
      document.getElementById('conversation-line').textContent,
      document.getElementById('conversation-npc').dataset.expression,
      document.getElementById('conversation-player').dataset.expression.split(':')[0]
    ]`), ['Elias', expected, mood, pipMood]);
    await click('Continue →');
    assert.equal(await evaluate("document.getElementById('conversation-line').textContent"),
      'His Excellency, ze Milk Baron, has taken a most considerable interest in you. Your activism at Milk University has not gone unnoticed.');
  }
  for (const development of [false, true]) {
    const url = new URL(development ? 'dev/' : './', entry);
    assert.ok(!events.some(({method, params}) => method === 'Runtime.exceptionThrown'
      && JSON.stringify(params).includes('Pip dialogue must be a response button')),
    'Pip dialogue appeared in a panel before navigation');
    events.length = 0;
    await send('Emulation.setDeviceMetricsOverride', development
      ? {width: 390, height: 844, deviceScaleFactor: 1, mobile: true}
      : {width: 1100, height: 900, deviceScaleFactor: 1, mobile: false});
    await send('Emulation.setTouchEmulationEnabled', {enabled: development});
    await send('Page.navigate', {url: url.href});
    await waitFor("document.readyState === 'complete' && document.getElementById('new-game')", 'Title menu did not load');
    assert.equal(await evaluate(`(() => {
      const menu = document.getElementById('title-menu');
      const art = document.querySelector('.title-art');
      const button = document.getElementById('new-game');
      const rect = button.getBoundingClientRect();
      return getComputedStyle(menu).display === 'grid'
        && getComputedStyle(art).backgroundImage.includes('club-welcome.webp')
        && getComputedStyle(button).backgroundColor === 'rgb(217, 183, 117)'
        && rect.width > 200 && rect.bottom <= innerHeight
        && new URL(document.querySelector('link[rel="stylesheet"]').href).searchParams.has('v');
    })()`), true, 'Title artwork, styled buttons and viewport layout must work on mobile and desktop');
    await evaluate("document.getElementById('new-game').click(); document.getElementById('confirm-attributes').click()");
    await waitFor(`location.href === ${JSON.stringify(url.href)} && !document.getElementById('conversation')?.hidden
      && document.getElementById('conversation-title')?.textContent === 'Elias'`, 'Elias did not open at ' + url);
    assert.equal(await evaluate('document.querySelector("h1").textContent.includes(" DEV")'), development);
    assert.equal(await evaluate('document.querySelector(".title-version").textContent.includes(" DEV")'), development);
    assert.equal(await evaluate('document.querySelector("h1").textContent.includes("BUILD")'), false);
    assert.equal(await evaluate('document.getElementById("audio-ambience").disabled && document.getElementById("audio-effects").disabled'), true);
    assert.equal(await evaluate('document.activeElement.id'), 'conversation', 'Opening dialogue should not highlight a response');
    await send('Input.dispatchKeyEvent', {type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9});
    await send('Input.dispatchKeyEvent', {type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9});
    assert.equal(await evaluate('document.activeElement.matches("#conversation-replies button")'), true, 'Keyboard users can still focus a response');
    const choices = await evaluate('[...document.querySelectorAll("#conversation-replies button")].map(button => button.textContent)');
    assert.ok(choices.includes('I refuse to recognise the legitimacy of this bourgeois establishment!'));
    const [x, y] = await evaluate(`(() => {
      const button = [...document.querySelectorAll('#conversation-replies button')].find(button => button.textContent === 'Where am I?');
      button.scrollIntoView({block: 'nearest'});
      button.focus();
      const rect = button.getBoundingClientRect();
      return [rect.x + rect.width / 2, rect.y + rect.height / 2];
    })()`);
    if (development) {
      await send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y}]});
      await send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    } else {
      await send('Input.dispatchKeyEvent', {type: 'keyDown', code: 'Space', key: ' ', text: ' ', windowsVirtualKeyCode: 32});
      await send('Input.dispatchKeyEvent', {type: 'keyUp', code: 'Space', key: ' ', windowsVirtualKeyCode: 32});
    }
    await waitFor("document.getElementById('conversation-line').textContent.includes('I believe I just established zis.')",
      'Opening choice did not respond to ' + (development ? 'touch' : 'keyboard'));
    const clickChoice = async label => {
      const clicked = await evaluate(`[...document.querySelectorAll('#conversation-replies button, #conversation-advance button')]
        .some(button => { if (button.textContent !== ${JSON.stringify(label)}) return false; button.click(); return true; })`);
      assert.ok(clicked, 'Missing choice ' + label + ' at ' + url);
    };
    const activism = development ? 'The means of milk production belong to the workers!' : 'Someone has to stand up for the working class!';
    for (const label of [activism, 'A HUNDRED MILK TOKENS?!',
      'What sort of game?', "Wait. You're giving me money because I owe you money?", "THAT'S SLAVERY!", "I didn't do it!"]) {
      for (let step = 0; step < 4 && await evaluate('Boolean(document.querySelector("#conversation-advance button"))'); step++) {
        await clickChoice('Continue →');
      }
      await clickChoice(label);
    }
    await clickChoice('Continue →');
    assert.ok(await evaluate(`[...document.querySelectorAll('#conversation-replies button')]
      .every(button => button.textContent !== "I didn't do it!")`), 'The one-time question should disappear');
    await clickChoice('What is this place?');
    await clickChoice('Continue →');
    await clickChoice('Continue →');
    const profitabilityChoices = [
      'I thought the Milk Baron made his money from milk?',
      'Pleasure, amusement and an abundance of milk? I like the sound of this place.',
      'All this extravagance while millions are left with empty milk bottles?'
    ];
    const communistCriticism = 'Pleasure for the bourgeoisie, misery for the working cow!';
    if (development) profitabilityChoices.push(communistCriticism);
    assert.deepEqual(await evaluate('[...document.querySelectorAll("#conversation-replies button")].map(button => button.textContent)'),
      profitabilityChoices, 'Profitability choices should reflect the active disposition');
    await clickChoice(development ? communistCriticism : profitabilityChoices[2]);
    if (development) await clickChoice('Continue →');
    await clickChoice('Continue →');
    assert.deepEqual(await evaluate(`[
      [...document.querySelectorAll('#conversation-replies button')].some(button => button.textContent === 'What is this place?'),
      [...document.querySelectorAll('#conversation-replies button')].some(button => button.textContent === 'LONG LIVE THE REVOLUTION!')
    ]`), [false, development], 'The question should be consumed and the disposition should be preserved');
    assert.equal(await evaluate(`[...document.querySelectorAll('#conversation-replies button')]
      .find(button => button.textContent === 'I have no more questions.')?.classList.contains('conversation-exit')`),
    true, 'The final welcome choice should use the standard conversation exit appearance');
    await clickChoice('I have no more questions.');
    await evaluate('document.getElementById("conversation-close").click()');
    assert.ok(await evaluate(`document.getElementById('conversation').hidden
      && !document.getElementById('coin-counter').hidden
      && document.activeElement.id === 'interact'`), 'Ending dialogue should restore the game and interaction focus');
    await evaluate(`(async () => { const {health} = await import('./src/main.mjs'); health.change(-100); })()`);
    await waitFor("!document.getElementById('game-over').hidden", 'Game over did not appear');
    // Restart must not depend on session storage being available.
    await evaluate("Object.defineProperty(window,'sessionStorage',{configurable:true,get(){throw Error('blocked storage');}});true");
    await evaluate("document.getElementById('restart-game').click()");
    await waitFor("document.getElementById('restart-game-frame')?.style.visibility==='visible' && document.getElementById('restart-game-frame').contentDocument.getElementById('conversation-title')?.textContent==='Elias'", 'Restart did not open a fresh Elias welcome');
    assert.equal(await evaluate("document.getElementById('restart-game-frame').contentDocument.getElementById('game-over').hidden && document.getElementById('game').width===0"),true,'Restart resets game over and releases the previous canvas');
    await evaluate(`(async () => { const {health} = await document.getElementById('restart-game-frame').contentWindow.eval("import('./src/main.mjs')"); health.change(-100); })()`);
    await evaluate("document.getElementById('restart-game-frame').contentDocument.getElementById('return-to-menu').click()");
    await waitFor("document.readyState === 'complete' && !document.getElementById('title-menu').hidden && document.querySelector('main.shell').hidden", 'Return to Menu did not show the title');
    const failures = events.filter(({method, params}) => method === 'Runtime.exceptionThrown'
      || (method === 'Network.responseReceived' && /\/(assets|src)\//.test(params.response.url) && params.response.status >= 400));
    assert.deepEqual(failures, [], 'Runtime or asset errors for ' + url);
    console.log('Passed packaged game startup and dialogue input at ' + url);
  }
  await runGameAudioChecks(browser, entry);
} finally {
  browser.close();
}
