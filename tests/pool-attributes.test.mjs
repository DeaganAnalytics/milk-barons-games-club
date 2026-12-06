import assert from 'node:assert/strict';
import test from 'node:test';
import {poolFirstSightNarration} from '../src/club-sight-lines.mjs';
import {poolClothingDialogue,poolClothingInteraction} from '../src/lifeguard-dialogue.mjs';

test('pool first sight depends only on Keen Senses across every Intelligence level',()=>{
  for(const keenSenses of ['Low','Avg','High'])for(const intelligence of ['Low','Avg','High']) {
    assert.equal(poolFirstSightNarration({keenSenses,intelligence}),keenSenses==='Low'
      ? 'An entire swimming pool filled with pure milk. Such extravagance!'
      : "An entire swimming pool filled with pure milk. Such extravagance! Wait... where are those young ladies' clothes?!");
  }
});

test('ordinary clothing menu preserves theft actions and uses the renamed exit',()=>{
  assert.equal(poolClothingDialogue.text,'The swimmers left their clothes by the pool.');
  assert.deepEqual(poolClothingDialogue.replies.slice(0,3).map(reply=>reply.next.action),Array(3).fill('stealPoolClothing'));
  assert.deepEqual(poolClothingDialogue.replies.slice(0,3).map(reply=>reply.next.selection),['women','man','all']);
  assert.equal(poolClothingDialogue.replies[3].label,'Leave the clothing alone.');
  assert.equal(poolClothingDialogue.replies[3].next,null);
  assert.equal(poolClothingDialogue.replies[3].conversationExit,true);
});


test('only Low Keen Senses plus Low Intelligence offers Pip’s line before the exit and hides all theft options',()=>{
  for(const keenSenses of ['Low','Avg','High'])for(const intelligence of ['Low','Avg','High']) {
    const node=poolClothingInteraction({keenSenses,intelligence});
    if(keenSenses==='Low'&&intelligence==='Low') {
      assert.equal(node.text,'There is a pile of clothes by the pool.');
      assert.equal(node.speaker,'Narrator');
      assert.equal(node.thought,undefined);
      assert.equal(node.playerMood,'thinking');
      assert.equal(node.replies.length,1);
      assert.equal(node.replies[0].label,'I wonder how they got there.');
      assert.equal(node.replies[0].playerMood,'thinking');
      const after=node.replies[0].next;
      assert.equal(after.replies.length,1);
      assert.equal(after.replies[0].label,'Leave the clothing alone.');
      assert.equal(after.replies[0].next,null);
      assert.equal(after.replies[0].conversationExit,true);
      assert.equal(node.action,undefined);
      assert.equal(node.enterAction,undefined);
    }else assert.equal(node,poolClothingDialogue);
  }
});
