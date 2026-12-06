import assert from 'node:assert/strict';
import test from 'node:test';
import {createCommissionerConversation, commissionerMoods} from '../src/commissioner-dialogue.mjs';
import {commissionerContext, commissionerOpeningPaths} from '../src/commissioner-opening-dialogue.mjs';

const step = (node, index = 0) => {
  const next = node.replies[index].next;
  return typeof next === 'function' ? next() : next;
};
const select = (node, label) => step(node, node.replies.findIndex(reply => reply.label === label));
function branchMenu(open, played = false, splattered = false) {
  let node = open(played, splattered);
  for (let i = 0; i < 3; i++) node = step(node);
  return node;
}
function finish(open, path, played = false) {
  let menu = branchMenu(open, played);
  let response;
  if (path.startsWith('A')) {
    response = select(menu, 'A public consultation?');
    response = step(response, Number(path[1]) - 1);
  } else response = select(menu, commissionerOpeningPaths[path][0][0]);
  while (response.replies[0].label !== 'Continue') response = step(response);
  const completion = response.replies[0].next;
  return {menu: completion(), completion};
}
function make(path) {
  const changes = [];
  const open = createCommissionerConversation(() => ({karma: path === 'C' ? -6 : 6, communist: path !== 'E'}), delta => changes.push(delta));
  return {open, changes, ...finish(open, path)};
}

test('Commissioner opening gates use strict karma bounds and existing disposition', () => {
  for (const karma of [-6, -5, 0, 5, 6]) for (const communist of [false, true]) {
    const open = createCommissionerConversation(() => ({karma, communist}));
    const labels = branchMenu(open).replies.map(reply => reply.label);
    assert.equal(labels.includes(commissionerOpeningPaths.B[0][0]), karma > 5);
    assert.equal(labels.includes(commissionerOpeningPaths.C[0][0]), karma < -5);
    assert.equal(labels.includes(commissionerOpeningPaths.D[0][0]), communist);
    assert.ok(labels.includes('A public consultation?'));
    assert.equal(labels.includes(commissionerOpeningPaths.E[0][0]), !communist);
    assert.ok(labels.includes(commissionerOpeningPaths.F[0][0]));
  }
});

test('all eight opening paths persist once, apply only their completion karma and retain valid moods', () => {
  for (const path of Object.keys(commissionerOpeningPaths)) {
    const {open, changes, completion} = make(path);
    assert.equal(open.openingPath(), path);
    assert.deepEqual(changes, path === 'B' || path === 'A3' ? [1] : path === 'C' ? [-2] : []);
    completion(); completion();
    assert.equal(changes.length, ['B', 'A3', 'C'].includes(path) ? 1 : 0);
    assert.equal(open().text, commissionerContext.greeting[path][0]);
    for (const [, , mood] of commissionerOpeningPaths[path]) assert.ok(commissionerMoods.includes(mood));
  }
});

test('contextual post-game reactions occur once and require actual play after the opening', () => {
  for (const path of Object.keys(commissionerOpeningPaths)) {
    const {open} = make(path);
    const play = select(open(), "I'm going to play the game.");
    assert.equal(play.text, commissionerContext.play[path]?.[0] ?? "Why...? Please don't.");
    assert.equal(open().text, commissionerContext.greeting[path][0], 'intent is not participation');
    assert.equal(open(true).text, commissionerContext.postGame[path]?.[0] ?? "Oh... it's you. You're just like all the rest.");
    assert.equal(open(true).text, path === 'B' ? 'I really thought you were different.' : "Oh... it's you. You're just like all the rest.");
    const prior = createCommissionerConversation(() => ({karma: 6, communist: path !== 'E'}));
    finish(prior, path === 'C' ? 'A1' : path, true);
    assert.equal(prior(true).text, path === 'B' ? 'I really thought you were different.' : "Oh... it's you. You're just like all the rest.");
  }
});

