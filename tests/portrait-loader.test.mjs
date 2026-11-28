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
