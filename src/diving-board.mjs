import {MILK_POOL} from './room.mjs';

export const divingBoard = {id: 'diving-board', title: 'Diving Board',
  x: MILK_POOL.x - 263, y: MILK_POOL.y - 8, radius: 40, interactionHalfWidth: 31};
export const divingBoardHint = 'You see a diving board. Perhaps you should ask the lifeguard whether you can use it.';
export const divingBoardDeath = "Pip learned an important lesson today. That he doesn't know how to swim.";
export const divingBoardDialogue = {
  text: 'Would you like to go in?', mood: 'attentive', mustContinue: true,
  replies: [
    {label: 'No, the lifeguard told me not to.', playerMood: 'thinking', conversationExit: true, next: null},
    {label: "You only live once, let's go!", playerMood: 'happy', next: {exitAction: 'diveIntoMilk'}}
  ]
};

export function createDive(player) {
  return {time: 0, start: {x: player.x, y: player.y}};
}

export function advanceDive(scene, player, dt) {
  scene.time += dt;
  const t = scene.time;
  const lerp = (a, b, p) => a + (b - a) * Math.min(1, Math.max(0, p));
  player.walking = t < 2.4;
  player.facing = 6;
  player.stride += dt * 12;
  player.diveRotation = 0;
  player.diveOpacity = 1;
  if (t < 1) {
    player.x = lerp(scene.start.x, MILK_POOL.x - 282, t);
    player.y = lerp(scene.start.y, MILK_POOL.y + 10, t);
  } else if (t < 1.8) {
    player.x = lerp(MILK_POOL.x - 282, MILK_POOL.x - 263, (t - 1) / .8);
    player.y = lerp(MILK_POOL.y + 10, MILK_POOL.y - 28, (t - 1) / .8);
  } else if (t < 2.4) {
    player.x = lerp(MILK_POOL.x - 263, MILK_POOL.x - 213, (t - 1.8) / .6);
    player.y = MILK_POOL.y - 28;
  } else {
    const p = Math.min(1, (t - 2.4) / .9);
    player.x = lerp(MILK_POOL.x - 213, MILK_POOL.x - 145, p);
    player.y = MILK_POOL.y - 28 + p * 70 - Math.sin(p * Math.PI) * 45;
    player.diveRotation = p * Math.PI;
    player.diveOpacity = p >= .999 ? 0 : Math.max(0, 1 - Math.max(0, p - .65) / .35);
  }
  return t >= 4.5;
}
