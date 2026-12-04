import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import test from 'node:test';
import {createPortraitLoader} from '../src/portrait-loader.mjs';

test('portrait requests share a decode and reserve capacity for the displayed portrait', async () => {
  const active = new Map();
  const request = createPortraitLoader((url, priority) =>
    new Promise(resolve => active.set(url, {priority, resolve})));
  const shown = [];
  request('visible-a', 3);
  request('visible-b', 3);
  request('visible-c', 3);
  request('next-beat', 1);
  request('current', 0, () => shown.push('current'));
  request('current', 0, () => shown.push('duplicate'));
  assert.deepEqual([...active.keys()], ['visible-a', 'visible-b', 'next-beat', 'current']);
  active.get('current').resolve({});
  await setImmediate();
  assert.deepEqual(shown, ['current', 'duplicate']);
  request('current', 0, () => shown.push('ready'));
  assert.deepEqual(shown, ['current', 'duplicate', 'ready']);
  active.get('visible-a').resolve({});
  await setImmediate();
  assert.equal(active.get('next-beat').priority, 1);
  assert.equal(active.has('visible-c'), false);
});

test('failed portrait decodes can be retried on demand', async () => {
  let attempts = 0;
  const request = createPortraitLoader(async () => {
    if (++attempts === 1) throw new Error('decode failed');
    return {};
  });
  request('portrait', 1, () => assert.fail('failed portrait painted'));
  await setImmediate();
  await new Promise(resolve => request('portrait', 0, resolve));
  assert.equal(attempts, 2);
});

test('decoded portrait cache respects byte budget and retains the displayed image', async () => {
  const loads=[];
  const request=createPortraitLoader(async url=>{loads.push(url);return {naturalWidth:512,naturalHeight:512};},{maxBytes:2*1024*1024,maxEntries:2});
  const load=(url,priority=1)=>new Promise(resolve=>request(url,priority,resolve));
  await load('displayed',0);await setImmediate();
  await load('old');await setImmediate();await load('new');await setImmediate();
  request('urgent-preload',0);await setImmediate();
  await load('displayed',0);assert.equal(loads.filter(url=>url==='displayed').length,1,'high-priority prewarming must not unpin the displayed image');
  await load('old');assert.equal(loads.filter(url=>url==='old').length,2,'evicted artwork must reload on demand');
});

test('disposing the previous game releases portraits and drops queued work',async()=>{
 let released=0,loads=0;const request=createPortraitLoader(async()=>{loads++;return {removeAttribute(){released++;}};});
 await new Promise(resolve=>request('displayed',0,resolve));await setImmediate();request.dispose();request('unused',0);assert.equal(released,1);assert.equal(loads,1);
 const pending=new Map();let lateReleased=0;const queued=createPortraitLoader(url=>new Promise(resolve=>pending.set(url,resolve)));
 queued('active-a',3);queued('active-b',3);queued('queued',3);assert.equal(pending.size,2);queued.dispose();
 for(const finish of pending.values())finish({removeAttribute(){lateReleased++;}});
 await setImmediate();assert.equal(pending.size,2,'disposed work must not start queued decodes');assert.equal(lateReleased,2);
});
