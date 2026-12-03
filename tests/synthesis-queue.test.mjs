import test from 'node:test';
import assert from 'node:assert/strict';
import {SynthesisQueue} from '../src/audio/synthesis-queue.mjs';

test('only one renderer runs at a time and foreground work precedes queued prewarming',async()=>{
 const calls=[],finish=new Map();let active=0,maximum=0;
 const queue=new SynthesisQueue(id=>new Promise(resolve=>{calls.push(id);active++;maximum=Math.max(maximum,active);finish.set(id,()=>{active--;resolve(id);});}));
 const first=queue.render('warm1',{priority:1}),second=queue.render('warm2',{priority:1}),foreground=queue.render('dialogue');
 assert.deepEqual(calls,['warm1']);finish.get('warm1')();await first;assert.deepEqual(calls,['warm1','dialogue']);
 finish.get('dialogue')();await foreground;assert.deepEqual(calls,['warm1','dialogue','warm2']);
 finish.get('warm2')();await second;assert.equal(maximum,1);assert.equal(queue.active,null);queue.dispose();
});
test('queued obsolete jobs are removed, and an existing preload can be promoted',async()=>{
 const calls=[],finish=new Map();const queue=new SynthesisQueue(id=>new Promise(resolve=>{calls.push(id);finish.set(id,resolve);}));
 const first=queue.render('first'),background=queue.render('background',{priority:1}),promoted=queue.render('promoted',{priority:1});
 const controller=new AbortController(),cancelled=queue.render('obsolete',{signal:controller.signal});controller.abort();await assert.rejects(cancelled,{name:'AbortError'});
 queue.promote('promoted');finish.get('first')();await first;assert.deepEqual(calls,['first','promoted']);
 finish.get('promoted')();await promoted;finish.get('background')();await background;assert.ok(!calls.includes('obsolete'));queue.dispose();
});
test('disposal aborts running work, rejects queued tasks and never starts another renderer',async()=>{
 const calls=[];const queue=new SynthesisQueue((id,{signal})=>new Promise((resolve,reject)=>{calls.push(id);signal.addEventListener('abort',()=>reject(new DOMException('cancelled','AbortError')));}));
 const running=queue.render('running'),waiting=queue.render('waiting');queue.dispose();
 await assert.rejects(running,{name:'AbortError'});await assert.rejects(waiting,{name:'AbortError'});assert.deepEqual(calls,['running']);await assert.rejects(queue.render('late'),{name:'AbortError'});
});
