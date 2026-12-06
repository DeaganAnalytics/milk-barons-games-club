import {characterAttributes} from './attributes.mjs';

// Local grid routes let invited dancers cross the dance floor while respecting obstacles.
export function createInvitationDance(player, dancers, group, blocked) {
  const members = dancers.filter(d => d.id === 'coral' || group && d.id === 'jade');
  const actors = [player, ...members];
  function route(actor, goal) {
    const step = 12, start = {x: actor.x, y: actor.y, path: []};
    const queue = [start], seen = new Set();
    for (let i = 0; i < queue.length && i < 12000; i++) {
      const node = queue[i];
      if (Math.hypot(node.x - goal.x, node.y - goal.y) < step) return node.path;
      for (const [dx, dy] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
        const x = node.x + dx, y = node.y + dy, key = x + ',' + y;
        if (seen.has(key) || Math.hypot(x - actor.x, y - actor.y) > 600 || blocked(x, y, actor)) continue;
        seen.add(key); queue.push({x, y, path: [...node.path, {x, y}]});
      }
    }
    return null;
  }
  const saved = actors.map(actor => ({actor, x: actor.x, y: actor.y, tempo: actor.tempo, phase: actor.phase}));
  const coral = members[0];
  // Stage south of Coral, keeping distinct body-sized spaces for each dancer.
  for (const offset of [70, 100, 130, 160]) {
    const goals = actors.map((actor, i) => ({x: coral.x + (i - 1) * 48, y: coral.y + offset}));
    if (goals.some((goal, i) => blocked(goal.x, goal.y, actors[i]))) continue;
    const routes = actors.map((actor, i) => route(actor, goals[i]));
    if (routes.some(path => !path)) continue;
    return {actors, saved, routes, group, phase: 'position', time: 0, route};
  }
  return null;
}
export function advanceInvitationDance(scene, dt, onDanceComplete) {
  if (scene.phase === 'dance') {
    scene.time += dt;
    if (scene.time < 5) return false;
    onDanceComplete?.(invitationDanceReaction(scene.group));
    scene.actors[0].dancedThisVisit = true;
    scene.actors[0].dancedWithGirls = true;
    scene.routes = scene.saved.map(saved => scene.route(saved.actor, saved));
    scene.phase = 'return';
  }
  let moving = false;
  scene.actors.forEach((actor, i) => {
    const path = scene.routes[i];
    if (!path?.length) { actor.walking = false; return; }
    moving = true;
    const goal = path[0], distance = Math.hypot(goal.x - actor.x, goal.y - actor.y);
    const step = Math.min(distance, dt * 110);
    actor.x += (goal.x - actor.x) / (distance || 1) * step;
    actor.y += (goal.y - actor.y) / (distance || 1) * step;
    actor.walking = true;
    if (distance <= step) path.shift();
  });
  if (moving) return false;
  if (scene.phase === 'position') {
    scene.phase = 'dance'; scene.time = 0;
    scene.actors.forEach(actor => { actor.walking = false; actor.danceIdle = 4; actor.tempo = 6; actor.phase = 0; });
    return false;
  }
  scene.saved.forEach(({actor, x, y, tempo, phase}) => Object.assign(actor, {x, y, tempo, phase, danceIdle: 0, walking: false}));
  return true;
}

export function invitationDanceReaction(group, attributes = characterAttributes) {
  const {dexterity, eloquence} = attributes;
  if (!group) {
    const text = dexterity === 'Low'
      ? eloquence === 'High' ? 'HAHAHAHA! I THOUGHT I WAS SUPPOSED TO KEEP UP WITH YOU?!' : 'HAHAHAHA! MY POOR TOES!'
      : dexterity === 'Avg' ? 'WOOOOO! That was fun!'
      : {Low: "WOW! You're much better at dancing than talking!", Avg: 'OH MY MILK! YOU CAN DANCE!', High: "OKAY, CUTIE! YOU WEREN'T KIDDING!"}[eloquence];
    return {speaker: 'coral', text};
  }
  if (dexterity === 'High' && eloquence === 'High') return {speaker: 'coral', text: 'JADE! CAN WE KEEP HIM?!'};
  const text = dexterity === 'Low'
    ? eloquence === 'High' ? "You're definitely better at flirting than dancing." : "I think you've stepped on every single one of my toes."
    : dexterity === 'Avg'
      ? eloquence === 'High' ? 'We should do that again sometime!' : 'That was fun!'
      : "You're actually a really good dancer!";
  return {speaker: 'jade', text};
}