test('contextual gratitude, pool, guards, offer, refusal and farewells preserve existing mechanics', () => {
  for (const path of Object.keys(commissionerOpeningPaths)) {
    const {open, changes} = make(path);
    const menu = open(false, true, true);
    assert.equal(menu.replies.some(reply => reply.label === "What's that on your face?"), path !== 'B');
    for (const [label, kind] of [
      ['My family is struggling. Thank you for standing up for us.', 'gratitude'],
      ["Did you know there's a milk pool here?", 'pool'],
      ['Am I crazy, or are the guards cows?', 'guards']
    ]) {
      const node = select(menu, label);
      if (commissionerContext[kind][path] && path !== 'A2') assert.equal(node.text, commissionerContext[kind][path][0]);
      assert.equal(node.action, undefined);
      if (kind === 'guards') assert.equal(step(step(node)).replies[0].next.action, 'attendantMilkBalloon');
    }
    const farewell = menu.replies.find(reply => reply.conversationExit).next();
    assert.equal(farewell?.text, commissionerContext.farewell[path]?.[0]);
    const intent = select(menu, "I'm going to play the game.");
    const offer = select(intent, "I need ₥200 to be free of the Baron. I don't have much choice.");
    if (commissionerContext.offer[path]) assert.ok(offer.text.startsWith(commissionerContext.offer[path][0]));
    assert.ok(offer.text.includes("Just don't throw the balloon."));
    const refusal = select(offer, 'No, thank you. You need it more than I do.');
    assert.equal(refusal.text, commissionerContext.refusal[path]?.[0] ?? 'I hope you make it out of here.');
    assert.equal(refusal.action, undefined);
    assert.equal(refusal.enterAction, undefined);
    assert.ok(!open().replies.some(reply => reply.once === 'pickpocketCommissioner'));
    assert.equal(changes.length, ['B', 'A3', 'C'].includes(path) ? 1 : 0);
  }
});

test('all hostile behaviours suppress sympathetic farewells and theft retains the existing penalty action', () => {
  for (const path of ['B', 'D', 'F']) for (const behaviour of ['play', 'intent', 'theft', 'betrayal']) {
    const {open} = make(path);
    if (behaviour === 'play') open(true);
    else {
      const offer = select(select(open(), "I'm going to play the game."), "I need ₥200 to be free of the Baron. I don't have much choice.");
      if (behaviour === 'betrayal') assert.equal(select(offer, "Thanks for the coin. I'm still going to play.").action, 'commissionerBetrayal');
      if (behaviour === 'theft') {
        select(offer, "No, I think I'll still throw the balloon.");
        const theft = select(open(), '<Pickpocket the Commissioner>');
        assert.equal(theft.text, commissionerContext.theft[path]?.[0] ?? 'What are you doing?! GUARDS! GUARDS!');
        assert.equal(step(step(theft)).action, 'commissionerTheft');
      }
    }
    assert.equal(open(behaviour === 'play').replies.find(reply => reply.conversationExit).next(), null);
  }
});


test('Path E increments populism on selection independently of completion and karma', () => {
  let populism = 0;
  const karma = [];
  const open = createCommissionerConversation(() => ({communist: false}), delta => karma.push(delta), () => { populism += 1; });
  let menu = branchMenu(open);
  assert.equal(populism, 0);
  select(menu, commissionerOpeningPaths.E[0][0]);
  assert.equal(populism, 1);
  assert.equal(open.openingPath(), null);
  assert.deepEqual(karma, []);
  finish(open, 'E');
  assert.equal(populism, 2, 'a new selection after abandoning the opening is another increment');
  open(); open();
  assert.equal(populism, 2);
  assert.deepEqual(karma, []);
  const fresh = createCommissionerConversation(() => ({communist: true}), () => {}, () => { throw Error('Curdist must not select E'); });
  assert.ok(!branchMenu(fresh).replies.some(reply => reply.label === commissionerOpeningPaths.E[0][0]));
});
